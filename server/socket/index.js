import { socketAuth } from '../middleware/auth.js';
import Message from '../models/Message.js';
import Room from '../models/Room.js';
import User from '../models/User.js';

const onlineUsers = new Map(); // userId -> socketId
const EDIT_WINDOW_MS = 5 * 60 * 1000;
const pendingCalls = new Map(); // callId -> { fromUser, toUserId, roomId, isVideo, timer }
const CALL_RING_TIMEOUT_MS = 30 * 1000;

function makeCallId() {
  return `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
}

async function logSystemMessage(io, roomId, senderId, content) {
  const msg = await Message.create({
    sender: senderId,
    room: roomId,
    content,
    type: 'system',
    readBy: [],
  });
  await msg.populate('sender', 'username avatar');
  await Room.findByIdAndUpdate(roomId, { lastMessage: msg._id });
  io.to(roomId).emit('message:new', msg);
}

export const initSocket = (io) => {
  io.use(socketAuth);

  io.on('connection', async (socket) => {
    const user = socket.user;
    console.log(`🟢 ${user.username} connected (${socket.id})`);

    // Store online user
    onlineUsers.set(user._id.toString(), socket.id);

    // Update user online status
    await User.findByIdAndUpdate(user._id, { isOnline: true });

    // Broadcast online users
    io.emit('users:online', Array.from(onlineUsers.keys()));

    // Join user's rooms
    const rooms = await Room.find({ members: user._id });
    rooms.forEach((room) => socket.join(room._id.toString()));

    // ─── MESSAGES ──────────────────────────────────────────────
    socket.on(
      'message:send',
      async ({ roomId, content, type = 'text', replyTo = null, forwardedFrom = null }) => {
      try {
        const safeType = ['text', 'image', 'audio'].includes(type) ? type : 'text';

        const raw = typeof content === 'string' ? content : '';
        const payload = safeType === 'text' ? raw.trim() : raw;
        if (!payload) return;

        const message = await Message.create({
          sender: user._id,
          room: roomId,
          content: payload,
          type: safeType,
          replyTo,
          forwardedFrom,
          readBy: [user._id],
        });

        await message.populate('sender', 'username avatar');
        await message.populate('replyTo');

        // Update room's last message
        await Room.findByIdAndUpdate(roomId, { lastMessage: message._id });

        // Emit to room
        io.to(roomId).emit('message:new', message);
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    }
    );

    socket.on('message:read', async ({ roomId }) => {
      try {
        if (!roomId) return;
        await Message.updateMany(
          {
            room: roomId,
            sender: { $ne: user._id },
            isDeleted: false,
            readBy: { $ne: user._id },
          },
          { $addToSet: { readBy: user._id } }
        );
        io.to(roomId).emit('room:read', { roomId, userId: user._id });
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    socket.on('message:react', async ({ messageId, emoji }) => {
      try {
        const message = await Message.findById(messageId);
        if (!message) return;

        const reactionIndex = message.reactions.findIndex(
          (r) => r.emoji === emoji
        );

        if (reactionIndex > -1) {
          const reaction = message.reactions[reactionIndex];
          const userIndex = reaction.users.indexOf(user._id.toString());
          if (userIndex > -1) {
            reaction.users.splice(userIndex, 1);
            if (reaction.users.length === 0) {
              message.reactions.splice(reactionIndex, 1);
            }
          } else {
            reaction.users.push(user._id);
          }
        } else {
          message.reactions.push({ emoji, users: [user._id] });
        }

        await message.save();
        await message.populate('sender', 'username avatar');

        io.to(message.room.toString()).emit('message:updated', message);
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    socket.on('message:delete', async ({ messageId }) => {
      try {
        const windowStart = new Date(Date.now() - EDIT_WINDOW_MS);
        const message = await Message.findOneAndUpdate(
          { _id: messageId, sender: user._id, createdAt: { $gte: windowStart } },
          { isDeleted: true, content: 'This message was deleted' },
          { new: true }
        ).populate('sender', 'username avatar');

        if (message) {
          io.to(message.room.toString()).emit('message:updated', message);
        } else {
          socket.emit('error', { message: 'Delete time expired (5 minutes)' });
        }
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    socket.on('message:edit', async ({ messageId, content }) => {
      try {
        const next = String(content || '').trim();
        if (!next) return;
        const windowStart = new Date(Date.now() - EDIT_WINDOW_MS);

        const message = await Message.findOneAndUpdate(
          { _id: messageId, sender: user._id, isDeleted: false, createdAt: { $gte: windowStart } },
          { content: next, isEdited: true },
          { new: true }
        ).populate('sender', 'username avatar');

        if (message) {
          io.to(message.room.toString()).emit('message:updated', message);
        } else {
          socket.emit('error', { message: 'Edit time expired (5 minutes)' });
        }
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    // ─── CALLS (WebRTC signaling) ──────────────────────────────────────────────
    socket.on('call:offer', ({ toUserId, roomId, offer, isVideo = false }) => {
      const targetSocketId = onlineUsers.get(String(toUserId));
      if (!targetSocketId) {
        socket.emit('call:unavailable', { toUserId, roomId });
        return;
      }
      const callId = makeCallId();
      const video = !!isVideo;

      const timer = setTimeout(async () => {
        // Missed call (no answer)
        pendingCalls.delete(callId);
        const target = onlineUsers.get(String(toUserId));
        if (target) {
          io.to(target).emit('call:end', { fromUserId: user._id, roomId, reason: 'missed', callId });
        }
        socket.emit('call:end', { fromUserId: toUserId, roomId, reason: 'missed', callId });
        try {
          await logSystemMessage(
            io,
            roomId,
            user._id,
            `${video ? '🎥' : '📞'} Missed ${video ? 'video' : 'voice'} call`
          );
        } catch {}
      }, CALL_RING_TIMEOUT_MS);

      pendingCalls.set(callId, {
        fromUser: { _id: user._id, username: user.username, avatar: user.avatar },
        toUserId: String(toUserId),
        roomId: String(roomId),
        isVideo: video,
        timer,
      });
      io.to(targetSocketId).emit('call:incoming', {
        fromUser: { _id: user._id, username: user.username, avatar: user.avatar },
        roomId,
        offer,
        isVideo: video,
        callId,
      });
      socket.emit('call:ringing', { roomId, toUserId, callId });
    });

    socket.on('call:answer', ({ toUserId, roomId, answer, callId }) => {
      const targetSocketId = onlineUsers.get(String(toUserId));
      if (!targetSocketId) return;
      const pending = callId ? pendingCalls.get(String(callId)) : null;
      if (pending?.timer) clearTimeout(pending.timer);
      if (callId) pendingCalls.delete(String(callId));
      io.to(targetSocketId).emit('call:answer', {
        fromUserId: user._id,
        roomId,
        answer,
        callId,
      });
    });

    socket.on('call:ice', ({ toUserId, roomId, candidate }) => {
      const targetSocketId = onlineUsers.get(String(toUserId));
      if (!targetSocketId) return;
      io.to(targetSocketId).emit('call:ice', {
        fromUserId: user._id,
        roomId,
        candidate,
      });
    });

    socket.on('call:end', async ({ toUserId, roomId, reason = 'ended', callId }) => {
      const targetSocketId = onlineUsers.get(String(toUserId));
      const pending = callId ? pendingCalls.get(String(callId)) : null;
      if (pending?.timer) clearTimeout(pending.timer);
      if (callId) pendingCalls.delete(String(callId));
      if (targetSocketId) {
        io.to(targetSocketId).emit('call:end', {
          fromUserId: user._id,
          roomId,
          reason,
          callId,
        });
      }
      socket.emit('call:end', { fromUserId: user._id, roomId, reason, callId });
      // Log declined calls
      if (reason === 'declined') {
        try {
          const content = `${pending?.isVideo ? '🎥' : '📞'} Call declined`;
          await logSystemMessage(io, roomId, user._id, content);
        } catch {}
      }
    });

    // ─── TYPING ────────────────────────────────────────────────
    socket.on('typing:start', ({ roomId }) => {
      socket.to(roomId).emit('typing:update', {
        userId: user._id,
        username: user.username,
        isTyping: true,
        roomId,
      });
    });

    socket.on('typing:stop', ({ roomId }) => {
      socket.to(roomId).emit('typing:update', {
        userId: user._id,
        username: user.username,
        isTyping: false,
        roomId,
      });
    });

    // ─── ROOMS ─────────────────────────────────────────────────
    socket.on('room:join', (roomId) => {
      socket.join(roomId);
    });

    // ─── DISCONNECT ────────────────────────────────────────────
    socket.on('disconnect', async () => {
      console.log(`🔴 ${user.username} disconnected`);
      onlineUsers.delete(user._id.toString());
      await User.findByIdAndUpdate(user._id, {
        isOnline: false,
        lastSeen: new Date(),
      });
      io.emit('users:online', Array.from(onlineUsers.keys()));
    });
  });
};

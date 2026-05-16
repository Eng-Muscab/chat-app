import { create } from 'zustand';
import api from '../utils/api';
import { getSocket } from '../utils/socket';
import { ensureAudioReady, Sounds } from '../utils/sound';
import { useSettingsStore } from './settingsStore';

export const useChatStore = create((set, get) => ({
  rooms: [],
  activeRoom: null,
  messages: {},   // { roomId: [messages] }
  onlineUsers: [],
  typingUsers: {}, // { roomId: [{userId, username}] }
  isLoading: false,
  replyTo: null,

  fetchRooms: async () => {
    try {
      const { data } = await api.get('/rooms');
      set({ rooms: data.rooms });
    } catch (err) {
      console.error(err);
    }
  },

  setActiveRoom: async (room) => {
    set({ activeRoom: room });
    const { messages } = get();
    if (!messages[room._id]) {
      set({ isLoading: true });
      try {
        const { data } = await api.get(`/rooms/${room._id}/messages`);
        set((s) => ({
          messages: { ...s.messages, [room._id]: data.messages },
        }));
      } catch (err) {
        console.error(err);
      } finally {
        set({ isLoading: false });
      }
    }
    const socket = getSocket();
    socket?.emit('room:join', room._id);
    socket?.emit('message:read', { roomId: room._id });
  },

  sendMessage: (content, opts = {}) => {
    const { activeRoom } = get();
    if (!activeRoom) return;
    const socket = getSocket();
    const { replyTo } = get();
    socket?.emit('message:send', {
      roomId: activeRoom._id,
      content,
      type: opts.type || 'text',
      replyTo: opts.replyTo ?? (replyTo?._id || null),
      forwardedFrom: opts.forwardedFrom || null,
    });
    if (replyTo) set({ replyTo: null });

    const { soundsEnabled, soundVolume } = useSettingsStore.getState();
    if (soundsEnabled) {
      ensureAudioReady().then(() => Sounds.messageOut({ volume: Math.max(0.2, soundVolume * 0.7) })).catch(() => {});
    }
  },

  sendAudioMessage: (dataUrl) => {
    get().sendMessage(dataUrl, { type: 'audio' });
  },

  reactToMessage: (messageId, emoji) => {
    const socket = getSocket();
    socket?.emit('message:react', { messageId, emoji });
  },

  deleteMessage: (messageId) => {
    const socket = getSocket();
    socket?.emit('message:delete', { messageId });
  },

  addMessage: (message) => {
    set((s) => {
      const roomMessages = s.messages[message.room] || [];
      return {
        messages: {
          ...s.messages,
          [message.room]: [...roomMessages, message],
        },
      };
    });
  },

  updateMessage: (message) => {
    set((s) => {
      const roomMessages = s.messages[message.room] || [];
      return {
        messages: {
          ...s.messages,
          [message.room]: roomMessages.map((m) =>
            m._id === message._id ? message : m
          ),
        },
      };
    });
  },

  markRoomRead: (roomId, userId) => {
    if (!roomId || !userId) return;
    set((s) => {
      const roomMessages = s.messages[roomId] || [];
      return {
        messages: {
          ...s.messages,
          [roomId]: roomMessages.map((m) => {
            const readBy = m.readBy || [];
            if (readBy.includes(userId)) return m;
            return { ...m, readBy: [...readBy, userId] };
          }),
        },
      };
    });
  },

  setReplyTo: (message) => set({ replyTo: message }),
  clearReplyTo: () => set({ replyTo: null }),

  setOnlineUsers: (users) => set({ onlineUsers: users }),

  setTyping: (roomId, userId, username, isTyping) => {
    set((s) => {
      const roomTyping = s.typingUsers[roomId] || [];
      const updated = isTyping
        ? [...roomTyping.filter((u) => u.userId !== userId), { userId, username }]
        : roomTyping.filter((u) => u.userId !== userId);
      return { typingUsers: { ...s.typingUsers, [roomId]: updated } };
    });
  },

  createRoom: async (roomData) => {
    const { data } = await api.post('/rooms', roomData);
    set((s) => ({ rooms: [data.room, ...s.rooms] }));
    return data.room;
  },

  openDirectChat: async (otherUserId) => {
    const { data } = await api.post(`/rooms/direct/${otherUserId}`);
    const room = data.room;
    set((s) => {
      const exists = s.rooms.some((r) => r._id === room._id);
      return { rooms: exists ? s.rooms : [room, ...s.rooms] };
    });
    await get().setActiveRoom(room);
    return room;
  },

  editMessage: (messageId, content) => {
    const socket = getSocket();
    socket?.emit('message:edit', { messageId, content });
  },
}));

import Room from '../models/Room.js';
import Message from '../models/Message.js';

// @GET /api/rooms
export const getRooms = async (req, res) => {
  try {
    const rooms = await Room.find({
      $or: [
        { type: 'public' },
        { members: req.user._id },
      ],
    })
      .populate('lastMessage')
      .populate('members', 'username avatar isOnline lastSeen phone')
      .sort({ updatedAt: -1 });

    res.json({ rooms });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @POST /api/rooms
export const createRoom = async (req, res) => {
  try {
    const { name, description, type, avatar } = req.body;

    const room = await Room.create({
      name,
      description,
      type: type || 'public',
      avatar: avatar || '',
      admin: req.user._id,
      members: [req.user._id],
    });

    // System message
    await Message.create({
      sender: req.user._id,
      room: room._id,
      content: `${req.user.username} created this room`,
      type: 'system',
    });

    res.status(201).json({ room });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @POST /api/rooms/:id/join
export const joinRoom = async (req, res) => {
  try {
    const room = await Room.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { members: req.user._id } },
      { new: true }
    ).populate('members', 'username avatar isOnline lastSeen phone');

    if (!room) return res.status(404).json({ message: 'Room not found' });

    res.json({ room });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @GET /api/rooms/:id/messages
export const getMessages = async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;

    const messages = await Message.find({
      room: req.params.id,
      isDeleted: false,
    })
      .populate('sender', 'username avatar')
      .populate('replyTo')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ messages: messages.reverse() });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @POST /api/rooms/direct/:userId
export const getOrCreateDirectRoom = async (req, res) => {
  try {
    const otherUserId = req.params.userId;
    if (!otherUserId) return res.status(400).json({ message: 'Missing user id' });
    if (String(otherUserId) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot message yourself' });
    }

    let room = await Room.findOne({
      type: 'direct',
      members: { $all: [req.user._id, otherUserId] },
      'members.2': { $exists: false },
    })
      .populate('lastMessage')
      .populate('members', 'username avatar isOnline lastSeen phone');

    if (!room) {
      room = await Room.create({
        name: 'Direct',
        description: '',
        type: 'direct',
        admin: req.user._id,
        members: [req.user._id, otherUserId],
      });

      room = await Room.findById(room._id)
        .populate('lastMessage')
        .populate('members', 'username avatar isOnline lastSeen phone');
    }

    res.json({ room });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Room from '../models/Room.js';

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

// @POST /api/auth/register
export const register = async (req, res) => {
  try {
    const { username, phone, password } = req.body;

    const existingUser = await User.findOne({ $or: [{ phone }, { username }] });
    if (existingUser) {
      return res.status(400).json({
        message:
          existingUser.phone === phone
            ? 'Phone number already in use'
            : 'Username already taken',
      });
    }

    const user = await User.create({ username, phone, password });

    // Auto-join General room
    await Room.findOneAndUpdate(
      { name: 'General', type: 'public' },
      { $addToSet: { members: user._id } }
    );

    res.status(201).json({
      user,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @POST /api/auth/login
export const login = async (req, res) => {
  try {
    const { phone, password } = req.body;

    const user = await User.findOne({ phone }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid phone number or password' });
    }

    user.isOnline = true;
    await user.save();

    res.json({
      user,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @GET /api/auth/me
export const getMe = async (req, res) => {
  res.json({ user: req.user });
};

// @PUT /api/auth/profile
export const updateProfile = async (req, res) => {
  try {
    const { bio, avatar } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { bio, avatar },
      { new: true }
    );
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

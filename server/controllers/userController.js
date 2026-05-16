import User from '../models/User.js';

// @GET /api/users/search?query=
export const searchUsers = async (req, res) => {
  try {
    const query = String(req.query.query || '').trim();
    if (!query) return res.json({ users: [] });

    const users = await User.find({
      _id: { $ne: req.user._id },
      $or: [
        { username: { $regex: query, $options: 'i' } },
        { phone: { $regex: query.replace(/[^+\d]/g, ''), $options: 'i' } },
      ],
    })
      .select('username phone avatar isOnline')
      .limit(20);

    res.json({ users });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @GET /api/users/friends
export const getFriends = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate(
      'friends',
      'username phone avatar isOnline'
    );
    res.json({ friends: user?.friends || [] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @POST /api/users/:id/friends
export const addFriend = async (req, res) => {
  try {
    const friendId = req.params.id;
    if (!friendId) return res.status(400).json({ message: 'Missing user id' });
    if (String(friendId) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot add yourself' });
    }

    const friend = await User.findById(friendId).select('_id');
    if (!friend) return res.status(404).json({ message: 'User not found' });

    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { friends: friendId },
    });
    await User.findByIdAndUpdate(friendId, {
      $addToSet: { friends: req.user._id },
    });

    const user = await User.findById(req.user._id).populate(
      'friends',
      'username phone avatar isOnline'
    );
    res.json({ friends: user?.friends || [] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


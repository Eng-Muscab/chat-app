import express from 'express';
import { protect } from '../middleware/auth.js';
import { addFriend, getFriends, searchUsers } from '../controllers/userController.js';

const router = express.Router();

router.use(protect);

router.get('/search', searchUsers);
router.get('/friends', getFriends);
router.post('/:id/friends', addFriend);

export default router;


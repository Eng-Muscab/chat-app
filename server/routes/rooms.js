import express from 'express';
import {
  getRooms,
  createRoom,
  joinRoom,
  getMessages,
  getOrCreateDirectRoom,
} from '../controllers/roomController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/', getRooms);
router.post('/', createRoom);
router.post('/direct/:userId', getOrCreateDirectRoom);
router.post('/:id/join', joinRoom);
router.get('/:id/messages', getMessages);

export default router;

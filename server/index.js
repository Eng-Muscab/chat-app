import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import authRoutes from './routes/auth.js';
import roomRoutes from './routes/rooms.js';
import userRoutes from './routes/users.js';
import uploadRoutes from './routes/upload.js';
import { initSocket } from './socket/index.js';
import Room from './models/Room.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const app = express();
const httpServer = createServer(app);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());
app.use('/uploads', express.static(uploadsDir));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/users', userRoutes);
app.use('/api/upload', uploadRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Socket.io
initSocket(io);

// Connect DB then start server
connectDB().then(async () => {
  // Seed default rooms
  const defaultRooms = [
    { name: 'General', description: 'General discussion for everyone', type: 'public' },
    { name: 'Tech Talk', description: 'Technology and programming', type: 'public' },
    { name: 'Random', description: 'Off-topic chatter', type: 'public' },
  ];

  for (const roomData of defaultRooms) {
    await Room.findOneAndUpdate(
      { name: roomData.name },
      roomData,
      { upsert: true, new: true }
    );
  }
  console.log('✅ Default rooms ready');

  const PORT = process.env.PORT || 5000;
  httpServer.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
});

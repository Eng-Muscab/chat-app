# 💬 ChatFlow — MERN Stack Real-Time Chat App

Full-stack chat application built with MongoDB, Express, React, Node.js, and Socket.io.

## ✨ Features

- 🔐 **Auth** — Register/Login with JWT (7-day tokens)
- 💬 **Real-time messaging** — Socket.io powered
- 🏠 **Rooms** — Public & private rooms, create your own
- 😊 **Emoji reactions** — React to any message with 6 quick emojis
- ✍️ **Typing indicators** — See who's typing live
- 🟢 **Online presence** — See who's online in real time
- 🗑️ **Delete messages** — Soft delete with "message deleted" display
- 📜 **Message history** — Paginated load from MongoDB
- 🌙 **Dark UI** — Clean dark design with Tailwind CSS

## 🗂️ Project Structure

```
chat-app/
├── server/              # Node.js + Express backend
│   ├── config/db.js     # MongoDB connection
│   ├── controllers/     # Route handlers
│   ├── middleware/      # JWT auth middleware
│   ├── models/          # Mongoose schemas
│   ├── routes/          # Express routers
│   ├── socket/          # Socket.io events
│   └── index.js         # Entry point
│
├── client/              # React frontend (Vite)
│   └── src/
│       ├── components/  # UI components
│       ├── context/     # Zustand stores
│       ├── hooks/       # Custom hooks
│       ├── pages/       # Route pages
│       └── utils/       # API + socket helpers
│
└── package.json         # Root scripts (runs both)
```

## 🚀 Setup & Run

### Prerequisites
- Node.js 18+
- MongoDB (local or MongoDB Atlas)

### 1. Clone & Install

```bash
cd chat-app
npm run install:all
```

### 2. Configure Environment

```bash
cd server
cp .env.example .env
```

Edit `server/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/chatapp
JWT_SECRET=change_this_to_a_long_random_string
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

> For MongoDB Atlas, use your connection string:
> `MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/chatapp`

### 3. Run Development

```bash
# From root — starts both server and client
npm run dev
```

Or separately:
```bash
# Terminal 1 — Backend (port 5000)
cd server && npm run dev

# Terminal 2 — Frontend (port 5173)
cd client && npm run dev
```

### 4. Open the app

- Frontend: **http://localhost:5173**
- API: **http://localhost:5000/api/health**

## 🔌 API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | ❌ | Create account |
| POST | `/api/auth/login` | ❌ | Login |
| GET | `/api/auth/me` | ✅ | Get current user |
| PUT | `/api/auth/profile` | ✅ | Update profile |
| GET | `/api/rooms` | ✅ | List all rooms |
| POST | `/api/rooms` | ✅ | Create room |
| POST | `/api/rooms/:id/join` | ✅ | Join a room |
| GET | `/api/rooms/:id/messages` | ✅ | Get messages |

## ⚡ Socket Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `message:send` | Client → Server | Send a message |
| `message:new` | Server → Client | Receive new message |
| `message:react` | Client → Server | Add/remove reaction |
| `message:updated` | Server → Client | Message was updated |
| `message:delete` | Client → Server | Delete a message |
| `typing:start` | Client → Server | User started typing |
| `typing:stop` | Client → Server | User stopped typing |
| `typing:update` | Server → Client | Broadcast typing state |
| `users:online` | Server → Client | Online users list |

## 🏗️ Production Build

```bash
# Build React frontend
npm run build

# Start server (serves built frontend)
npm start
```

## 🧩 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS |
| State | Zustand |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Real-time | Socket.io |
| Auth | JWT + bcryptjs |
| HTTP Client | Axios |

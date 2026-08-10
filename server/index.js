const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');
const db = require('./db');
const { JWT_SECRET, authenticateToken } = require('./middleware/auth');

const authRoutes = require('./routes/auth');
const messagesRoutes = require('./routes/messages');
const adminRoutes = require('./routes/admin');

const app = express();
const server = http.createServer(app);

const isProd = process.env.NODE_ENV === 'production';

// In production the frontend is served from the same origin, so no CORS needed.
// In dev, the Vite dev server runs on 5173.
const allowedOrigin = isProd ? false : 'http://localhost:5173';

const io = new Server(server, {
  cors: isProd ? {} : {
    origin: allowedOrigin,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Middleware
if (!isProd) {
  app.use(cors({ origin: allowedOrigin, credentials: true }));
}
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/admin', adminRoutes);

// Public users list — any authenticated user can fetch the sidebar
app.get('/api/users', authenticateToken, (req, res) => {
  const users = db.prepare(
    'SELECT id, username, display_name, avatar_color, is_admin FROM users ORDER BY display_name ASC'
  ).all();
  res.json(users.map(u => ({ ...u, is_admin: u.is_admin === 1 })));
});

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// In production, serve the built React app for all non-API routes
if (isProd) {
  const clientDist = path.join(__dirname, '../client/dist');
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// ─── Socket.io ───────────────────────────────────────────────────────────────

// Authenticate socket connection via JWT
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Authentication required'));
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return next(new Error('Invalid token'));
    socket.user = user;
    next();
  });
});

io.on('connection', (socket) => {
  console.log(`✓ User connected: ${socket.user.username} (${socket.id})`);

  // Each user joins their own personal room so they receive
  // notifications even when not in a specific DM room
  socket.join(`user_${socket.user.id}`);

  // Join a DM room (sorted IDs so both users share the same room)
  socket.on('join_room', ({ userId }) => {
    if (socket.currentRoom) {
      socket.leave(socket.currentRoom);
    }
    const roomId = [socket.user.id, parseInt(userId)].sort((a, b) => a - b).join('_');
    socket.join(roomId);
    socket.currentRoom = roomId;
  });

  // Helper: save message and broadcast it
  function saveAndBroadcast(senderId, receiverId, fields) {
    const roomId = [senderId, parseInt(receiverId)].sort((a, b) => a - b).join('_');
    try {
      let result;
      if (fields.type === 'text') {
        result = db.prepare(
          'INSERT INTO messages (sender_id, receiver_id, content, type) VALUES (?, ?, ?, ?)'
        ).run(senderId, receiverId, fields.content, 'text');
      } else {
        result = db.prepare(
          'INSERT INTO messages (sender_id, receiver_id, image_url, type) VALUES (?, ?, ?, ?)'
        ).run(senderId, receiverId, fields.imageUrl, 'image');
      }

      const message = db.prepare(`
        SELECT
          m.id, m.sender_id, m.receiver_id, m.content, m.image_url, m.type, m.created_at,
          u.username as sender_username,
          u.display_name as sender_display_name,
          u.avatar_color as sender_avatar_color
        FROM messages m
        JOIN users u ON u.id = m.sender_id
        WHERE m.id = ?
      `).get(result.lastInsertRowid);

      // Broadcast to the shared DM room (both users if they're in it)
      io.to(roomId).emit('new_message', message);

      // Also notify the receiver's personal room so they get unread counts
      // even if they're not currently in this DM room
      io.to(`user_${receiverId}`).emit('new_message_notification', message);

      return message;
    } catch (err) {
      console.error('Error saving message:', err);
    }
  }

  socket.on('send_message', ({ receiverId, content }) => {
    if (!content || !content.trim()) return;
    saveAndBroadcast(socket.user.id, receiverId, { type: 'text', content: content.trim() });
  });

  socket.on('send_image', ({ receiverId, imageUrl }) => {
    if (!imageUrl) return;
    saveAndBroadcast(socket.user.id, receiverId, { type: 'image', imageUrl });
  });

  // Typing indicators
  socket.on('typing_start', ({ receiverId }) => {
    const roomId = [socket.user.id, parseInt(receiverId)].sort((a, b) => a - b).join('_');
    socket.to(roomId).emit('user_typing', { userId: socket.user.id, username: socket.user.display_name });
  });

  socket.on('typing_stop', ({ receiverId }) => {
    const roomId = [socket.user.id, parseInt(receiverId)].sort((a, b) => a - b).join('_');
    socket.to(roomId).emit('user_stopped_typing', { userId: socket.user.id });
  });

  socket.on('disconnect', () => {
    console.log(`✗ User disconnected: ${socket.user.username}`);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

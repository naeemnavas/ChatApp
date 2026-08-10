const express = require('express');
const path = require('path');
const multer = require('multer');
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Multer config for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

// GET /api/messages/:userId — fetch DM history between current user and userId
router.get('/:userId', authenticateToken, (req, res) => {
  const myId = req.user.id;
  const otherId = parseInt(req.params.userId);

  if (isNaN(otherId)) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }

  const messages = db.prepare(`
    SELECT * FROM (
      SELECT
        m.id, m.sender_id, m.receiver_id, m.content, m.image_url, m.type, m.created_at,
        u.username as sender_username,
        u.display_name as sender_display_name,
        u.avatar_color as sender_avatar_color
      FROM messages m
      JOIN users u ON u.id = m.sender_id
      WHERE (m.sender_id = ? AND m.receiver_id = ?)
         OR (m.sender_id = ? AND m.receiver_id = ?)
      ORDER BY m.created_at DESC, m.id DESC
      LIMIT 200
    ) sub
    ORDER BY created_at ASC, id ASC
  `).all(myId, otherId, otherId, myId);

  res.json(messages);
});

// POST /api/messages/upload — upload an image, returns its URL
router.post('/upload', authenticateToken, (req, res) => {
  upload.single('image')(req, res, function (err) {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No image uploaded' });
    }
    const imageUrl = `/uploads/${req.file.filename}`;
    res.json({ imageUrl });
  });
});

module.exports = router;

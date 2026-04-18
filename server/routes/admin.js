const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const AVATAR_COLORS = [
  '#6366f1', '#ec4899', '#10b981', '#f59e0b',
  '#3b82f6', '#8b5cf6', '#ef4444', '#14b8a6',
];

// GET /api/admin/users — list all users
router.get('/users', authenticateToken, requireAdmin, (req, res) => {
  const users = db.prepare(
    'SELECT id, username, display_name, avatar_color, is_admin, created_at FROM users ORDER BY created_at ASC'
  ).all();
  res.json(users.map(u => ({ ...u, is_admin: u.is_admin === 1 })));
});

// POST /api/admin/users — create a new user
router.post('/users', authenticateToken, requireAdmin, (req, res) => {
  const { username, password, display_name } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  if (username.trim().length < 3) {
    return res.status(400).json({ error: 'Username must be at least 3 characters' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username.trim());
  if (existing) {
    return res.status(409).json({ error: 'Username already taken' });
  }

  const hash = bcrypt.hashSync(password, 10);
  const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
  const displayName = (display_name || username).trim();

  try {
    const result = db.prepare(
      'INSERT INTO users (username, password, display_name, avatar_color) VALUES (?, ?, ?, ?)'
    ).run(username.trim(), hash, displayName, color);

    res.status(201).json({
      id: result.lastInsertRowid,
      username: username.trim(),
      display_name: displayName,
      avatar_color: color,
      is_admin: false,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// DELETE /api/admin/users/:id — delete a user (cannot delete yourself)
router.delete('/users/:id', authenticateToken, requireAdmin, (req, res) => {
  const targetId = parseInt(req.params.id);
  if (isNaN(targetId)) return res.status(400).json({ error: 'Invalid user ID' });
  if (targetId === req.user.id) return res.status(400).json({ error: 'Cannot delete yourself' });

  db.prepare('DELETE FROM messages WHERE sender_id = ? OR receiver_id = ?').run(targetId, targetId);
  db.prepare('DELETE FROM users WHERE id = ?').run(targetId);
  res.json({ success: true });
});

module.exports = router;

# ChatApp

A real-time WhatsApp-like chat app for school friends. Dark minimal UI, direct messages, image sharing, and a simple admin panel.

## Tech Stack

- **Backend**: Node.js + Express + Socket.io + SQLite (better-sqlite3) + JWT + Multer
- **Frontend**: React 18 + Vite + plain CSS (no Tailwind, no component libraries)

## Quick Start

### 1. Install all dependencies

```bash
cd chatapp
npm install
cd server && npm install
cd ../client && npm install
cd ..
```

Or use the convenience script:
```bash
npm run install:all
```

### 2. Run in development mode

```bash
npm run dev
```

This starts both the backend (port **3001**) and frontend (port **5173**) concurrently.

Open your browser at: **http://localhost:5173**

---

## Default Admin Account

| Username | Password  |
|----------|-----------|
| `admin`  | `admin123` |

Log in as admin to create users from the Admin Panel (⚙️ Admin button in the sidebar).

---

## Features

- **Login** — username + password, JWT stored in localStorage (7-day expiry)
- **Sidebar** — lists all users; click any to open a DM
- **Real-time chat** — messages delivered instantly via Socket.io
- **Image sharing** — click 📎 to upload and share images inline (max 10 MB)
- **Typing indicators** — animated dots when the other person is typing
- **Persistent history** — all messages saved in SQLite, loaded on conversation open
- **Admin panel** — create users (username, password, display name), list all users, delete non-admin users

---

## Project Structure

```
chatapp/
├── server/
│   ├── index.js            # Express + Socket.io server
│   ├── db.js               # SQLite schema + admin seed
│   ├── chat.db             # SQLite database (auto-created)
│   ├── uploads/            # Uploaded images
│   ├── middleware/
│   │   └── auth.js         # JWT middleware
│   └── routes/
│       ├── auth.js         # POST /api/auth/login, GET /api/auth/me
│       ├── messages.js     # GET /api/messages/:userId, POST /api/messages/upload
│       └── admin.js        # GET/POST/DELETE /api/admin/users
├── client/
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── api.js          # Axios instance with JWT interceptor
│       ├── socket.js       # Socket.io-client helpers
│       └── components/
│           ├── Login.jsx
│           ├── Chat.jsx
│           ├── Sidebar.jsx
│           ├── MessageList.jsx
│           ├── MessageInput.jsx
│           └── AdminPanel.jsx
├── package.json            # Root: concurrently dev script
└── README.md
```

---

## API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/login` | — | Login, returns JWT + user |
| GET | `/api/auth/me` | JWT | Get current user |
| GET | `/api/users` | JWT | List all users |
| GET | `/api/messages/:userId` | JWT | Fetch DM history |
| POST | `/api/messages/upload` | JWT | Upload image, returns URL |
| GET | `/api/admin/users` | JWT + Admin | List all users (admin) |
| POST | `/api/admin/users` | JWT + Admin | Create user |
| DELETE | `/api/admin/users/:id` | JWT + Admin | Delete user |

## Socket.io Events

| Event (emit) | Payload | Description |
|---|---|---|
| `join_room` | `{ userId }` | Join DM room with a user |
| `send_message` | `{ receiverId, content }` | Send a text message |
| `send_image` | `{ receiverId, imageUrl }` | Send an already-uploaded image |
| `typing_start` | `{ receiverId }` | Notify other user you're typing |
| `typing_stop` | `{ receiverId }` | Notify other user you stopped |

| Event (on) | Payload | Description |
|---|---|---|
| `new_message` | message object | A new message in the current room |
| `user_typing` | `{ userId, username }` | Other user started typing |
| `user_stopped_typing` | `{ userId }` | Other user stopped typing |

---

## Notes

- Uploaded images are stored in `server/uploads/` and served as static files
- The SQLite database file (`chat.db`) is auto-created on first run
- JWT secret defaults to a hardcoded dev value — set `JWT_SECRET` env var in production
- Socket.io rooms use sorted user IDs joined with `_` (e.g. `1_3`)

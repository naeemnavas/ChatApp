import { useState, useEffect, useRef, useCallback } from 'react';
import Sidebar from './Sidebar.jsx';
import MessageList from './MessageList.jsx';
import MessageInput from './MessageInput.jsx';
import AdminPanel from './AdminPanel.jsx';
import api from '../api.js';
import { getSocket } from '../socket.js';

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);
  return isMobile;
}

export default function Chat({ user, onLogout }) {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [typingUser, setTypingUser] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [unreadCounts, setUnreadCounts] = useState({});
  // On mobile, controls whether we're showing sidebar or chat panel
  const [mobilePanelView, setMobilePanelView] = useState('sidebar');

  const isMobile = useIsMobile();
  // Ref so socket listeners always see the current selectedUser without re-subscribing
  const selectedUserRef = useRef(null);
  selectedUserRef.current = selectedUser;

  useEffect(() => {
    fetchUsers();
  }, []);

  async function fetchUsers() {
    try {
      const res = await api.get('/users');
      setUsers(res.data.filter(u => u.id !== user.id));
    } catch {
      setUsers([]);
    }
  }

  // Global notification listener — fires for messages in ANY conversation,
  // not just the one currently open. This powers the unread badges.
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    function onNotification(msg) {
      // Only count messages sent TO us by someone else
      if (msg.receiver_id !== user.id) return;
      const senderId = msg.sender_id;
      // If we're currently looking at that person's chat, don't count it
      if (selectedUserRef.current?.id === senderId) return;
      setUnreadCounts(prev => ({
        ...prev,
        [senderId]: (prev[senderId] || 0) + 1,
      }));
    }

    socket.on('new_message_notification', onNotification);
    return () => socket.off('new_message_notification', onNotification);
  }, [user.id]);

  // Join DM room + load history whenever selected user changes
  useEffect(() => {
    if (!selectedUser) return;

    const socket = getSocket();
    socket.emit('join_room', { userId: selectedUser.id });

    setLoadingMessages(true);
    setMessages([]);
    api.get(`/messages/${selectedUser.id}`)
      .then(res => setMessages(res.data))
      .catch(() => setMessages([]))
      .finally(() => setLoadingMessages(false));

    function onNewMessage(msg) {
      const involvesBoth =
        (msg.sender_id === user.id && msg.receiver_id === selectedUser.id) ||
        (msg.sender_id === selectedUser.id && msg.receiver_id === user.id);
      if (involvesBoth) {
        setMessages(prev => [...prev, msg]);
      }
    }

    function onTypingStart({ userId }) {
      if (userId === selectedUser.id) setTypingUser(selectedUser.display_name);
    }

    function onTypingStop({ userId }) {
      if (userId === selectedUser.id) setTypingUser(null);
    }

    socket.on('new_message', onNewMessage);
    socket.on('user_typing', onTypingStart);
    socket.on('user_stopped_typing', onTypingStop);

    return () => {
      socket.off('new_message', onNewMessage);
      socket.off('user_typing', onTypingStart);
      socket.off('user_stopped_typing', onTypingStop);
      setTypingUser(null);
    };
  }, [selectedUser, user.id]);

  function handleSelectUser(userObj) {
    setSelectedUser(userObj);
    // Clear unread badge for this user
    setUnreadCounts(prev => ({ ...prev, [userObj.id]: 0 }));
    // On mobile, switch to chat panel
    if (isMobile) setMobilePanelView('chat');
    if (showAdmin) setShowAdmin(false);
  }

  function handleBackToSidebar() {
    setMobilePanelView('sidebar');
  }

  const handleSendMessage = useCallback((content) => {
    if (!selectedUser) return;
    getSocket().emit('send_message', { receiverId: selectedUser.id, content });
  }, [selectedUser]);

  const handleSendImage = useCallback((imageUrl) => {
    if (!selectedUser) return;
    getSocket().emit('send_image', { receiverId: selectedUser.id, imageUrl });
  }, [selectedUser]);

  const handleTypingStart = useCallback(() => {
    if (!selectedUser) return;
    getSocket().emit('typing_start', { receiverId: selectedUser.id });
  }, [selectedUser]);

  const handleTypingStop = useCallback(() => {
    if (!selectedUser) return;
    getSocket().emit('typing_stop', { receiverId: selectedUser.id });
  }, [selectedUser]);

  function getInitials(name) {
    return (name || '?').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  }

  // ─── Admin panel ────────────────────────────────────────────────────────────
  if (showAdmin) {
    return (
      <div style={{ display: 'flex', height: '100vh', background: '#111' }}>
        {!isMobile && (
          <Sidebar
            currentUser={user}
            users={users}
            selectedUser={selectedUser}
            unreadCounts={unreadCounts}
            onSelectUser={handleSelectUser}
            onAdminPanel={() => setShowAdmin(true)}
            onLogout={onLogout}
          />
        )}
        <AdminPanel
          onClose={() => setShowAdmin(false)}
          onUsersChanged={fetchUsers}
          showBackOnMobile={isMobile}
        />
      </div>
    );
  }

  // ─── Mobile layout ──────────────────────────────────────────────────────────
  if (isMobile) {
    if (mobilePanelView === 'sidebar') {
      return (
        <Sidebar
          currentUser={user}
          users={users}
          selectedUser={selectedUser}
          unreadCounts={unreadCounts}
          onSelectUser={handleSelectUser}
          onAdminPanel={() => setShowAdmin(true)}
          onLogout={onLogout}
          fullWidth
        />
      );
    }

    // Chat panel (mobile full screen)
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#111', overflow: 'hidden' }}>
        <ChatHeader
          user={selectedUser}
          onBack={handleBackToSidebar}
          showBack={true}
          getInitials={getInitials}
        />
        {loadingMessages ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#444', fontSize: 13 }}>
            Loading messages…
          </div>
        ) : (
          <MessageList messages={messages} currentUser={user} typingUser={typingUser} />
        )}
        <MessageInput
          onSendMessage={handleSendMessage}
          onSendImage={handleSendImage}
          onTypingStart={handleTypingStart}
          onTypingStop={handleTypingStop}
        />
      </div>
    );
  }

  // ─── Desktop layout ─────────────────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', height: '100vh', background: '#111', overflow: 'hidden' }}>
      <Sidebar
        currentUser={user}
        users={users}
        selectedUser={selectedUser}
        unreadCounts={unreadCounts}
        onSelectUser={handleSelectUser}
        onAdminPanel={() => setShowAdmin(true)}
        onLogout={onLogout}
      />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {selectedUser ? (
          <>
            <ChatHeader
              user={selectedUser}
              showBack={false}
              getInitials={getInitials}
            />
            {loadingMessages ? (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#444', fontSize: 13 }}>
                Loading messages…
              </div>
            ) : (
              <MessageList messages={messages} currentUser={user} typingUser={typingUser} />
            )}
            <MessageInput
              onSendMessage={handleSendMessage}
              onSendImage={handleSendImage}
              onTypingStart={handleTypingStart}
              onTypingStop={handleTypingStop}
            />
          </>
        ) : (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#444', gap: 12 }}>
            <div style={{ fontSize: 56 }}>💬</div>
            <div style={{ fontSize: 18, fontWeight: 600, color: '#555' }}>ChatApp</div>
            <div style={{ fontSize: 14, color: '#444' }}>Select someone to start chatting</div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Chat header component ───────────────────────────────────────────────────
function ChatHeader({ user, onBack, showBack, getInitials }) {
  return (
    <div style={{
      padding: '12px 16px',
      borderBottom: '1px solid #222',
      background: '#1a1a1a',
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      flexShrink: 0,
    }}>
      {showBack && (
        <button
          onClick={onBack}
          style={{
            background: 'none',
            border: 'none',
            color: '#888',
            cursor: 'pointer',
            fontSize: 20,
            padding: '0 4px',
            lineHeight: 1,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          ‹
        </button>
      )}
      <div style={{
        width: 38,
        height: 38,
        borderRadius: '50%',
        background: user.avatar_color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 600,
        fontSize: 14,
        color: '#fff',
        flexShrink: 0,
      }}>
        {getInitials(user.display_name)}
      </div>
      <div>
        <div style={{ fontSize: 15, fontWeight: 600, color: '#e5e5e5' }}>{user.display_name}</div>
        <div style={{ fontSize: 12, color: '#666' }}>@{user.username}</div>
      </div>
    </div>
  );
}

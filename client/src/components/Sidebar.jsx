import { useState } from 'react';

export default function Sidebar({
  currentUser, users, selectedUser, unreadCounts = {},
  onSelectUser, onAdminPanel, onLogout, fullWidth = false,
}) {
  const [search, setSearch] = useState('');

  const filtered = users.filter(
    u => u.id !== currentUser.id &&
    (u.display_name.toLowerCase().includes(search.toLowerCase()) ||
     u.username.toLowerCase().includes(search.toLowerCase()))
  );

  function getInitials(name) {
    return (name || '?').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  }

  const totalUnread = Object.values(unreadCounts).reduce((s, n) => s + n, 0);

  return (
    <div style={{
      width: fullWidth ? '100%' : 300,
      minWidth: fullWidth ? '100%' : 300,
      background: '#1a1a1a',
      borderRight: fullWidth ? 'none' : '1px solid #222',
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
    }}>
      {/* ── Header ── */}
      <div style={{ padding: '18px 16px 12px', borderBottom: '1px solid #222' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 20, fontWeight: 700, color: '#e5e5e5' }}>💬 ChatApp</span>
            {totalUnread > 0 && (
              <span style={{
                background: '#6366f1',
                color: '#fff',
                fontSize: 11,
                fontWeight: 700,
                borderRadius: 10,
                padding: '1px 7px',
                minWidth: 18,
                textAlign: 'center',
              }}>
                {totalUnread}
              </span>
            )}
          </div>
          {currentUser.is_admin && (
            <button
              onClick={onAdminPanel}
              style={{
                background: 'none',
                border: 'none',
                color: '#888',
                cursor: 'pointer',
                padding: '4px 8px',
                borderRadius: 6,
                fontSize: 13,
                transition: 'color 0.2s',
              }}
              onMouseEnter={e => (e.target.style.color = '#6366f1')}
              onMouseLeave={e => (e.target.style.color = '#888')}
            >
              ⚙️ Admin
            </button>
          )}
        </div>

        {/* Current user row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 38, height: 38, borderRadius: '50%',
            background: currentUser.avatar_color,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: 14, color: '#fff', flexShrink: 0,
          }}>
            {getInitials(currentUser.display_name)}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#e5e5e5', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {currentUser.display_name}
            </div>
            <div style={{ fontSize: 11, color: '#666' }}>@{currentUser.username}</div>
          </div>
        </div>
      </div>

      {/* ── Search ── */}
      <div style={{ padding: '10px 14px', borderBottom: '1px solid #1e1e1e' }}>
        <input
          style={{
            width: '100%',
            padding: '9px 13px',
            background: '#111',
            border: '1px solid #2a2a2a',
            borderRadius: 22,
            color: '#e5e5e5',
            fontSize: 14,
            outline: 'none',
            transition: 'border-color 0.2s',
          }}
          type="text"
          placeholder="🔍  Search"
          value={search}
          onChange={e => setSearch(e.target.value)}
          onFocus={e => (e.target.style.borderColor = '#6366f1')}
          onBlur={e => (e.target.style.borderColor = '#2a2a2a')}
        />
      </div>

      {/* ── User list ── */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {filtered.length === 0 && (
          <div style={{ padding: '32px 16px', color: '#555', fontSize: 13, textAlign: 'center' }}>
            No people found
          </div>
        )}

        {filtered.map(u => {
          const isSelected = selectedUser?.id === u.id;
          const unread = unreadCounts[u.id] || 0;

          return (
            <div
              key={u.id}
              onClick={() => onSelectUser(u)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 13,
                padding: '13px 16px',
                cursor: 'pointer',
                background: isSelected ? '#222' : 'transparent',
                borderLeft: `3px solid ${isSelected ? '#6366f1' : 'transparent'}`,
                transition: 'background 0.15s',
                userSelect: 'none',
              }}
              onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = '#1d1d1d'; }}
              onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
            >
              {/* Avatar */}
              <div style={{
                width: 46, height: 46, borderRadius: '50%',
                background: u.avatar_color,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 700, fontSize: 16, color: '#fff', flexShrink: 0,
              }}>
                {getInitials(u.display_name)}
              </div>

              {/* Name */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 15,
                  fontWeight: unread > 0 ? 700 : 500,
                  color: unread > 0 ? '#fff' : '#e5e5e5',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}>
                  {u.display_name}
                </div>
                <div style={{ fontSize: 12, color: '#555', marginTop: 1 }}>
                  @{u.username}
                </div>
              </div>

              {/* Unread badge */}
              {unread > 0 && (
                <div style={{
                  background: '#6366f1',
                  color: '#fff',
                  fontSize: 12,
                  fontWeight: 700,
                  borderRadius: 12,
                  minWidth: 22,
                  height: 22,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 6px',
                  flexShrink: 0,
                }}>
                  {unread > 99 ? '99+' : unread}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Footer ── */}
      <div style={{ padding: '12px 16px', borderTop: '1px solid #222' }}>
        <button
          onClick={onLogout}
          style={{
            width: '100%',
            padding: '10px',
            background: 'transparent',
            border: '1px solid #2a2a2a',
            borderRadius: 8,
            color: '#888',
            fontSize: 13,
            cursor: 'pointer',
            transition: 'border-color 0.2s, color 0.2s',
            fontFamily: 'inherit',
          }}
          onMouseEnter={e => { e.target.style.borderColor = '#ef4444'; e.target.style.color = '#ef4444'; }}
          onMouseLeave={e => { e.target.style.borderColor = '#2a2a2a'; e.target.style.color = '#888'; }}
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}

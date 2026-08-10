import { useEffect, useRef } from 'react';

export default function MessageList({ messages, currentUser, typingUser }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUser]);

  function formatTime(dateStr) {
    const isoStr = dateStr.replace(' ', 'T');
    const d = new Date(isoStr + (isoStr.endsWith('Z') ? '' : 'Z'));
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function formatDate(dateStr) {
    const isoStr = dateStr.replace(' ', 'T');
    const d = new Date(isoStr + (isoStr.endsWith('Z') ? '' : 'Z'));
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function getInitials(name) {
    return (name || '?').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  }

  // Group messages by date
  const grouped = [];
  let lastDate = null;
  for (const msg of messages) {
    const date = formatDate(msg.created_at);
    if (date !== lastDate) {
      grouped.push({ type: 'date', label: date, key: `date-${msg.id}` });
      lastDate = date;
    }
    grouped.push({ type: 'message', msg, key: `msg-${msg.id}` });
  }

  if (messages.length === 0 && !typingUser) {
    return (
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#444',
        fontSize: 14,
        flexDirection: 'column',
        gap: 8,
      }}>
        <div style={{ fontSize: 40 }}>👋</div>
        <div>Say hello!</div>
      </div>
    );
  }

  return (
    <div style={{
      flex: 1,
      overflowY: 'auto',
      padding: '16px 20px',
      display: 'flex',
      flexDirection: 'column',
      gap: 2,
    }}>
      {grouped.map(item => {
        if (item.type === 'date') {
          return (
            <div key={item.key} style={{
              textAlign: 'center',
              margin: '12px 0 8px',
            }}>
              <span style={{
                background: '#222',
                color: '#666',
                fontSize: 11,
                padding: '3px 10px',
                borderRadius: 12,
                fontWeight: 500,
              }}>
                {item.label}
              </span>
            </div>
          );
        }

        const { msg } = item;
        const isMine = msg.sender_id === currentUser.id;

        return (
          <div
            key={item.key}
            style={{
              display: 'flex',
              flexDirection: isMine ? 'row-reverse' : 'row',
              alignItems: 'flex-end',
              gap: 8,
              marginBottom: 4,
            }}
          >
            {!isMine && (
              <div style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: msg.sender_avatar_color || '#6366f1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 11,
                fontWeight: 600,
                color: '#fff',
                flexShrink: 0,
                marginBottom: 2,
              }}>
                {getInitials(msg.sender_display_name)}
              </div>
            )}

            <div style={{ maxWidth: '65%', display: 'flex', flexDirection: 'column', alignItems: isMine ? 'flex-end' : 'flex-start' }}>
              {msg.type === 'text' && (
                <div style={{
                  background: isMine ? '#6366f1' : '#2a2a2a',
                  color: '#e5e5e5',
                  padding: '9px 14px',
                  borderRadius: isMine ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                  fontSize: 14,
                  lineHeight: 1.5,
                  wordBreak: 'break-word',
                  whiteSpace: 'pre-wrap',
                }}>
                  {msg.content}
                </div>
              )}

              {msg.type === 'image' && (
                <div style={{
                  background: isMine ? '#6366f1' : '#2a2a2a',
                  borderRadius: isMine ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                  overflow: 'hidden',
                  maxWidth: 280,
                }}>
                  <img
                    src={msg.image_url}
                    alt="Shared image"
                    style={{
                      display: 'block',
                      maxWidth: '100%',
                      maxHeight: 320,
                      objectFit: 'contain',
                      cursor: 'pointer',
                    }}
                    onClick={() => window.open(msg.image_url, '_blank')}
                  />
                </div>
              )}

              <div style={{ fontSize: 11, color: '#555', marginTop: 3, padding: '0 2px' }}>
                {formatTime(msg.created_at)}
              </div>
            </div>
          </div>
        );
      })}

      {typingUser && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
          <div style={{
            background: '#2a2a2a',
            borderRadius: '16px 16px 16px 4px',
            padding: '10px 14px',
            display: 'flex',
            gap: 4,
            alignItems: 'center',
          }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{
                width: 6,
                height: 6,
                background: '#666',
                borderRadius: '50%',
                animation: `typing-bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
              }} />
            ))}
          </div>
          <style>{`
            @keyframes typing-bounce {
              0%, 80%, 100% { transform: translateY(0); opacity: 0.5; }
              40% { transform: translateY(-4px); opacity: 1; }
            }
          `}</style>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}

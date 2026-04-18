import { useState, useRef, useCallback } from 'react';
import api from '../api.js';

export default function MessageInput({ onSendMessage, onSendImage, onTypingStart, onTypingStop }) {
  const [text, setText] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  const typingTimerRef = useRef(null);
  const isTypingRef = useRef(false);

  function handleTyping(value) {
    setText(value);
    if (value && !isTypingRef.current) {
      isTypingRef.current = true;
      onTypingStart();
    }
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      if (isTypingRef.current) {
        isTypingRef.current = false;
        onTypingStop();
      }
    }, 1500);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleSend() {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setText('');
    if (isTypingRef.current) {
      isTypingRef.current = false;
      onTypingStop();
      clearTimeout(typingTimerRef.current);
    }
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await api.post('/messages/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onSendImage(res.data.imageUrl);
    } catch (err) {
      alert('Image upload failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div style={{
      padding: '12px 20px',
      borderTop: '1px solid #222',
      display: 'flex',
      alignItems: 'flex-end',
      gap: 10,
      background: '#1a1a1a',
    }}>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      <button
        onClick={() => fileRef.current?.click()}
        disabled={uploading}
        title="Send image"
        style={{
          background: 'none',
          border: '1px solid #2a2a2a',
          borderRadius: 8,
          padding: '9px 11px',
          color: uploading ? '#444' : '#888',
          cursor: uploading ? 'not-allowed' : 'pointer',
          fontSize: 16,
          lineHeight: 1,
          transition: 'color 0.2s, border-color 0.2s',
          flexShrink: 0,
        }}
        onMouseEnter={e => !uploading && (e.currentTarget.style.color = '#6366f1', e.currentTarget.style.borderColor = '#6366f1')}
        onMouseLeave={e => (e.currentTarget.style.color = '#888', e.currentTarget.style.borderColor = '#2a2a2a')}
      >
        {uploading ? '⏳' : '📎'}
      </button>

      <textarea
        value={text}
        onChange={e => handleTyping(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type a message… (Enter to send, Shift+Enter for newline)"
        rows={1}
        style={{
          flex: 1,
          padding: '10px 14px',
          background: '#111',
          border: '1px solid #2a2a2a',
          borderRadius: 10,
          color: '#e5e5e5',
          fontSize: 14,
          outline: 'none',
          resize: 'none',
          lineHeight: 1.5,
          maxHeight: 120,
          overflowY: 'auto',
          fontFamily: 'inherit',
          transition: 'border-color 0.2s',
        }}
        onFocus={e => (e.target.style.borderColor = '#6366f1')}
        onBlur={e => (e.target.style.borderColor = '#2a2a2a')}
        onInput={e => {
          e.target.style.height = 'auto';
          e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
        }}
      />

      <button
        onClick={handleSend}
        disabled={!text.trim()}
        style={{
          background: text.trim() ? '#6366f1' : '#2a2a2a',
          border: 'none',
          borderRadius: 8,
          padding: '10px 16px',
          color: text.trim() ? '#fff' : '#555',
          cursor: text.trim() ? 'pointer' : 'not-allowed',
          fontSize: 15,
          transition: 'background 0.2s',
          flexShrink: 0,
        }}
        onMouseEnter={e => text.trim() && (e.currentTarget.style.background = '#5254cc')}
        onMouseLeave={e => text.trim() && (e.currentTarget.style.background = '#6366f1')}
      >
        ➤
      </button>
    </div>
  );
}

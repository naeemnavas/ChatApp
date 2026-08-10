import { useState, useEffect } from 'react';
import api from '../api.js';

const styles = {
  container: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    background: '#111',
    overflow: 'hidden',
  },
  header: {
    padding: '16px 24px',
    borderBottom: '1px solid #222',
    background: '#1a1a1a',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: 600,
    color: '#e5e5e5',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  closeBtn: {
    background: 'none',
    border: '1px solid #2a2a2a',
    borderRadius: 8,
    padding: '6px 14px',
    color: '#888',
    cursor: 'pointer',
    fontSize: 13,
    transition: 'all 0.2s',
  },
  body: {
    flex: 1,
    overflowY: 'auto',
    padding: 24,
    display: 'flex',
    flexDirection: 'column',
    gap: 24,
  },
  section: {
    background: '#1a1a1a',
    borderRadius: 12,
    padding: 20,
    border: '1px solid #222',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 600,
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    marginBottom: 16,
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr 1fr auto',
    gap: 10,
    alignItems: 'end',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: 500,
    color: '#666',
  },
  input: {
    padding: '9px 12px',
    background: '#111',
    border: '1px solid #2a2a2a',
    borderRadius: 8,
    color: '#e5e5e5',
    fontSize: 13,
    outline: 'none',
    transition: 'border-color 0.2s',
    fontFamily: 'inherit',
  },
  createBtn: {
    padding: '9px 18px',
    background: '#6366f1',
    border: 'none',
    borderRadius: 8,
    color: '#fff',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'background 0.2s',
    height: 38,
  },
  error: {
    background: 'rgba(239,68,68,0.1)',
    border: '1px solid rgba(239,68,68,0.3)',
    color: '#f87171',
    borderRadius: 8,
    padding: '8px 12px',
    fontSize: 13,
    marginTop: 10,
  },
  success: {
    background: 'rgba(16,185,129,0.1)',
    border: '1px solid rgba(16,185,129,0.3)',
    color: '#34d399',
    borderRadius: 8,
    padding: '8px 12px',
    fontSize: 13,
    marginTop: 10,
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  th: {
    textAlign: 'left',
    padding: '8px 12px',
    fontSize: 12,
    fontWeight: 600,
    color: '#555',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    borderBottom: '1px solid #222',
  },
  td: {
    padding: '12px 12px',
    fontSize: 13,
    color: '#ccc',
    borderBottom: '1px solid #1e1e1e',
    verticalAlign: 'middle',
  },
  badge: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: 12,
    fontSize: 11,
    fontWeight: 600,
  },
  deleteBtn: {
    background: 'none',
    border: '1px solid #2a2a2a',
    borderRadius: 6,
    color: '#666',
    cursor: 'pointer',
    padding: '4px 10px',
    fontSize: 12,
    transition: 'all 0.2s',
  },
  avatarCircle: {
    width: 32,
    height: 32,
    borderRadius: '50%',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 600,
    fontSize: 12,
    color: '#fff',
    marginRight: 10,
    verticalAlign: 'middle',
  },
};

export default function AdminPanel({ onClose, onUsersChanged }) {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ username: '', password: '', display_name: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  async function loadUsers() {
    try {
      const res = await api.get('/admin/users');
      setUsers(res.data);
    } catch {
      setError('Failed to load users.');
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await api.post('/admin/users', form);
      setSuccess(`User "${form.username}" created successfully!`);
      setForm({ username: '', password: '', display_name: '' });
      await loadUsers();
      onUsersChanged?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create user.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(userId, username) {
    if (!confirm(`Delete user "${username}"? This will also delete all their messages.`)) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      await loadUsers();
      onUsersChanged?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete user.');
    }
  }

  function getInitials(name) {
    return (name || '?').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.headerTitle}>
          <span>⚙️</span>
          <span>Admin Panel</span>
          <span style={{ fontSize: 12, background: '#6366f1', color: '#fff', padding: '2px 8px', borderRadius: 10, fontWeight: 500 }}>
            {users.length} users
          </span>
        </div>
        <button
          style={styles.closeBtn}
          onClick={onClose}
          onMouseEnter={e => { e.target.style.borderColor = '#555'; e.target.style.color = '#ccc'; }}
          onMouseLeave={e => { e.target.style.borderColor = '#2a2a2a'; e.target.style.color = '#888'; }}
        >
          ← Back to Chat
        </button>
      </div>

      <div style={styles.body}>
        {/* Create User Form */}
        <div style={styles.section}>
          <div style={styles.sectionTitle}>Create New User</div>
          <form onSubmit={handleCreate}>
            <div style={styles.formGrid}>
              <div style={styles.field}>
                <label style={styles.label}>Username *</label>
                <input
                  style={styles.input}
                  type="text"
                  placeholder="e.g. alice"
                  value={form.username}
                  onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                  required
                  minLength={3}
                  onFocus={e => (e.target.style.borderColor = '#6366f1')}
                  onBlur={e => (e.target.style.borderColor = '#2a2a2a')}
                />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Password *</label>
                <input
                  style={styles.input}
                  type="password"
                  placeholder="Min 6 characters"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  required
                  minLength={6}
                  onFocus={e => (e.target.style.borderColor = '#6366f1')}
                  onBlur={e => (e.target.style.borderColor = '#2a2a2a')}
                />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Display Name</label>
                <input
                  style={styles.input}
                  type="text"
                  placeholder="Optional, defaults to username"
                  value={form.display_name}
                  onChange={e => setForm(f => ({ ...f, display_name: e.target.value }))}
                  onFocus={e => (e.target.style.borderColor = '#6366f1')}
                  onBlur={e => (e.target.style.borderColor = '#2a2a2a')}
                />
              </div>
              <button
                type="submit"
                style={{
                  ...styles.createBtn,
                  background: loading ? '#4547a0' : '#6366f1',
                  cursor: loading ? 'not-allowed' : 'pointer',
                }}
                disabled={loading}
                onMouseEnter={e => !loading && (e.target.style.background = '#5254cc')}
                onMouseLeave={e => !loading && (e.target.style.background = '#6366f1')}
              >
                {loading ? 'Creating…' : '+ Create'}
              </button>
            </div>
            {error && <div style={styles.error}>{error}</div>}
            {success && <div style={styles.success}>{success}</div>}
          </form>
        </div>

        {/* Users Table */}
        <div style={styles.section}>
          <div style={styles.sectionTitle}>All Users</div>
          {users.length === 0 ? (
            <div style={{ color: '#555', fontSize: 13 }}>No users yet.</div>
          ) : (
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>User</th>
                  <th style={styles.th}>Username</th>
                  <th style={styles.th}>Role</th>
                  <th style={styles.th}>Created</th>
                  <th style={styles.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td style={styles.td}>
                      <span style={{ ...styles.avatarCircle, background: u.avatar_color }}>
                        {getInitials(u.display_name)}
                      </span>
                      {u.display_name}
                    </td>
                    <td style={styles.td}>@{u.username}</td>
                    <td style={styles.td}>
                      {u.is_admin ? (
                        <span style={{ ...styles.badge, background: 'rgba(99,102,241,0.2)', color: '#818cf8' }}>
                          Admin
                        </span>
                      ) : (
                        <span style={{ ...styles.badge, background: 'rgba(136,136,136,0.15)', color: '#888' }}>
                          Member
                        </span>
                      )}
                    </td>
                    <td style={styles.td}>
                      {new Date(u.created_at.replace(' ', 'T') + (u.created_at.endsWith('Z') ? '' : 'Z')).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td style={styles.td}>
                      {!u.is_admin && (
                        <button
                          style={styles.deleteBtn}
                          onClick={() => handleDelete(u.id, u.username)}
                          onMouseEnter={e => { e.target.style.borderColor = '#ef4444'; e.target.style.color = '#ef4444'; }}
                          onMouseLeave={e => { e.target.style.borderColor = '#2a2a2a'; e.target.style.color = '#666'; }}
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';

export default function ProfilePage() {
  const { user, isAdmin } = useAuth();
  const [form, setForm] = useState({ name: user?.name || '', avatar: user?.avatar || '' });
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await authAPI.updateProfile(form);
      setSuccess('Profile updated successfully!');
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ padding: '40px 24px', maxWidth: 640 }}>
      <div className="page-header">
        <h1 className="page-title">Profile</h1>
        <p className="page-subtitle">Manage your account settings</p>
      </div>

      <div className="card mb-4">
        <div className="card-header">
          <div className="flex items-center gap-3">
            <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem' }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>{user?.name}</div>
              <div className="text-muted">{user?.email}</div>
            </div>
            <div style={{ marginLeft: 'auto' }}>
              {isAdmin
                ? <span className="badge badge-purple">Admin</span>
                : <span className="badge badge-gray">User</span>
              }
            </div>
          </div>
        </div>
        <div className="card-body">
          {success && <div className="alert alert-success">✅ {success}</div>}
          {error && <div className="alert alert-error">⚠️ {error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" value={user?.email} disabled style={{ opacity: 0.6 }} />
            </div>
            <div className="form-group">
              <label className="form-label">Avatar URL</label>
              <input className="form-input" value={form.avatar} onChange={e => setForm({ ...form, avatar: e.target.value })} placeholder="https://..." />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : 'Save changes'}
            </button>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="stat-label">Account Info</div>
          <table style={{ marginTop: 12 }}>
            <tbody>
              <tr><td style={{ color: 'var(--muted)', paddingLeft: 0, width: 120 }}>User ID</td><td>{user?.id}</td></tr>
              <tr><td style={{ color: 'var(--muted)', paddingLeft: 0 }}>Role</td><td><span className={`badge ${isAdmin ? 'badge-purple' : 'badge-gray'}`}>{user?.role}</span></td></tr>
              <tr><td style={{ color: 'var(--muted)', paddingLeft: 0 }}>Member since</td><td>{user?.created_at ? new Date(user.created_at).toLocaleDateString() : '—'}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

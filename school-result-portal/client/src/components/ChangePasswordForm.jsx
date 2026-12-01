// client/src/components/ChangePasswordForm.jsx
import { useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const ChangePasswordForm = ({ onClose }) => {
  const { login } = useAuth(); // not needed, but keeps context available
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirm) {
      setError('New password and confirmation do not match');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.patch('/auth/change-password', {
        currentPassword, newPassword,
      });
      // Server issues a fresh token; swap it in so we stay logged in
      if (res.data.token) {
        localStorage.setItem('token', res.data.token);
      }
      setSuccess('Password changed. Your old sessions have been signed out.');
      setCurrentPassword(''); setNewPassword(''); setConfirm('');
      setTimeout(() => onClose?.(), 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card">
      <h3>Change Password</h3>
      <form onSubmit={onSubmit} className="form">
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <label>
          Current Password
          <input type="password" value={currentPassword}
                 onChange={(e) => setCurrentPassword(e.target.value)} required />
        </label>
        <label>
          New Password <span className="muted">(min 8 characters)</span>
          <input type="password" minLength={8} value={newPassword}
                 onChange={(e) => setNewPassword(e.target.value)} required />
        </label>
        <label>
          Confirm New Password
          <input type="password" minLength={8} value={confirm}
                 onChange={(e) => setConfirm(e.target.value)} required />
        </label>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving…' : 'Change Password'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => onClose?.()}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChangePasswordForm;
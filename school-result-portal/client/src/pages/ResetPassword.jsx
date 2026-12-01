// client/src/pages/ResetPassword.jsx
import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { appConfig } from '../config/appConfig';

const ResetPassword = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!token) setError('Missing reset token. Please use the link from your email.');
  }, [token]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (password.length < 8) { setError('Password must be at least 8 characters'); return; }
    if (password !== confirm) { setError('Passwords do not match'); return; }

    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword: password });
      setSuccess('Password reset successful! Redirecting to login…');
      setTimeout(() => navigate('/login', { replace: true }), 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <img src={appConfig.logoUrl} alt="logo" />
          <h1>{appConfig.schoolName}</h1>
          <p>Set a new password</p>
        </div>

        <form onSubmit={onSubmit} className="auth-form">
          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <label>
            New Password <span className="muted">(min 8 characters)</span>
            <input type="password" minLength={8} value={password}
                   onChange={(e) => setPassword(e.target.value)} disabled={!token} required />
          </label>
          <label>
            Confirm Password
            <input type="password" minLength={8} value={confirm}
                   onChange={(e) => setConfirm(e.target.value)} disabled={!token} required />
          </label>

          <button type="submit" className="btn btn-primary" disabled={submitting || !token}>
            {submitting ? 'Resetting…' : 'Reset Password'}
          </button>

          <p className="auth-help"><Link to="/login">← Back to login</Link></p>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;
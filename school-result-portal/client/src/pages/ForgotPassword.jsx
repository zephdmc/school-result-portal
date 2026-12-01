
// client/src/pages/ForgotPassword.jsx

import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { appConfig } from '../config/appConfig';
import './ForgotPassword.css';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const res = await api.post('/auth/forgot-password', {
        email: email.trim(),
      });

      setSuccess(
        res.data.message ||
        'If an account exists with this email, password reset instructions will be sent.'
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to process your request. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="forgot-page">
      <div className="forgot-container">

        {/* Back to home */}
        <div className="forgot-topbar">
          <Link to="/Landing" className="forgot-home-link">
            <span aria-hidden="true">←</span>
            Back to Home
          </Link>
        </div>

        <section className="forgot-card">

          {/* School branding */}
          <div className="forgot-brand">
            {appConfig.logoUrl && (
              <img
                src={appConfig.logoUrl}
                alt={`${appConfig.shortName} logo`}
                className="forgot-logo"
              />
            )}

            <h1>{appConfig.schoolName}</h1>
            <p>Student Result Management Portal</p>
          </div>

          {/* Page heading */}
          <div className="forgot-heading">
            <div className="forgot-icon" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="25"
                height="25"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
            </div>

            <h2>Forgot Your Password?</h2>

            <p>
              Enter the email address associated with your account.
              We will send you instructions to reset your password.
            </p>
          </div>

          <form onSubmit={onSubmit} className="forgot-form">

            {error && (
              <div className="forgot-message forgot-error" role="alert">
                {error}
              </div>
            )}

            {success && (
              <div className="forgot-message forgot-success" role="status">
                {success}
              </div>
            )}

            <div className="forgot-field">
              <label htmlFor="forgot-email">Email Address</label>

              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your registered email"
                required
              />
            </div>

            <button
              type="submit"
              className="forgot-submit"
              disabled={submitting}
            >
              {submitting ? 'Sending...' : 'Send Reset Instructions'}
            </button>

          </form>

          <div className="forgot-login">
            <Link to="/login">
              <span aria-hidden="true">←</span>
              Back to Login
            </Link>
          </div>

          <div className="forgot-support">
            <p>
              Still having trouble?
              <br />
              Contact the {appConfig.schoolName} ICT unit for assistance.
            </p>
          </div>

        </section>

        <footer className="forgot-footer">
          <p>
            &copy; {new Date().getFullYear()} {appConfig.schoolName}.
            All rights reserved.
          </p>
        </footer>

      </div>
    </main>
  );
};

export default ForgotPassword;

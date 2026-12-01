
import { useState, useEffect } from 'react';
import {
  useNavigate,
  useLocation,
  Link,
} from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { appConfig } from '../config/appConfig';
import './Login.css';

const roleHome = {
  admin: '/admin',
  teacher: '/teacher',
  student: '/student',
  parent: '/parent',
};

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect users who are already authenticated
  useEffect(() => {
    if (user) {
      navigate(roleHome[user.role] || '/unauthorized', {
        replace: true,
      });
    }
  }, [user, navigate]);

  const onSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setSubmitting(true);

    try {
      const loggedIn = await login(email.trim(), password);

      const redirectTo =
        location.state?.from?.pathname ||
        roleHome[loggedIn.role] ||
        '/unauthorized';

      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-container">

        {/* Back to home */}
        <div className="login-topbar">
          <Link to="/Landing" className="login-home-link">
            <span aria-hidden="true">←</span>
            Back to Home
          </Link>
        </div>

        <section className="login-card">

          {/* School branding */}
          <div className="login-brand">
            {appConfig.logoUrl && (
              <img
                src={appConfig.logoUrl}
                alt={`${appConfig.shortName} logo`}
                className="login-logo"
              />
            )}

            <h1>{appConfig.schoolName}</h1>
            <p>Student Result Management Portal</p>
          </div>

          <div className="login-heading">
            <h2>Welcome Back</h2>
            <p>Sign in to access your school portal.</p>
          </div>

          <form onSubmit={onSubmit} className="login-form">

            {error && (
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            <div className="login-field">
              <label htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                required
              />
            </div>

            <div className="login-field">
              <div className="login-password-label">
                <label htmlFor="login-password">Password</label>

                <Link to="/forgot-password">
                  Forgot password?
                </Link>
              </div>

              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
            </div>

            <button
              type="submit"
              className="login-submit"
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="login-support">
            <p>
              Having trouble signing in?
              <br />
              Contact the {appConfig.schoolName} ICT unit for assistance.
            </p>
          </div>

        </section>

        <footer className="login-footer">
          <p>
            &copy; {new Date().getFullYear()} {appConfig.schoolName}.
            All rights reserved.
          </p>
        </footer>

      </div>
    </main>
  );
};

export default Login;

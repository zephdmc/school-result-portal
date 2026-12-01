
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { appConfig } from '../../config/appConfig';

const roleLabel = {
  admin: 'Administrator',
  teacher: 'Teacher',
  student: 'Student',
  parent: 'Parent',
};

const DashboardLayout = ({ title, children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const handleLogout = () => {
    setProfileOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Close dropdown with Escape
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setProfileOpen(false);
      }
    };

    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const initials = (user?.fullName || 'User')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  const currentRole = roleLabel[user?.role] || user?.role || 'User';

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">

          {/* School branding */}
          <div className="brand">
            <div className="brand-logo-wrap">
              <img
                src={appConfig.logoUrl}
                alt={`${appConfig.schoolName} logo`}
              />
            </div>

            <div className="brand-text">
              <h1>{appConfig.schoolName}</h1>
              <span className="brand-sub">
                Result Management Portal
              </span>
            </div>
          </div>

          {/* User information and logout */}
          <div className="user-chip" ref={profileRef}>

            <button
              type="button"
              className="user-avatar profile-avatar-toggle"
              onClick={() => setProfileOpen((prev) => !prev)}
              aria-label="Open user profile menu"
              aria-expanded={profileOpen}
              aria-haspopup="menu"
            >
              {initials}
            </button>

            <div className="user-chip-info">
              <span className="user-chip-name">
                {user?.fullName || 'User'}
              </span>

              <span className="badge badge-role">
                {currentRole}
              </span>
            </div>

            <div className="header-divider" />

            <button
              type="button"
              className="btn dashboard-logout"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
            >
              <svg
                viewBox="0 0 24 24"
                width="19"
                height="19"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <path d="M16 17l5-5-5-5" />
                <path d="M21 12H9" />
              </svg>

              <span>Sign Out</span>
            </button>

            {/* Mobile profile dropdown */}
            {profileOpen && (
              <div className="mobile-profile-dropdown" role="menu">
                <div className="mobile-profile-info">
                  <div className="mobile-profile-avatar">
                    {initials}
                  </div>

                  <div className="mobile-profile-details">
                    <strong>{user?.fullName || 'User'}</strong>
                    <span className="badge badge-role">
                      {currentRole}
                    </span>
                  </div>
                </div>

                <div className="mobile-profile-divider" />

                <button
                  type="button"
                  className="mobile-profile-logout"
                  onClick={handleLogout}
                  role="menuitem"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <path d="M16 17l5-5-5-5" />
                    <path d="M21 12H9" />
                  </svg>

                  Sign Out
                </button>
              </div>
            )}
          </div>

        </div>
      </header>

      <main className="app-main">
        {children}
      </main>
    </div>
  );
};

export default DashboardLayout;

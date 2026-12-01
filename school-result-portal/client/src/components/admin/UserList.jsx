
import { useEffect, useState, useCallback } from 'react';
import api from '../../services/api';
import RegisterUserForm from './RegisterUserForm';

const FILTERS = [
  { key: '', label: 'All' },
  { key: 'admin', label: 'Admins' },
  { key: 'teacher', label: 'Teachers' },
  { key: 'student', label: 'Students' },
  { key: 'parent', label: 'Parents' },
];

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

const UserList = () => {
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showRegister, setShowRegister] = useState(false);

  // Debounce search by 300ms
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);

    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = { page, limit: 20 };

      if (filter) params.role = filter;
      if (debouncedSearch) params.search = debouncedSearch;

      const res = await api.get('/users', { params });

      setUsers(res.data.users || []);
      setTotal(res.data.total || 0);
      setPages(res.data.pages || 1);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Failed to load users.'
      );
    } finally {
      setLoading(false);
    }
  }, [filter, debouncedSearch, page]);

  useEffect(() => {
    load();
  }, [load]);

  // Close the registration modal using Escape
  useEffect(() => {
    if (!showRegister) return;

    const handleEscape = (e) => {
      if (e.key === 'Escape') setShowRegister(false);
    };

    window.addEventListener('keydown', handleEscape);

    return () => window.removeEventListener('keydown', handleEscape);
  }, [showRegister]);

  const onToggle = async (u) => {
    if (!window.confirm(`${u.isActive ? 'Deactivate' : 'Reactivate'} ${u.fullName}?`)) return;

    try {
      await api.patch(`/users/${u._id}/toggle-active`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const onResetPassword = async (u) => {
    const newPassword = window.prompt(
      `Set a new password for ${u.fullName}.\nMin 8 characters. Their current sessions will be signed out.`
    );

    if (!newPassword) return;

    if (newPassword.length < 8) {
      alert('Password must be at least 8 characters');
      return;
    }

    try {
      const res = await api.post(`/users/${u._id}/reset-password`, {
        newPassword,
      });

      alert(res.data.message);
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  // Registration succeeded: close modal and refresh the list
  const handleCreated = () => {
    setShowRegister(false);
    setPage(1);
    load();
  };

  return (
    <div className="card admin-users-card">
      <div className="card-header admin-users-header">
        <h3>Registered Users ({total})</h3>

        {/* Mobile-only registration button */}
        <button
          type="button"
          className="admin-mobile-register-btn"
          onClick={() => setShowRegister(true)}
        >
          <span className="admin-register-plus">+</span>
          Register User
        </button>

        <div className="filter-row admin-user-filters">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              className={`chip ${filter === f.key ? 'chip-active' : ''}`}
              onClick={() => {
                setFilter(f.key);
                setPage(1);
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="search-row admin-users-search">
        <input
          placeholder="Search by name, email, admission no, or staff ID…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading && <p className="admin-users-loading">Loading users…</p>}

      {error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && (
        <>
          {/* MOBILE USER CARDS */}
          <div className="admin-mobile-user-cards">
            {users.length === 0 && (
              <div className="admin-mobile-empty">
                No users match your search.
              </div>
            )}

            {users.map((u) => (
              <div className="admin-mobile-user-card" key={u._id}>
                <div className="admin-mobile-user-top">
                  <div className="admin-user-avatar">
                    {getInitials(u.fullName)}
                  </div>

                  <div className="admin-mobile-user-info">
                    <div className="admin-mobile-user-name">
                      {u.fullName}
                    </div>

                    <div className="admin-mobile-user-email">
                      {u.email}
                    </div>
                  </div>

                  <span className={`badge badge-${u.role}`}>
                    {u.role}
                  </span>
                </div>

                <div className="admin-mobile-user-meta">
                  {(u.staffId || u.admissionNumber) && (
                    <div>
                      <span className="admin-user-meta-label">ID</span>
                      <span>
                        {u.staffId || u.admissionNumber}
                      </span>
                    </div>
                  )}

                  <div>
                    <span className="admin-user-meta-label">Class</span>
                    <span>{u.currentClass?.name || '—'}</span>
                  </div>

                  <div>
                    <span className="admin-user-meta-label">Status</span>
                    <span
                      className={`admin-user-status ${
                        u.isActive ? 'is-active' : 'is-inactive'
                      }`}
                    >
                      <span className="admin-status-dot" />
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>

                <div className="admin-mobile-user-actions">
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => onToggle(u)}
                  >
                    {u.isActive ? 'Deactivate' : 'Reactivate'}
                  </button>

                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => onResetPassword(u)}
                  >
                    Reset Password
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* DESKTOP TABLE — kept intact */}
          <div className="table-wrap admin-users-desktop-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Email / ID</th>
                  <th>Class</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>
                {users.length === 0 && (
                  <tr>
                    <td colSpan={6} className="empty">
                      No users match.
                    </td>
                  </tr>
                )}

                {users.map((u) => (
                  <tr key={u._id}>
                    <td>{u.fullName}</td>

                    <td>
                      <span className={`badge badge-${u.role}`}>
                        {u.role}
                      </span>
                    </td>

                    <td className="muted">
                      {u.email}
                      <br />
                      <small>
                        {u.staffId || u.admissionNumber || '—'}
                      </small>
                    </td>

                    <td>{u.currentClass?.name || '—'}</td>

                    <td>
                      <span
                        className={`badge ${
                          u.isActive
                            ? 'badge-active'
                            : 'badge-inactive'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    <td className="action-cell">
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => onToggle(u)}
                      >
                        {u.isActive ? 'Deactivate' : 'Reactivate'}
                      </button>

                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => onResetPassword(u)}
                      >
                        Reset Password
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pages > 1 && (
            <div className="pager admin-users-pager">
              <button
                className="btn btn-ghost btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                ← Previous
              </button>

              <span className="muted">
                Page {page} of {pages}
              </span>

              <button
                className="btn btn-ghost btn-sm"
                disabled={page >= pages}
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}

      {/* MOBILE REGISTRATION MODAL */}
      {showRegister && (
        <div
          className="admin-register-overlay"
          onClick={() => setShowRegister(false)}
        >
          <div
            className="admin-register-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-register-modal-header">
              <div>
                <span className="admin-register-modal-eyebrow">
                  USER MANAGEMENT
                </span>
                <h3>Register User</h3>
              </div>

              <button
                type="button"
                className="admin-register-close"
                onClick={() => setShowRegister(false)}
                aria-label="Close registration"
              >
                ×
              </button>
            </div>

            <div className="admin-register-modal-body">
              <RegisterUserForm onCreated={handleCreated} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserList;

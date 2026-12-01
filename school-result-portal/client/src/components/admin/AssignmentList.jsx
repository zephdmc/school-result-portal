
// client/src/components/admin/AssignmentList.jsx
import { useEffect, useState, useCallback } from 'react';
import api from '../../services/api';
import AssignTeacherForm from './AssignTeacherForm';

const AssignmentList = ({ refreshKey = 0 }) => {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const res = await api.get('/assignments');
      setAssignments(res.data.assignments || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load assignments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  useEffect(() => {
    if (!showModal) return;

    const handleEscape = (e) => {
      if (e.key === 'Escape') setShowModal(false);
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [showModal]);

  const onDelete = async (a) => {
    const subject = a.subject?.name || 'this subject';
    const className = a.class?.name || 'this class';
    const teacher = a.teacher?.fullName || 'this teacher';

    if (!window.confirm(`Remove ${subject} — ${className} from ${teacher}?`)) return;

    try {
      await api.delete(`/assignments/${a._id}`);
      await load();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to remove assignment');
    }
  };

  const handleCreated = async () => {
    setShowModal(false);
    await load();
  };

  return (
    <>
      <div className="card admin-assignment-list">
        <div className="card-header admin-assignment-header">
          <h3>Active Assignments ({assignments.length})</h3>

          <button
            type="button"
            className="btn btn-primary admin-mobile-assign-btn"
            onClick={() => setShowModal(true)}
          >
            + Assign Teacher
          </button>
        </div>

        {loading && <p>Loading assignments…</p>}

        {error && <div className="alert alert-error">{error}</div>}

        {!loading && !error && (
          <>
            {/* Desktop table */}
            <div className="table-wrap admin-desktop-assignment-table">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Session</th>
                    <th>Class</th>
                    <th>Subject</th>
                    <th>Teacher</th>
                    <th></th>
                  </tr>
                </thead>

                <tbody>
                  {assignments.length === 0 && (
                    <tr>
                      <td colSpan={5} className="empty">
                        No assignments yet.
                      </td>
                    </tr>
                  )}

                  {assignments.map((a) => (
                    <tr key={a._id}>
                      <td>{a.session}</td>
                      <td>{a.class?.name || '—'}</td>
                      <td>
                        {a.subject?.name || '—'}{' '}
                        {a.subject?.isCore && (
                          <span className="badge badge-core">Core</span>
                        )}
                      </td>
                      <td>
                        {a.teacher?.fullName || '—'}
                        <br />
                        <small>{a.teacher?.staffId || ''}</small>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => onDelete(a)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile assignment cards */}
            <div className="admin-mobile-assignment-cards">
              {assignments.length === 0 ? (
                <div className="admin-assignment-empty">
                  <div className="admin-empty-icon">▤</div>
                  <strong>No assignments yet</strong>
                  <p>Start by assigning a teacher to a subject and class.</p>
                </div>
              ) : (
                assignments.map((a) => (
                  <article className="admin-assignment-card" key={a._id}>
                    <div className="admin-assignment-card-top">
                      <div>
                        <span className="admin-assignment-label">SUBJECT</span>
                        <h4>{a.subject?.name || 'Unknown subject'}</h4>
                      </div>

                      {a.subject?.isCore && (
                        <span className="badge badge-core">Core</span>
                      )}
                    </div>

                    <div className="admin-assignment-details">
                      <div>
                        <span>Class</span>
                        <strong>{a.class?.name || '—'}</strong>
                      </div>

                      <div>
                        <span>Academic session</span>
                        <strong>{a.session || '—'}</strong>
                      </div>
                    </div>

                    <div className="admin-assignment-teacher">
                      <div className="admin-teacher-avatar">
                        {(a.teacher?.fullName || 'T').charAt(0).toUpperCase()}
                      </div>

                      <div>
                        <span>Assigned teacher</span>
                        <strong>{a.teacher?.fullName || 'Unknown teacher'}</strong>
                        <small>{a.teacher?.staffId || ''}</small>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="admin-assignment-remove"
                      onClick={() => onDelete(a)}
                    >
                      Remove assignment
                    </button>
                  </article>
                ))
              )}
            </div>
          </>
        )}
      </div>

      {/* Mobile assignment modal */}
      {showModal && (
        <div
          className="admin-assignment-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
        >
          <div
            className="admin-assignment-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-assignment-modal-title"
          >
            <div className="admin-assignment-modal-header">
              <div>
                <span>ACADEMIC MANAGEMENT</span>
                <h3 id="admin-assignment-modal-title">Assign Teacher</h3>
                <p>Connect a teacher to a subject and class.</p>
              </div>

              <button
                type="button"
                className="admin-assignment-modal-close"
                onClick={() => setShowModal(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <AssignTeacherForm onCreated={handleCreated} />
          </div>
        </div>
      )}
    </>
  );
};

export default AssignmentList;

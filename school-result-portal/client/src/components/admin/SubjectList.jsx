
import { useEffect, useState, useCallback } from 'react';
import api from '../../services/api';
import CreateSubjectForm from './CreateSubjectForm';

const SubjectList = ({ refreshKey = 0 }) => {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const res = await api.get('/subjects');
      setSubjects(res.data.subjects || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Failed to load subjects.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  // Close modal with Escape key
  useEffect(() => {
    if (!showCreate) return;

    const handleEscape = (e) => {
      if (e.key === 'Escape') setShowCreate(false);
    };

    window.addEventListener('keydown', handleEscape);

    return () => window.removeEventListener('keydown', handleEscape);
  }, [showCreate]);

  // Subject successfully created
  const handleCreated = () => {
    setShowCreate(false);
    load();
  };

  return (
    <div className="card admin-subjects-card">
      <div className="card-header admin-subjects-header">
        <h3>Subjects ({subjects.length})</h3>

        {/* Mobile-only create button */}
        <button
          type="button"
          className="admin-mobile-create-subject-btn"
          onClick={() => setShowCreate(true)}
        >
          <span className="admin-subject-plus">+</span>
          Create Subject
        </button>
      </div>

      {loading && <p className="admin-subjects-loading">Loading subjects…</p>}

      {error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && (
        <>
          {/* MOBILE SUBJECT CARDS */}
          <div className="admin-mobile-subject-cards">
            {subjects.length === 0 && (
              <div className="admin-mobile-subject-empty">
                No subjects have been created yet.
              </div>
            )}

            {subjects.map((s) => (
              <div className="admin-mobile-subject-card" key={s._id}>
                <div className="admin-mobile-subject-top">
                  <div className="admin-subject-icon">
                    <span>{s.code?.charAt(0) || 'S'}</span>
                  </div>

                  <div className="admin-mobile-subject-info">
                    <h4>{s.name}</h4>
                    <span className="admin-mobile-subject-code">
                      {s.code}
                    </span>
                  </div>

                  <span
                    className={`admin-subject-type ${
                      s.isCore ? 'is-core' : 'is-elective'
                    }`}
                  >
                    {s.isCore ? 'Core' : 'Elective'}
                  </span>
                </div>

                <div className="admin-mobile-subject-footer">
                  <span className="admin-subject-footer-label">
                    Subject Classification
                  </span>

                  <span className={`admin-subject-classification ${
                    s.isCore ? 'is-core' : 'is-elective'
                  }`}>
                    {s.isCore ? 'Required for promotion' : 'Optional subject'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* DESKTOP SUBJECT TABLE */}
          <div className="table-wrap admin-subjects-desktop-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Code</th>
                  <th>Type</th>
                </tr>
              </thead>

              <tbody>
                {subjects.length === 0 && (
                  <tr>
                    <td colSpan={3} className="empty">
                      No subjects yet.
                    </td>
                  </tr>
                )}

                {subjects.map((s) => (
                  <tr key={s._id}>
                    <td>{s.name}</td>

                    <td>
                      <code>{s.code}</code>
                    </td>

                    <td>
                      {s.isCore ? (
                        <span className="badge badge-core">Core</span>
                      ) : (
                        <span className="badge badge-elective">
                          Elective
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* MOBILE CREATE SUBJECT MODAL */}
      {showCreate && (
        <div
          className="admin-subject-create-overlay"
          onClick={() => setShowCreate(false)}
        >
          <div
            className="admin-subject-create-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-subject-create-modal-header">
              <div>
                <span className="admin-subject-modal-eyebrow">
                  SUBJECT MANAGEMENT
                </span>
                <h3>Create Subject</h3>
              </div>

              <button
                type="button"
                className="admin-subject-create-close"
                onClick={() => setShowCreate(false)}
                aria-label="Close create subject form"
              >
                ×
              </button>
            </div>

            <div className="admin-subject-create-modal-body">
              <CreateSubjectForm onCreated={handleCreated} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubjectList;


import { useEffect, useState } from 'react';
import api from '../../services/api';

const ACTION_LABELS = {
  'user.create': 'User created',
  'user.toggle_active': 'User activated/deactivated',
  'user.reset_password': 'User password reset',
  'user.link_students': 'Parent linked to students',
  'subject.create': 'Subject created',
  'assignment.create': 'Teacher assigned',
  'assignment.delete': 'Assignment removed',
  'result.approve': 'Results approved',
  'result.reject': 'Results rejected',
  'result.publish': 'Results published',
  'promotion.rule_upsert': 'Promotion rule saved',
  'promotion.rule_delete': 'Promotion rule deleted',
  'promotion.run': 'Promotion executed',
};

const formatDate = (date) => {
  if (!date) return '—';

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return '—';

  return parsed.toLocaleString();
};

const getActionClass = (action = '') => {
  if (action.includes('delete') || action.includes('reject')) {
    return 'audit-danger';
  }

  if (action.includes('approve') || action.includes('publish')) {
    return 'audit-success';
  }

  if (action.includes('create') || action.includes('run')) {
    return 'audit-primary';
  }

  return 'audit-neutral';
};

const AuditLogPanel = () => {
  const [logs, setLogs] = useState([]);
  const [actions, setActions] = useState([]);
  const [filterAction, setFilterAction] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');

    try {
      const params = {
        page,
        limit: 30,
      };

      if (filterAction) {
        params.action = filterAction;
      }

      const res = await api.get('/users/audit-log', { params });

      setLogs(res.data.logs || []);
      setActions(res.data.actions || []);
      setPages(res.data.pages || 1);
      setTotal(res.data.total || 0);
    } catch (err) {
      setError(err.message || 'Failed to load activity logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filterAction, page]);

  const getMetadata = (metadata) => {
    if (!metadata || Object.keys(metadata).length === 0) {
      return null;
    }

    return JSON.stringify(metadata, null, 2);
  };

  return (
    <div className="audit-panel">

      {/* HEADER */}
      <div className="audit-panel-header">
        <div className="audit-panel-title">
          <div className="audit-panel-icon">
            <span>↗</span>
          </div>

          <div>
            <h3>Activity Log</h3>
            <p>Monitor administrative activities and system events</p>
          </div>
        </div>

        <div className="audit-total-count">
          <span>Total Events</span>
          <strong>{total.toLocaleString()}</strong>
        </div>
      </div>

      {/* FILTER */}
      <div className="audit-filter-container">
        <div className="audit-filter-label">
          <span>Filter Activity</span>
        </div>

        <select
          value={filterAction}
          onChange={(e) => {
            setFilterAction(e.target.value);
            setPage(1);
          }}
          className="audit-filter-select"
        >
          <option value="">All actions</option>

          {actions.map((a) => (
            <option key={a} value={a}>
              {ACTION_LABELS[a] || a}
            </option>
          ))}
        </select>
      </div>

      {/* LOADING */}
      {loading && (
        <div className="audit-loading">
          <span className="audit-spinner"></span>
          <span>Loading activity records…</span>
        </div>
      )}

      {/* ERROR */}
      {error && (
        <div className="audit-error">
          <span className="audit-error-icon">!</span>
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* EMPTY STATE */}
          {logs.length === 0 && (
            <div className="audit-empty">
              <div className="audit-empty-icon">⌕</div>
              <strong>No activity recorded</strong>
              <p>
                There are no activity records matching this filter.
              </p>
            </div>
          )}

          {/* MOBILE ACTIVITY CARDS */}
          {logs.length > 0 && (
            <div className="audit-mobile-list">
              {logs.map((l) => {
                const metadata = getMetadata(l.metadata);

                return (
                  <article className="audit-mobile-card" key={l._id}>

                    <div className="audit-card-top">
                      <div className="audit-actor">
                        <div className="audit-actor-avatar">
                          {(l.actorName || 'U')
                            .trim()
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div className="audit-actor-info">
                          <strong>{l.actorName || 'Unknown User'}</strong>
                          <span>{l.actorRole || 'Unknown role'}</span>
                        </div>
                      </div>

                      <span
                        className={`audit-action-badge ${getActionClass(l.action)}`}
                      >
                        {ACTION_LABELS[l.action] || l.action}
                      </span>
                    </div>

                    <div className="audit-card-date">
                      <span className="audit-date-icon">◷</span>
                      {formatDate(l.createdAt)}
                    </div>

                    <div className="audit-card-target">
                      <div className="audit-target-label">
                        Target
                      </div>

                      <div className="audit-target-value">
                        <strong>{l.targetModel || 'Unknown Model'}</strong>

                        {l.targetId && (
                          <span className="audit-target-id">
                              ID: {String(l.targetId).slice(-6)}
                          </span>
                        )}
                      </div>
                    </div>

                    {metadata && (
                      <div className="audit-card-details">
                        <div className="audit-details-label">
                          Activity Details
                        </div>

                        <pre>{metadata}</pre>
                      </div>
                    )}

                    <div className="audit-card-footer">
                      <span className="audit-ip-label">IP Address</span>
                      <span className="audit-ip-value">
                        {l.ip || 'Not available'}
                      </span>
                    </div>

                  </article>
                );
              })}
            </div>
          )}

          {/* DESKTOP TABLE */}
          {logs.length > 0 && (
            <div className="audit-desktop-table">
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>When</th>
                      <th>Actor</th>
                      <th>Action</th>
                      <th>Target</th>
                      <th>Details</th>
                      <th>IP</th>
                    </tr>
                  </thead>

                  <tbody>
                    {logs.map((l) => (
                      <tr key={l._id}>
                        <td>
                          <small>{formatDate(l.createdAt)}</small>
                        </td>

                        <td>
                          {l.actorName || '—'}
                          <br />
                          <small className="muted">
                            {l.actorRole}
                          </small>
                        </td>

                        <td>
                          <span className="badge badge-audit">
                            {ACTION_LABELS[l.action] || l.action}
                          </span>
                        </td>

                        <td className="muted">
                          {l.targetModel}

                          {l.targetId && (
                            <>
                              <br />
                              <small>{String(l.targetId).slice(-6)}</small>
                            </>
                          )}
                        </td>

                        <td className="muted">
  {getMetadata(l.metadata) ? (
    <pre className="audit-desktop-metadata">
      {getMetadata(l.metadata)}
    </pre>
  ) : (
    '—'
  )}
</td>


                        <td className="muted">
                          <small>{l.ip || '—'}</small>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PAGINATION */}
          {pages > 1 && (
            <div className="audit-pagination">
              <button
                type="button"
                className="audit-page-btn"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <span>←</span>
                Previous
              </button>

              <div className="audit-page-info">
                <span>Page</span>
                <strong>{page}</strong>
                <span>of {pages}</span>
              </div>

              <button
                type="button"
                className="audit-page-btn"
                disabled={page >= pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <span>→</span>
              </button>
            </div>
          )}
        </>
      )}

    </div>
  );
};

export default AuditLogPanel;

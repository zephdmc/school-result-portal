
import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import { appConfig } from '../../config/appConfig';

const TERMS = ['First Term', 'Second Term', 'Third Term'];

const outcomeClass = {
  promoted: 'outcome-promoted',
  retained: 'outcome-retained',
  graduated: 'outcome-graduated',
};

const RunPromotionPanel = () => {
  const [classes, setClasses] = useState([]);
  const [logs, setLogs] = useState([]);

  const [form, setForm] = useState({
    classId: '',
    session: appConfig.academicSession || '2025/2026',
    term: appConfig.currentTerm || 'Third Term',
  });

  const [preview, setPreview] = useState(null);
  const [force, setForce] = useState(false);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadStatic = useCallback(async () => {
    try {
      const [c, l] = await Promise.all([
        api.get('/classes'),
        api.get('/promotions/logs'),
      ]);

      setClasses(c.data.classes || []);
      setLogs(l.data.logs || []);
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Failed to load promotion data.'
      );
    }
  }, []);

  useEffect(() => {
    loadStatic();
  }, [loadStatic]);

  const update = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setPreview(null);
    setSuccess('');
    setForce(false);
  };

  const runPreview = async () => {
    setError('');
    setSuccess('');
    setPreview(null);
    setForce(false);

    if (!form.classId || !form.session || !form.term) {
      setError('Class, session, and term are required');
      return;
    }

    setLoading(true);

    try {
      const res = await api.post('/promotions/preview', form);
      setPreview(res.data);
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Failed to calculate promotion outcomes.'
      );
    } finally {
      setLoading(false);
    }
  };

  const execute = async () => {
    if (!preview) return;

    const confirmMsg =
      `Run promotion for ${preview.fromClass.name} → ` +
      `${preview.toClass?.name || 'GRADUATION'}?\n\n` +
      `• ${preview.summary.promoted} promoted\n` +
      `• ${preview.summary.retained} retained\n` +
      `• ${preview.summary.graduated} graduated\n\n` +
      `This will move ${preview.summary.promoted} student(s) into ` +
      `${preview.toClass?.name || 'alumni status'}. This action is logged and cannot be undone.`;

    if (!window.confirm(confirmMsg)) return;

    setError('');
    setSuccess('');
    setRunning(true);

    try {
      const res = await api.post('/promotions/run', { ...form, force });
      setSuccess(res.data.message);
      setPreview(null);
      setForce(false);
      await loadStatic();
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Failed to run promotion.'
      );
    } finally {
      setRunning(false);
    }
  };

  const sortedOutcomes = useMemo(() => {
    if (!preview) return [];

    const order = { graduated: 0, promoted: 1, retained: 2 };

    return [...preview.outcomes].sort((a, b) => {
      const o = (order[a.outcome] ?? 99) - (order[b.outcome] ?? 99);
      if (o) return o;

      return (a.student?.fullName || '').localeCompare(
        b.student?.fullName || ''
      );
    });
  }, [preview]);

  return (
    <div className="promo-layout">

      {/* Promotion form */}
      <div className="card promotion-panel">
        <div className="promotion-heading">
          <div className="promotion-heading-icon">
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 7h18M3 12h18M3 17h18" />
              <path d="M8 3v4M16 10v4M12 15v4" />
            </svg>
          </div>

          <div>
            <h3>Run Promotion</h3>
            <span className="promotion-subtitle">
              Student progression management
            </span>
          </div>
        </div>

        <p className="promotion-description">
          Review student outcomes before proceeding. No student records are
          changed until you confirm the promotion.
        </p>

        {error && <div className="alert alert-error promotion-alert">{error}</div>}
        {success && <div className="alert alert-success promotion-alert">{success}</div>}

        <div className="form promotion-form">
          <label className="promotion-field">
            <span className="promotion-field-label">From Class</span>

            <select
              value={form.classId}
              onChange={update('classId')}
              required
            >
              <option value="">Select class</option>

              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} {c.nextClass ? `→ ${c.nextClass.name}` : '(graduating)'}
                </option>
              ))}
            </select>
          </label>

          <div className="promotion-session-term">
            <label className="promotion-field">
              <span className="promotion-field-label">Academic session</span>

              <input
                value={form.session}
                onChange={update('session')}
                placeholder="2025/2026"
                required
              />
            </label>

            <label className="promotion-field">
              <span className="promotion-field-label">Term</span>

              <select
                value={form.term}
                onChange={update('term')}
                required
              >
                {TERMS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>

          <button
            type="button"
            className="btn btn-primary promotion-preview-btn"
            onClick={runPreview}
            disabled={loading || running}
          >
            {loading ? (
              <>
                <span className="promotion-spinner" />
                Computing outcomes…
              </>
            ) : (
              <>
                <svg
                  viewBox="0 0 24 24"
                  width="17"
                  height="17"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                Preview Outcomes
              </>
            )}
          </button>
        </div>

        {/* Preview */}
        {preview && (
          <div className="promotion-preview">

            {/* Already run warning */}
            {preview.existingRun && (
              <div className="promotion-existing-warning">
                <div className="promotion-warning-title">
                  <span className="promotion-warning-icon">!</span>
                  Previous promotion detected
                </div>

                <p>
                  Promotion for <strong>{preview.fromClass.name}</strong> in{' '}
                  {form.session} has already been run.
                </p>

                <div className="promotion-warning-meta">
                  {new Date(preview.existingRun.runAt).toDateString()} ·{' '}
                  {preview.existingRun.runBy}
                </div>

                {!force && (
                  <label className="promotion-force-option">
                    <input
                      type="checkbox"
                      checked={force}
                      onChange={(e) => setForce(e.target.checked)}
                    />

                    <span className="promotion-force-check" />

                    <span className="promotion-force-text">
                      <strong>Allow force re-run</strong>
                      <small>Use only if you are certain</small>
                    </span>
                  </label>
                )}
              </div>
            )}

            {/* Summary */}
            <div className="promotion-summary-heading">
              <span>Promotion overview</span>
              <span className="promotion-preview-tag">PREVIEW</span>
            </div>

            <div className="summary-grid promotion-summary-grid">
              <div className="summary-tile promotion-total-tile">
                <span>Total Students</span>
                <strong>{preview.summary.total}</strong>
              </div>

              <div className="summary-tile promotion-promoted-tile">
                <span>Promoted</span>
                <strong>{preview.summary.promoted}</strong>
              </div>

              <div className="summary-tile promotion-retained-tile">
                <span>Retained</span>
                <strong>{preview.summary.retained}</strong>
              </div>

              <div className="summary-tile promotion-graduated-tile">
                <span>Graduated</span>
                <strong>{preview.summary.graduated}</strong>
              </div>
            </div>

            {/* Desktop outcome table */}
            <div className="table-wrap promotion-desktop-outcomes">
              <table className="data-table result-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Adm No</th>
                    <th>Subjects</th>
                    <th>Average</th>
                    <th>Core</th>
                    <th>Credits</th>
                    <th>Outcome</th>
                    <th>Reason</th>
                  </tr>
                </thead>

                <tbody>
                  {sortedOutcomes.map((o) => (
                    <tr
                      key={o.student?._id || o.student}
                      className={outcomeClass[o.outcome]}
                    >
                      <td>{o.student?.fullName || '—'}</td>
                      <td className="muted">{o.student?.admissionNumber || '—'}</td>
                      <td>{o.subjectCount}</td>
                      <td><strong>{o.average}%</strong></td>
                      <td>
                        {o.corePassed === null ? '—' : o.corePassed ? '✔' : '✖'}
                      </td>
                      <td>{o.credits}</td>
                      <td>
                        <span className={`badge badge-outcome-${o.outcome}`}>
                          {o.outcome}
                        </span>
                      </td>
                      <td><small>{o.reason}</small></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile outcome cards */}
            <div className="promotion-mobile-outcomes">
              {sortedOutcomes.map((o) => (
                <article
                  key={o.student?._id || o.student}
                  className={`promotion-student-card ${outcomeClass[o.outcome] || ''}`}
                >
                  <div className="promotion-student-card-top">
                    <div className="promotion-student-avatar">
                      {(o.student?.fullName || 'S').charAt(0).toUpperCase()}
                    </div>

                    <div className="promotion-student-info">
                      <strong>{o.student?.fullName || 'Unknown student'}</strong>
                      <span>{o.student?.admissionNumber || 'No admission number'}</span>
                    </div>

                    <span className={`badge badge-outcome-${o.outcome}`}>
                      {o.outcome}
                    </span>
                  </div>

                  <div className="promotion-student-stats">
                    <div>
                      <span>Average</span>
                      <strong>{o.average}%</strong>
                    </div>

                    <div>
                      <span>Subjects</span>
                      <strong>{o.subjectCount}</strong>
                    </div>

                    <div>
                      <span>Credits</span>
                      <strong>{o.credits}</strong>
                    </div>

                    <div>
                      <span>Core subjects</span>
                      <strong className={o.corePassed === false ? 'promotion-core-fail' : 'promotion-core-pass'}>
                        {o.corePassed === null ? 'N/A' : o.corePassed ? 'Passed' : 'Failed'}
                      </strong>
                    </div>
                  </div>

                  {o.reason && (
                    <div className="promotion-student-reason">
                      <span>Outcome reason</span>
                      <p>{o.reason}</p>
                    </div>
                  )}
                </article>
              ))}
            </div>

            {/* Confirm */}
            {(preview.summary.promoted > 0 || preview.summary.graduated > 0) && (
              <div className="promotion-confirm-section">
                <div className="promotion-confirm-note">
                  <span className="promotion-confirm-icon">!</span>
                  <span>
                    Preview only. Confirming will permanently apply the promotion.
                  </span>
                </div>

                <button
                  type="button"
                  className="btn btn-gold promotion-confirm-btn"
                  onClick={execute}
                  disabled={running || (preview.existingRun && !force)}
                  title={
                    preview.existingRun && !force
                      ? 'Enable force re-run above to proceed'
                      : ''
                  }
                >
                  {running ? (
                    <>
                      <span className="promotion-spinner" />
                      Processing promotion…
                    </>
                  ) : (
                    <>
                      <svg
                        viewBox="0 0 24 24"
                        width="18"
                        height="18"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M5 12l4 4L19 6" />
                      </svg>
                      Confirm & Run Promotion
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Past promotion runs */}
      <div className="card promotion-history-panel">
        <div className="card-header promotion-history-header">
          <div>
            <h3>Past Runs ({logs.length})</h3>
            <span className="promotion-subtitle">Promotion activity history</span>
          </div>
        </div>

        {logs.length === 0 ? (
          <p className="muted promotion-no-history">
            No promotion has been run yet.
          </p>
        ) : (
          <div className="logs-list promotion-logs-list">
            {logs.map((l) => (
              <div key={l._id} className="log-item promotion-log-card">
                <div className="log-head promotion-log-head">
                  <strong>{l.fromClass?.name || 'Unknown class'}</strong>
                  {l.toClass ? ` → ${l.toClass.name}` : ' → Graduated'}
                  <span className="muted">
                  {' '}· {l.term} {l.session}
                  </span>
                </div>

                <div className="log-meta promotion-log-meta">
                  {new Date(l.runAt).toDateString()} · {l.runBy?.fullName || '—'}
                </div>

                <div className="log-summary promotion-log-summary">
                  <span className="badge badge-outcome-promoted">
                    {l.summary.promoted} promoted
                  </span>

                  <span className="badge badge-outcome-retained">
                    {l.summary.retained} retained
                  </span>

                  {l.summary.graduated > 0 && (
                    <span className="badge badge-outcome-graduated">
                      {l.summary.graduated} graduated
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RunPromotionPanel;

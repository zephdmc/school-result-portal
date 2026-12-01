
import { useCallback, useEffect, useState } from 'react';
import api from '../../services/api';
import { appConfig } from '../../config/appConfig';

const emptyForm = {
  fromClass: '',
  session: appConfig.academicSession || '2025/2026',
  minimumAverage: 50,
  requireCorePass: true,
  minimumCoreScore: 50,
  minimumCredits: '',
  creditScore: 50,
};

const PromotionRulesPanel = () => {
  const [classes, setClasses] = useState([]);
  const [rules, setRules] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [c, r] = await Promise.all([
        api.get('/classes'),
        api.get('/promotions/rules'),
      ]);

      setClasses(c.data.classes || []);
      setRules(r.data.rules || []);
    } catch (err) {
      setError(err.message || 'Unable to load promotion rules.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const update = (key) => (e) => {
    const value =
      e.target.type === 'checkbox'
        ? e.target.checked
        : e.target.value;

    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.fromClass || !form.session) {
      setError('Class and session are required.');
      return;
    }

    setSaving(true);

    try {
      await api.post('/promotions/rules', {
        fromClass: form.fromClass,
        session: form.session,
        minimumAverage: Number(form.minimumAverage),
        requireCorePass: form.requireCorePass,
        minimumCoreScore: Number(form.minimumCoreScore),
        minimumCredits:
          form.minimumCredits === ''
            ? null
            : Number(form.minimumCredits),
        creditScore: Number(form.creditScore),
      });

      setSuccess('Promotion rule saved successfully.');
      await load();
    } catch (err) {
      setError(err.message || 'Failed to save promotion rule.');
    } finally {
      setSaving(false);
    }
  };

  const editRule = (r) => {
    setForm({
      fromClass: r.fromClass?._id || '',
      session: r.session,
      minimumAverage: r.minimumAverage,
      requireCorePass: r.requireCorePass,
      minimumCoreScore: r.minimumCoreScore,
      minimumCredits: r.minimumCredits ?? '',
      creditScore: r.creditScore,
    });

    setSuccess('');
    setError('');

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const deleteRule = async (r) => {
    if (
      !window.confirm(
        `Delete rule for ${r.fromClass?.name} · ${r.session}?`
      )
    ) {
      return;
    }

    try {
      await api.delete(`/promotions/rules/${r._id}`);
      await load();
    } catch (err) {
      alert(err.message || 'Failed to delete promotion rule.');
    }
  };

  const clearForm = () => {
    setForm({ ...emptyForm });
    setError('');
    setSuccess('');
  };

  return (
    <div className="promotion-rules-layout">

      {/* RULE CONFIGURATION */}
      <section className="promotion-rules-form-section">
        <div className="promotion-rules-panel">

          <div className="promotion-rules-heading">
            <div className="promotion-rules-heading-icon">
              <span>⚙</span>
            </div>

            <div>
              <h3>Promotion Rule</h3>
              <p>Configure student promotion requirements</p>
            </div>
          </div>

          <div className="promotion-rules-description">
            Set the academic thresholds students must meet before moving
            to the next class. Saving a rule for an existing class and
            session will replace the previous configuration.
          </div>

          <form
            onSubmit={onSubmit}
            className="promotion-rules-form"
          >
            {error && (
              <div className="promotion-rules-alert promotion-rules-error">
                <span className="promotion-rules-alert-icon">!</span>
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="promotion-rules-alert promotion-rules-success">
                <span className="promotion-rules-alert-icon">✓</span>
                <span>{success}</span>
              </div>
            )}

            {/* CLASS */}
            <div className="promotion-rules-field">
              <label className="promotion-rules-label">
                From Class
              </label>

              <select
                value={form.fromClass}
                onChange={update('fromClass')}
                required
              >
                <option value="">Select class</option>

                {classes.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}{' '}
                    {c.nextClass
                      ? `→ ${c.nextClass.name}`
                      : '(Graduating)'}
                  </option>
                ))}
              </select>
            </div>

            {/* SESSION */}
            <div className="promotion-rules-field">
              <label className="promotion-rules-label">
                Academic Session
              </label>

              <input
                type="text"
                value={form.session}
                onChange={update('session')}
                placeholder="e.g. 2025/2026"
                required
              />
            </div>

            {/* AVERAGE + CREDIT SCORE */}
            <div className="promotion-rules-two-fields">

              <div className="promotion-rules-field">
                <label className="promotion-rules-label">
                  Minimum Average
                </label>

                <div className="promotion-rules-input-suffix">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={form.minimumAverage}
                    onChange={update('minimumAverage')}
                    required
                  />
                  <span>%</span>
                </div>
              </div>

              <div className="promotion-rules-field">
                <label className="promotion-rules-label">
                  Credit Score
                </label>

                <div className="promotion-rules-input-suffix">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={form.creditScore}
                    onChange={update('creditScore')}
                    required
                  />
                  <span>%</span>
                </div>
              </div>

            </div>

            {/* CORE SUBJECT REQUIREMENT */}
            <div className="promotion-rules-core-option">
              <label className="promotion-rules-checkbox">
                <input
                  type="checkbox"
                  checked={form.requireCorePass}
                  onChange={update('requireCorePass')}
                />

                <span className="promotion-rules-checkbox-mark"></span>

                <span className="promotion-rules-checkbox-content">
                  <strong>Require Core Subject Pass</strong>
                  <small>
                    Students must meet the minimum score in core subjects.
                  </small>
                </span>
              </label>
            </div>

            {/* MINIMUM CORE SCORE */}
            {form.requireCorePass && (
              <div className="promotion-rules-field promotion-rules-core-score">
                <label className="promotion-rules-label">
                  Minimum Core Score
                </label>

                <div className="promotion-rules-input-suffix">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={form.minimumCoreScore}
                    onChange={update('minimumCoreScore')}
                    required
                  />
                  <span>%</span>
                </div>

                <small className="promotion-rules-field-hint">
                  Minimum score required in each core subject.
                </small>
              </div>
            )}

            {/* MINIMUM CREDITS */}
            <div className="promotion-rules-field">
              <label className="promotion-rules-label">
                Minimum Credits
                <span className="promotion-rules-optional">
                  Optional
                </span>
              </label>

              <input
                type="number"
                min="0"
                value={form.minimumCredits}
                onChange={update('minimumCredits')}
                placeholder="Leave blank to disable"
              />

              <small className="promotion-rules-field-hint">
                Required number of subjects meeting the credit score.
              </small>
            </div>

            {/* ACTIONS */}
            <div className="promotion-rules-actions">
              <button
                type="submit"
                className="promotion-rules-save-btn"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <span className="promotion-rules-spinner"></span>
                    Saving Rule…
                  </>
                ) : (
                  <>
                    <span>✓</span>
                    Save Promotion Rule
                  </>
                )}
              </button>

              <button
                type="button"
                className="promotion-rules-clear-btn"
                onClick={clearForm}
              >
                Clear Form
              </button>
            </div>

          </form>
        </div>
      </section>

      {/* CONFIGURED RULES */}
      <section className="promotion-rules-list-section">
        <div className="promotion-rules-list-panel">

          <div className="promotion-rules-list-header">
            <div>
              <h3>Configured Rules</h3>
              <p>Manage existing promotion thresholds</p>
            </div>

            <span className="promotion-rules-count">
              {rules.length}
            </span>
          </div>

          {loading && (
            <div className="promotion-rules-loading">
              <span className="promotion-rules-spinner"></span>
              <span>Loading promotion rules…</span>
            </div>
          )}

          {!loading && rules.length === 0 && (
            <div className="promotion-rules-empty">
              <div className="promotion-rules-empty-icon">⚙</div>
              <strong>No promotion rules configured</strong>
              <p>
                Create your first rule using the configuration form.
              </p>
            </div>
          )}

          {!loading && rules.length > 0 && (
            <>
              {/* MOBILE CARDS */}
              <div className="promotion-rules-mobile-list">
                {rules.map((r) => (
                  <div
                    key={r._id}
                    className="promotion-rules-mobile-card"
                  >
                    <div className="promotion-rules-card-header">
                      <div className="promotion-rules-class-icon">
                        {r.fromClass?.name?.charAt(0) || 'C'}
                      </div>

                      <div className="promotion-rules-card-title">
                        <strong>{r.fromClass?.name || 'Unknown Class'}</strong>
                        <span>{r.session}</span>
                      </div>

                      <span className="promotion-rules-card-status">
                        Active
                      </span>
                    </div>

                    <div className="promotion-rules-card-stats">
                      <div className="promotion-rules-stat">
                        <span>Min Average</span>
                        <strong>{r.minimumAverage}%</strong>
                      </div>

                      <div className="promotion-rules-stat">
                        <span>Credit Score</span>
                        <strong>{r.creditScore}%</strong>
                      </div>

                      <div className="promotion-rules-stat">
                        <span>Core Pass</span>
                        <strong className={r.requireCorePass ? 'enabled' : 'disabled'}>
                          {r.requireCorePass ? 'Required' : 'Optional'}
                        </strong>
                      </div>

                      <div className="promotion-rules-stat">
                        <span>Core Score</span>
                        <strong>
                          {r.requireCorePass
                            ? `${r.minimumCoreScore}%`
                            : '—'}
                        </strong>
                      </div>
                    </div>

                    {r.minimumCredits != null && (
                      <div className="promotion-rules-credit-info">
                        <span>Minimum Credits</span>
                        <strong>
                          {r.minimumCredits} subjects @ {r.creditScore}%
                        </strong>
                      </div>
                    )}

                    <div className="promotion-rules-card-actions">
                      <button
                        type="button"
                        className="promotion-rules-edit-btn"
                        onClick={() => editRule(r)}
                      >
                        Edit Rule
                      </button>

                      <button
                        type="button"
                        className="promotion-rules-delete-btn"
                        onClick={() => deleteRule(r)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* DESKTOP TABLE */}
              <div className="promotion-rules-desktop-table">
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Class</th>
                        <th>Session</th>
                        <th>Min Avg</th>
                        <th>Core</th>
                        <th>Credits</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {rules.map((r) => (
                        <tr key={r._id}>
                          <td>
                            <strong>{r.fromClass?.name}</strong>
                          </td>

                          <td>{r.session}</td>

                          <td>{r.minimumAverage}%</td>

                          <td>
                            {r.requireCorePass ? (
                              <span className="badge badge-core">
                                ≥ {r.minimumCoreScore}
                              </span>
                            ) : (
                              <span className="muted">—</span>
                            )}
                          </td>

                          <td>
                            {r.minimumCredits != null
                              ? `${r.minimumCredits} @ ${r.creditScore}`
                              : <span className="muted">—</span>}
                          </td>

                          <td className="promotion-rules-table-actions">
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => editRule(r)}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => deleteRule(r)}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

        </div>
      </section>

    </div>
  );
};

export default PromotionRulesPanel;

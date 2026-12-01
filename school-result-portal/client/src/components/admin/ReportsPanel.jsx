
import { useEffect, useState } from 'react';
import api from '../../services/api';
import { appConfig } from '../../config/appConfig';

const TERMS = ['First Term', 'Second Term', 'Third Term'];

const ReportsPanel = () => {
  const [classes, setClasses] = useState([]);
  const [form, setForm] = useState({
    classId: '',
    session: appConfig.academicSession || '2025/2026',
    term: appConfig.currentTerm || 'First Term',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cumulative, setCumulative] = useState(false);

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const res = await api.get('/classes');
        setClasses(res.data.classes || []);
      } catch (err) {
        setError(
          err.response?.data?.message || 'Failed to load classes.'
        );
      }
    };

    fetchClasses();
  }, []);

  const update = (k) => (e) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const download = async () => {
    if (!form.classId) {
      setError('Select a class first');
      return;
    }

    if (!form.session.trim()) {
      setError('Enter an academic session');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const params = {
        classId: form.classId,
        session: form.session.trim(),
      };

      if (cumulative) {
        params.cumulative = '1';
      } else {
        params.term = form.term;
      }

      const res = await api.get('/results/report-cards-batch', {
        params,
        responseType: 'blob',
      });

      const klass = classes.find((c) => c._id === form.classId);

      const reportType = cumulative
        ? form.session.replace(/\//g, '-')
        : form.term.replace(/\s+/g, '-');

      const filename = `class-report-cards-${klass?.name || 'class'}-${reportType}-${form.session.replace(/\//g, '-')}.zip`;

      const url = URL.createObjectURL(
        new Blob([res.data], { type: 'application/zip' })
      );

      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();

      // Delay revocation to ensure the browser starts the download.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Failed to download report cards.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card reports-panel">
      <div className="reports-panel-heading">
        <div className="reports-heading-icon">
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
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <path d="M14 2v6h6" />
            <path d="M8 13h8M8 17h5" />
          </svg>
        </div>

        <div>
          <h3>Bulk Report Cards</h3>
          <span className="reports-panel-subtitle">
            Class reports & export
          </span>
        </div>
      </div>

      <p className="reports-description">
        Download student report cards in one ZIP file. Only published results
        are included.
      </p>

      {error && (
        <div className="alert alert-error reports-error">
          {error}
        </div>
      )}

      <div className="form reports-form">
        <label className="reports-field">
          <span className="reports-field-label">Class</span>
          <select
            value={form.classId}
            onChange={update('classId')}
          >
            <option value="">Select class</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <div className="reports-session-term">
          <label className="reports-field">
            <span className="reports-field-label">Academic session</span>
            <input
              value={form.session}
              onChange={update('session')}
              placeholder="2025/2026"
            />
          </label>

          <label className="reports-field">
            <span className="reports-field-label">Term</span>
            <select
              value={form.term}
              onChange={update('term')}
              disabled={cumulative}
            >
              {TERMS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Cumulative report option */}
        <label className={`reports-cumulative-option ${cumulative ? 'active' : ''}`}>
          <input
            type="checkbox"
            checked={cumulative}
            onChange={(e) => setCumulative(e.target.checked)}
          />

          <span className="reports-custom-checkbox">
            <svg
              viewBox="0 0 24 24"
              width="13"
              height="13"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 12l4 4L19 6" />
            </svg>
          </span>

          <span className="reports-cumulative-text">
            <strong>Full session report</strong>
            <small>Include all terms in one report</small>
          </span>

          <span className="reports-cumulative-tag">
            ALL TERMS
          </span>
        </label>

        <button
          type="button"
          className="btn btn-primary reports-download-btn"
          onClick={download}
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="reports-spinner" />
              Preparing ZIP file…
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
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <path d="M7 10l5 5 5-5" />
                <path d="M12 15V3" />
              </svg>
              Download Report Cards
            </>
          )}
        </button>

        <div className="reports-download-note">
          <svg
            viewBox="0 0 24 24"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="M7 9h10M7 13h6" />
          </svg>
          <span>PDF reports bundled in a ZIP archive</span>
        </div>
      </div>
    </div>
  );
};

export default ReportsPanel;

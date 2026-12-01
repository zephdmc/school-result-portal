//client/src/components/teacher/ResultEntry.jsx
import { useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import { appConfig } from '../../config/appConfig';
import BulkImport from './BulkImport';
const TERMS = ['First Term', 'Second Term', 'Third Term'];

const STATUS_LABEL = {
  draft: 'Draft', submitted: 'Submitted', approved: 'Approved',
  published: 'Published', rejected: 'Rejected', new: 'Not Entered',
};

const gradeFor = (total) => {
  if (total >= 75) return 'A1';
  if (total >= 70) return 'B2';
  if (total >= 65) return 'B3';
  if (total >= 60) return 'C4';
  if (total >= 55) return 'C5';
  if (total >= 50) return 'C6';
  if (total >= 45) return 'D7';
  if (total >= 40) return 'E8';
  return 'F9';
};

const isEditable = (status) => status === 'new' || status === 'draft' || status === 'rejected';

const ResultEntry = ({ assignment, onClose }) => {
  const [term, setTerm] = useState(appConfig.currentTerm || 'First Term');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [mode, setMode] = useState('manual'); // 'manual' | 'import'

  const loadRoster = async (selectedTerm) => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.get(
        `/assignments/${assignment._id}/roster?term=${encodeURIComponent(selectedTerm)}`
      );
      const mapped = res.data.roster.map((r) => ({
        student: r.student,
        caScore: r.result?.caScore ?? '',
        examScore: r.result?.examScore ?? '',
        status: r.result?.status || 'new',
        rejectionReason: r.result?.rejectionReason || '',
        resultId: r.result?._id || null,
      }));
      setRows(mapped);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoster(term);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  const updateRow = (idx, field, value) => {
    setRows((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r))
    );
  };

  const dirty = useMemo(
    () => rows.some((r) => {
      if (!isEditable(r.status)) return false;
      return r.caScore !== '' || r.examScore !== '';
    }),
    [rows]
  );

  const hasDrafts = useMemo(() => rows.some((r) => r.status === 'draft'), [rows]);

  const handleSave = async () => {
    setError(''); setSuccess('');
    const records = rows
      .filter((r) => isEditable(r.status))
      .filter((r) => r.caScore !== '' && r.examScore !== '')
      .map((r) => ({
        studentId: r.student._id,
        caScore: Number(r.caScore),
        examScore: Number(r.examScore),
      }));

    if (records.length === 0) {
      setError('Enter at least one CA and Exam score before saving.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.post('/results/batch', {
        assignmentId: assignment._id,
        term,
        records,
      });
      setSuccess(
        `${res.data.saved} result(s) saved as draft.${
          res.data.skipped.length ? ` ${res.data.skipped.length} skipped.` : ''
        }`
      );
      await loadRoster(term);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async () => {
    if (!window.confirm('Submit all drafts for approval? You cannot edit while submitted.')) return;
    setError(''); setSuccess('');
    setSubmitting(true);
    try {
      const res = await api.post('/results/submit', {
        assignmentId: assignment._id,
        term,
      });
      setSuccess(res.data.message);
      await loadRoster(term);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3>{assignment.subject.name} — {assignment.class.name}</h3>
          <p className="muted">Session: {assignment.session}</p>
        </div>
        <label style={{ flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ whiteSpace: 'nowrap' }}>Term:</span>
          <select value={term} onChange={(e) => setTerm(e.target.value)}>
            {TERMS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
          </div>
          
<nav className="tabs" style={{ marginTop: '0.5rem', marginBottom: '1rem' }}>
  <button className={`tab ${mode === 'manual' ? 'tab-active' : ''}`} onClick={() => setMode('manual')}>Manual Entry</button>
  <button className={`tab ${mode === 'import' ? 'tab-active' : ''}`} onClick={() => setMode('import')}>Import from Excel</button>
</nav>


      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

          {loading && <p>Loading roster…</p>}
          
          {mode === 'import' ? (
  <BulkImport assignment={assignment} term={term} onImported={() => loadRoster(term)} />
) : (
  <>

      {!loading && (
        <>
          <div className="table-wrap">
            <table className="data-table result-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Student</th>
                  <th>Adm. No</th>
                  <th>CA (max 30)</th>
                  <th>Exam (max 70)</th>
                  <th>Total</th>
                  <th>Grade</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr><td colSpan={8} className="empty">No students in this class.</td></tr>
                )}
                {rows.map((r, idx) => {
                  const editable = isEditable(r.status);
                  const ca = Number(r.caScore) || 0;
                  const exam = Number(r.examScore) || 0;
                  const total = r.caScore !== '' && r.examScore !== '' ? ca + exam : null;
                  const grade = total !== null ? gradeFor(total) : '—';

                  return (
                    <tr key={r.student._id}>
                      <td className="muted">{idx + 1}</td>
                      <td>{r.student.fullName}</td>
                      <td className="muted">{r.student.admissionNumber}</td>
                      <td>
                        {editable ? (
                          <input
                            type="number"
                            min="0" max="30"
                            className="score-input"
                            value={r.caScore}
                            onChange={(e) => updateRow(idx, 'caScore', e.target.value)}
                          />
                        ) : (
                          r.caScore
                        )}
                      </td>
                      <td>
                        {editable ? (
                          <input
                            type="number"
                            min="0" max="70"
                            className="score-input"
                            value={r.examScore}
                            onChange={(e) => updateRow(idx, 'examScore', e.target.value)}
                          />
                        ) : (
                          r.examScore
                        )}
                      </td>
                      <td><strong>{total ?? '—'}</strong></td>
                      <td><span className="grade-cell">{grade}</span></td>
                      <td>
                        <span className={`badge badge-status-${r.status}`}>
                          {STATUS_LABEL[r.status]}
                        </span>
                        {r.status === 'rejected' && r.rejectionReason && (
                          <div className="rejection-note">↳ {r.rejectionReason}</div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="entry-footer">
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={saving || loading || !dirty}
            >
              {saving ? 'Saving…' : 'Save Drafts'}
            </button>
            <button
              className="btn btn-gold"
              onClick={handleSubmit}
              disabled={submitting || !hasDrafts}
            >
              {submitting ? 'Submitting…' : 'Submit for Approval'}
            </button>
          </div>
        </>
                      )}
                        </>
)}
                      
          </div>
        
  );
};

export default ResultEntry;
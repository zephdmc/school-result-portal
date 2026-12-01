// client/src/components/admin/ApprovalPanel.jsx
import { useEffect, useMemo, useState, useCallback } from 'react';
import api from '../../services/api';

const FILTERS = [
  { key: 'submitted', label: 'Pending Approval' },
  { key: 'approved', label: 'Approved (Ready to Publish)' },
  { key: 'published', label: 'Published' },
  { key: 'rejected', label: 'Rejected' },
];

const ApprovalPanel = () => {
  const [filter, setFilter] = useState('submitted');
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(''); setSuccess('');
    try {
      const res = await api.get(`/results?status=${filter}`);
      setResults(res.data.results);
      setSelected(new Set());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  // Group by (class, subject, teacher, term, session)
  const groups = useMemo(() => {
    const map = new Map();
    for (const r of results) {
      const key = `${r.class?._id}|${r.subject?._id}|${r.enteredBy?._id}|${r.term}|${r.session}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          meta: {
            class: r.class, subject: r.subject, teacher: r.enteredBy,
            term: r.term, session: r.session,
          },
          rows: [],
        });
      }
      map.get(key).rows.push(r);
    }
    return Array.from(map.values());
  }, [results]);

  const toggleOne = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleGroup = (rows) => {
    const ids = rows.map((r) => r._id);
    const allSelected = ids.every((id) => selected.has(id));
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (allSelected ? next.delete(id) : next.add(id)));
      return next;
    });
  };

  const runAction = async (action, extra = {}) => {
    const ids = Array.from(selected);
    if (!ids.length) return;
    setBusy(true); setError(''); setSuccess('');
    try {
      const res = await api.post(`/results/${action}`, { resultIds: ids, ...extra });
      setSuccess(res.data.message);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onReject = () => {
    const reason = window.prompt('Reason for rejection:');
    if (!reason || !reason.trim()) return;
    runAction('reject', { reason });
  };

  return (
    <div className="card">
      <div className="card-header">
        <h3>Result Approvals</h3>
        <div className="filter-row">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              className={`chip ${filter === f.key ? 'chip-active' : ''}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}
      {loading && <p>Loading…</p>}

      {!loading && groups.length === 0 && (
        <p className="muted">No results in this category.</p>
      )}

      {!loading && groups.map((g) => (
        <div key={g.key} className="approval-group">
          <div className="approval-group-header">
            <input
              type="checkbox"
              checked={g.rows.every((r) => selected.has(r._id))}
              onChange={() => toggleGroup(g.rows)}
            />
            <div>
              <strong>{g.meta.subject.name}</strong> · {g.meta.class.name}
              <span className="muted"> — {g.meta.teacher.fullName} — {g.meta.term} {g.meta.session}</span>
            </div>
          </div>
          <table className="data-table result-table">
            <thead>
              <tr>
                <th></th>
                <th>Student</th>
                <th>CA</th>
                <th>Exam</th>
                <th>Total</th>
                <th>Grade</th>
                {filter === 'rejected' && <th>Reason</th>}
              </tr>
            </thead>
            <tbody>
              {g.rows.map((r) => (
                <tr key={r._id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selected.has(r._id)}
                      onChange={() => toggleOne(r._id)}
                    />
                  </td>
                  <td>
                    {r.student.fullName}
                    <br />
                    <small>{r.student.admissionNumber}</small>
                  </td>
                  <td>{r.caScore}</td>
                  <td>{r.examScore}</td>
                  <td><strong>{r.totalScore}</strong></td>
                  <td>{r.grade}</td>
                  {filter === 'rejected' && (
                    <td><small className="text-danger">{r.rejectionReason}</small></td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      <div className="entry-footer">
        <span className="muted">{selected.size} selected</span>
        {filter === 'submitted' && (
          <>
            <button className="btn btn-primary" onClick={() => runAction('approve')} disabled={busy || !selected.size}>
              Approve Selected
            </button>
            <button className="btn btn-danger" onClick={onReject} disabled={busy || !selected.size}>
              Reject Selected
            </button>
          </>
        )}
        {filter === 'approved' && (
          <button className="btn btn-gold" onClick={() => runAction('publish')} disabled={busy || !selected.size}>
            Publish Selected
          </button>
        )}
      </div>
    </div>
  );
};

export default ApprovalPanel;
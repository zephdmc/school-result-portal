// client/src/pages/StudentDashboard.jsx
import { useEffect, useState } from 'react';
import DashboardLayout from '../components/Layout/DashboardLayout';
import api from '../services/api';
import { appConfig } from '../config/appConfig';

const TERMS = ['First Term', 'Second Term', 'Third Term'];
const downloadReportCard = async () => {
    try {
      const userId = localStorage.getItem('userId');
      const params = { session };
      if (!cumulative) params.term = term;
      else params.cumulative = '1';
  
      const res = await api.get(
        `/results/report-card/${userId}`,
        { params, responseType: 'blob' }
      );
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = cumulative
        ? `session-report-${session.replace(/\//g, '-')}.pdf`
        : `report-card-${term.replace(/\s+/g, '-')}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message || 'Download failed');
    }
  };
  
const StudentDashboard = () => {
  const [session, setSession] = useState(appConfig.academicSession || '2025/2026');
  const [term, setTerm] = useState(appConfig.currentTerm || 'First Term');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cumulative, setCumulative] = useState(false);
  useEffect(() => {
    setLoading(true);
    setError('');
    setData(null);
    api
      .get('/results/my-results', { params: { session, term } })
      .then((res) => setData(res.data))
      .catch((err) => {
        if (err.response?.status !== 400) setError(err.message);
      })
      .finally(() => setLoading(false));
  }, [session, term]);

  return (
    <DashboardLayout title="My Results">
      <div className="card">
        <div className="card-header">
          <div>
            <h3>View Results</h3>
            <p className="muted">Select a session and term.</p>
          </div>
          <div className="filter-row">
            <input
              value={session}
              onChange={(e) => setSession(e.target.value)}
              placeholder="Session"
              style={{ width: 130 }}
            />
            <select value={term} onChange={(e) => setTerm(e.target.value)}>
              {TERMS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>

        {loading && <p>Loading results…</p>}
        {error && <div className="alert alert-error">{error}</div>}

        {!loading && data && data.results.length === 0 && (
          <p className="muted">
            No published results yet for {term}, {session}. They will appear here once your
            teachers submit and the admin publishes them.
          </p>
              )}
              {!loading && data && data.results.length > 0 && (
                  <>
                  <label className="checkbox-inline" style={{ marginBottom: '1rem' }}>
                  <input
                    type="checkbox"
                    checked={cumulative}
                    onChange={(e) => setCumulative(e.target.checked)}
                  />
                  <span>Session report (all terms)</span>
                </label>
 <button className="btn btn-primary" onClick={downloadReportCard} style={{ marginBottom: '1rem', marginLeft: '0.5rem' }}>
 Download Report Card (PDF)
                      </button>
                      </>
)}

              {!loading && data && data.results.length > 0 && (
                  
          <>
            <div className="summary-grid">
              <div className="summary-tile">
                <span>Subjects</span>
                <strong>{data.summary.totalSubjects}</strong>
              </div>
              <div className="summary-tile">
                <span>Total Score</span>
                <strong>{data.summary.totalScore}</strong>
              </div>
              <div className="summary-tile">
                <span>Average</span>
                <strong>{data.summary.average}%</strong>
              </div>
              <div className="summary-tile">
                <span>Position</span>
                <strong>
                  {data.summary.position ? `${data.summary.position} / ${data.summary.classSize}` : '—'}
                </strong>
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Subject</th>
                    <th>CA (30)</th>
                    <th>Exam (70)</th>
                    <th>Total</th>
                    <th>Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {data.results.map((r, i) => (
                    <tr key={r._id}>
                      <td className="muted">{i + 1}</td>
                      <td>{r.subject.name} {r.subject.isCore && <span className="badge badge-core">Core</span>}</td>
                      <td>{r.caScore}</td>
                      <td>{r.examScore}</td>
                      <td><strong>{r.totalScore}</strong></td>
                      <td><span className="grade-cell">{r.grade}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default StudentDashboard;
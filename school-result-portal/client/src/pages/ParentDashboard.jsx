// client/src/pages/ParentDashboard.jsx
import { useEffect, useState } from 'react';
import DashboardLayout from '../components/Layout/DashboardLayout';
import api from '../services/api';
import { appConfig } from '../config/appConfig';
// import ContactPhonesForm from '../components/ContactPhonesForm'

const TERMS = ['First Term', 'Second Term', 'Third Term'];

const ParentDashboard = () => {
  const [children, setChildren] = useState([]);
  const [activeChild, setActiveChild] = useState(null);
  const [session, setSession] = useState(appConfig.academicSession || '2025/2026');
  const [term, setTerm] = useState(appConfig.currentTerm || 'First Term');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [error, setError] = useState('');
const [tab, setTab] = useState('results');
const [cumulative, setCumulative] = useState(false);

  // Fetch children on mount
  useEffect(() => {
    api
      .get('/users/my-children')
      .then((res) => {
        const list = res.data.children || [];
        setChildren(list);
        if (list.length) setActiveChild(list[0]._id);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // Fetch results when child/session/term changes
  useEffect(() => {
    if (!activeChild) return;
    setResultsLoading(true);
    setError('');
    setData(null);
    api
      .get(`/results/parent-view/${activeChild}`, { params: { session, term } })
      .then((res) => setData(res.data))
      .catch((err) => {
        if (err.response?.status !== 400) setError(err.message);
      })
      .finally(() => setResultsLoading(false));
  }, [activeChild, session, term]);
    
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

  const download = async () => {
    if (!activeChild) return;
    try {
      const res = await api.get(
        `/results/report-card/${activeChild}?session=${encodeURIComponent(session)}&term=${encodeURIComponent(term)}`,
        { responseType: 'blob' }
      );
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-card-${term.replace(/\s+/g, '-')}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message || 'Download failed');
    }
  };

  if (loading) {
    return <DashboardLayout title="Parent Portal"><p>Loading…</p></DashboardLayout>;
  }

  if (children.length === 0) {
    return (
      <DashboardLayout title="Parent Portal">
        <div className="card">
          <p>You are not linked to any students yet. Please contact the school administrator.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
      <DashboardLayout title="Parent Portal">
          <nav className="tabs">
  <button className={`tab ${tab === 'results' ? 'tab-active' : ''}`} onClick={() => setTab('results')}>Results</button>
  <button className={`tab ${tab === 'contact' ? 'tab-active' : ''}`} onClick={() => setTab('contact')}>Contact Info</button>
</nav>
          
      <div className="card">
        <div className="card-header">
          <div>
            <h3>My Children</h3>
            <p className="muted">Select a child to view their published results.</p>
          </div>
        </div>

        <div className="child-grid">
          {children.map((c) => (
            <button
              key={c._id}
              className={`child-tile ${activeChild === c._id ? 'child-tile-active' : ''}`}
              onClick={() => setActiveChild(c._id)}
            >
              <strong>{c.fullName}</strong>
              <span className="muted">{c.admissionNumber}</span>
              <span className="muted">{c.currentClass?.name || '—'}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <div className="card-header">
          <h3>Results</h3>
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

        {error && <div className="alert alert-error">{error}</div>}
        {resultsLoading && <p>Loading results…</p>}

        {!resultsLoading && data && data.results.length === 0 && (
          <p className="muted">No published results yet for {term}, {session}.</p>
        )}

        {!resultsLoading && data && data.results.length > 0 && (
          <>
            <button className="btn btn-primary" onClick={download} style={{ marginBottom: '1rem' }}>
              Download Report Card (PDF)
                      </button>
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

            <div className="summary-grid">
              <div className="summary-tile"><span>Subjects</span><strong>{data.summary.totalSubjects}</strong></div>
              <div className="summary-tile"><span>Total Score</span><strong>{data.summary.totalScore}</strong></div>
              <div className="summary-tile"><span>Average</span><strong>{data.summary.average}%</strong></div>
              <div className="summary-tile">
                <span>Position</span>
                <strong>{data.summary.position ? `${data.summary.position} / ${data.summary.classSize}` : '—'}</strong>
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>#</th><th>Subject</th><th>CA</th><th>Exam</th><th>Total</th><th>Grade</th></tr>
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

export default ParentDashboard;
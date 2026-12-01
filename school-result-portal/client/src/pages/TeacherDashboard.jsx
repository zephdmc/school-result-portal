// client/src/pages/TeacherDashboard.jsx
import { useEffect, useState } from 'react';
import DashboardLayout from '../components/Layout/DashboardLayout';
import api from '../services/api';
import ResultEntry from '../components/teacher/ResultEntry';

const TeacherDashboard = () => {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [active, setActive] = useState(null);

  useEffect(() => {
    api
      .get('/assignments/mine')
      .then((res) => setAssignments(res.data.assignments || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (active) {
    return (
      <DashboardLayout title={`Enter Results — ${active.subject.name} · ${active.class.name}`}>
        <button className="btn btn-ghost btn-sm" onClick={() => setActive(null)}>
          ← Back to assignments
        </button>
        <ResultEntry assignment={active} onClose={() => setActive(null)} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="My Assignments">
      {error && <div className="alert alert-error">{error}</div>}
      {loading && <p>Loading…</p>}

      {!loading && assignments.length === 0 && (
        <div className="card">
          <p>No assignments yet. Your administrator will assign you to a subject and class.</p>
        </div>
      )}

      <div className="assignment-grid">
        {assignments.map((a) => {
          const submitted = a.statusCounts?.submitted || 0;
          const approved = a.statusCounts?.approved || 0;
          const drafts = a.statusCounts?.draft || 0;
          const rejected = a.statusCounts?.rejected || 0;
          const totalEntered = submitted + approved + drafts + rejected;

          return (
            <div key={a._id} className="card assignment-card">
              <div className="assignment-head">
                <div>
                  <h3>{a.subject.name}</h3>
                  <p className="muted">
                    <code>{a.subject.code}</code> · {a.class.name} · {a.session}
                  </p>
                </div>
                {a.subject.isCore && <span className="badge badge-core">Core</span>}
              </div>

              <div className="assignment-stats">
                <div><strong>{a.studentCount}</strong><span>Students</span></div>
                <div><strong>{totalEntered}</strong><span>Entered</span></div>
                <div><strong>{submitted}</strong><span>Submitted</span></div>
                <div><strong>{approved}</strong><span>Approved</span></div>
                {rejected > 0 && (
                  <div><strong className="text-danger">{rejected}</strong><span>Rejected</span></div>
                )}
              </div>

              <button
                className="btn btn-primary"
                onClick={() => setActive(a)}
              >
                Open Result Sheet →
              </button>
            </div>
          );
        })}
      </div>
    </DashboardLayout>
  );
};

export default TeacherDashboard;
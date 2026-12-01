// client/src/components/admin/AssignTeacherForm.jsx
import { useEffect, useState } from 'react';
import api from '../../services/api';
import { appConfig } from '../../config/appConfig';

const AssignTeacherForm = ({ onCreated }) => {
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);

  const [form, setForm] = useState({
    teacherId: '', subjectId: '', classId: '',
    session: appConfig.academicSession || '2025/2026',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/users?role=teacher'),
      api.get('/subjects'),
      api.get('/classes'),
    ]).then(([t, s, c]) => {
      setTeachers(t.data.users || []);
      setSubjects(s.data.subjects || []);
      setClasses(c.data.classes || []);
    });
  }, []);

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!form.teacherId || !form.subjectId || !form.classId || !form.session) {
      setError('All fields required');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/assignments', form);
      setSuccess(
        `${res.data.assignment.teacher.fullName} assigned to ${res.data.assignment.subject.name} — ${res.data.assignment.class.name}`
      );
      setForm((f) => ({ ...f, subjectId: '', classId: '' }));
      onCreated?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card">
      <h3>Assign Teacher</h3>
      <form onSubmit={onSubmit} className="form">
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <label>
          Teacher
          <select value={form.teacherId} onChange={update('teacherId')} required>
            <option value="">— Select teacher —</option>
            {teachers.map((t) => (
              <option key={t._id} value={t._id}>
                {t.fullName} ({t.staffId})
              </option>
            ))}
          </select>
        </label>

        <label>
          Subject
          <select value={form.subjectId} onChange={update('subjectId')} required>
            <option value="">— Select subject —</option>
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </label>

        <label>
          Class
          <select value={form.classId} onChange={update('classId')} required>
            <option value="">— Select class —</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
        </label>

        <label>
          Session
          <input
            value={form.session}
            onChange={update('session')}
            placeholder="2025/2026"
            required
          />
        </label>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Assigning…' : 'Create Assignment'}
        </button>
      </form>
    </div>
  );
};

export default AssignTeacherForm;
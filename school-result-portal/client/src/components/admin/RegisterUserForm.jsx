
import { useEffect, useState } from 'react';
import api from '../../services/api';

const initialForm = {
  fullName: '',
  email: '',
  password: '',
  role: 'teacher',
  staffId: '',
  admissionNumber: '',
  currentClass: '',
  linkedStudents: [],
};

const RegisterUserForm = ({ onCreated }) => {
  const [form, setForm] = useState(initialForm);
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/classes'),
      api.get('/users?role=student&limit=200'),
    ])
      .then(([c, s]) => {
        setClasses(c.data.classes || []);
        setStudents(s.data.users || []);
      })
      .catch((err) => {
        console.error('Failed to load registration data:', err);
        setError('Failed to load classes and students. Please refresh.');
      });
  }, []);

  const update = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const reset = () => setForm(initialForm);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const payload = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      };

      if (form.role === 'teacher') {
        payload.staffId = form.staffId.trim();
      }

      if (form.role === 'student') {
        payload.admissionNumber = form.admissionNumber.trim();
        payload.currentClass = form.currentClass;
      }

      if (form.role === 'parent') {
        payload.linkedStudents = form.linkedStudents;
      }

      const res = await api.post('/users', payload);

      setSuccess(
        `${res.data.user.fullName} registered as ${res.data.user.role}.`
      );

      reset();
      onCreated?.();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'User registration failed.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card">
      <h3>Register User</h3>

      <form onSubmit={onSubmit} className="form">
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <label>
          Full Name
          <input
            value={form.fullName}
            onChange={update('fullName')}
            required
          />
        </label>

        <label>
          Email
          <input
            type="email"
            value={form.email}
            onChange={update('email')}
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            minLength={6}
            value={form.password}
            onChange={update('password')}
            placeholder="At least 6 characters"
            required
          />
        </label>

        <label>
          Role
          <select value={form.role} onChange={update('role')}>
            <option value="teacher">Teacher</option>
            <option value="student">Student</option>
            <option value="parent">Parent / Guardian</option>
            <option value="admin">Admin</option>
          </select>
        </label>

        {form.role === 'teacher' && (
          <label>
            Staff ID
            <input
              value={form.staffId}
              onChange={update('staffId')}
              placeholder="FGC/T/2024/001"
              required
            />
          </label>
        )}

        {form.role === 'student' && (
          <>
            <label>
              Admission Number
              <input
                value={form.admissionNumber}
                onChange={update('admissionNumber')}
                placeholder="FGC/2024/0157"
                required
              />
            </label>

            <label>
              Current Class
              <select
                value={form.currentClass}
                onChange={update('currentClass')}
                required
              >
                <option value="">— Select class —</option>
                {classes.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}

        {form.role === 'parent' && (
          <div className="form-field">
            <label>
              Linked Students{' '}
              <span className="muted">
                (optional — can add later)
              </span>
            </label>

            <div className="multi-select">
              {students.length === 0 && (
                <p className="muted" style={{ fontSize: '0.8rem' }}>
                  No students available yet.
                </p>
              )}

              {students.map((s) => {
                const checked = form.linkedStudents.includes(s._id);

                return (
                  <label key={s._id} className="checkbox">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        setForm((f) => ({
                          ...f,
                          linkedStudents: e.target.checked
                            ? [...f.linkedStudents, s._id]
                            : f.linkedStudents.filter(
                                (id) => id !== s._id
                              ),
                        }));
                      }}
                    />

                    <span>
                      {s.fullName}{' '}
                      <small className="muted">
                        ({s.admissionNumber}
                        {s.currentClass
                          ? ` · ${s.currentClass.name}`
                          : ''}
                        )
                      </small>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? 'Registering…' : 'Register'}
          </button>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={reset}
          >
            Clear
          </button>
        </div>
      </form>
    </div>
  );
};

export default RegisterUserForm;

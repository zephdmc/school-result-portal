// client/src/components/admin/CreateSubjectForm.jsx
import { useState } from 'react';
import api from '../../services/api';

const CreateSubjectForm = ({ onCreated }) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [isCore, setIsCore] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await api.post('/subjects', { name, code, isCore });
      setSuccess(`Subject "${name}" created.`);
      setName('');
      setCode('');
      setIsCore(false);
      onCreated?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card">
      <h3>Create Subject</h3>
      <form onSubmit={onSubmit} className="form">
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <label>
          Subject Name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Physics"
            required
          />
        </label>

        <label>
          Subject Code
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. PHY"
            required
          />
        </label>

        <label className="checkbox">
          <input
            type="checkbox"
            checked={isCore}
            onChange={(e) => setIsCore(e.target.checked)}
          />
          <span>Core subject (required for promotion)</span>
        </label>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create Subject'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateSubjectForm;
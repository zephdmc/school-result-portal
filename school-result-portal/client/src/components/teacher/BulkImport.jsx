// client/src/components/teacher/BulkImport.jsx
import { useState } from 'react';
import api from '../../services/api';

const BulkImport = ({ assignment, term, onImported }) => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [committing, setCommitting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const downloadTemplate = async () => {
    setDownloading(true); setError('');
    try {
      const res = await api.get('/results/import-template', {
        params: { assignmentId: assignment._id, term },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `result-import-${assignment.class.name}-${assignment.subject.code}-${term.replace(/\s+/g, '-')}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading(false);
    }
  };

  const buildFormData = () => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('assignmentId', assignment._id);
    fd.append('term', term);
    return fd;
  };

  const previewFile = async () => {
    if (!file) { setError('Select an Excel file first'); return; }
    setError(''); setSuccess(''); setPreview(null);
    try {
      const res = await api.post('/results/import-preview', buildFormData(), {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setPreview(res.data);
    } catch (err) {
      setError(err.message);
    }
  };

  const commitFile = async () => {
    if (!preview || preview.valid === 0) return;
    setCommitting(true); setError(''); setSuccess('');
    try {
      const res = await api.post('/results/import-commit', buildFormData(), {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSuccess(res.data.message);
      setPreview(null);
      setFile(null);
      onImported?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card" style={{ marginBottom: '1rem' }}>
        <h4>Step 1 — Download Template</h4>
        <p className="muted" style={{ marginTop: 0 }}>
          Contains every student in this class with their admission number and name pre-filled.
          Only fill the <strong>CA</strong> and <strong>Exam</strong> columns.
        </p>
        <button className="btn btn-primary" onClick={downloadTemplate} disabled={downloading}>
          {downloading ? 'Preparing…' : 'Download Template'}
        </button>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <h4>Step 2 — Upload Filled File</h4>
        <input
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={(e) => { setFile(e.target.files[0] || null); setPreview(null); }}
        />
        {file && <p className="muted">Selected: {file.name}</p>}
        <button
          className="btn btn-primary"
          onClick={previewFile}
          disabled={!file}
          style={{ marginTop: '0.5rem' }}
        >
          Validate File
        </button>
      </div>

      {preview && (
        <div className="card">
          <div className="card-header">
            <h4>Step 3 — Review & Import</h4>
            <div>
              <span className="badge badge-active">{preview.valid} valid</span>{' '}
              {preview.invalid > 0 && (
                <span className="badge badge-inactive">{preview.invalid} invalid</span>
              )}
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table result-table">
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Admission</th>
                  <th>Name</th>
                  <th>CA</th>
                  <th>Exam</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((r) => (
                  <tr key={r.rowNumber} className={r.errors.length ? 'outcome-retained' : ''}>
                    <td className="muted">{r.rowNumber}</td>
                    <td>{r.admissionNumber}</td>
                    <td>{r.studentFullName || <span className="text-danger">Not found</span>}</td>
                    <td>{r.caScore ?? '—'}</td>
                    <td>{r.examScore ?? '—'}</td>
                    <td>
                      {r.errors.length === 0 ? (
                        <span className="badge badge-active">OK</span>
                      ) : (
                        <small className="text-danger">{r.errors.join('; ')}</small>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="entry-footer">
            <span className="muted">Only valid rows will be imported.</span>
            <button
              className="btn btn-gold"
              onClick={commitFile}
              disabled={committing || preview.valid === 0}
            >
              {committing ? 'Importing…' : `Import ${preview.valid} Result(s)`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BulkImport;
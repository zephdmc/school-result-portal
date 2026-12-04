
import { useState } from 'react';
import api from '../../services/api';

const ROLES = [
  { value: 'student', label: 'Students' },
  { value: 'teacher', label: 'Teachers' },
  { value: 'parent', label: 'Parents' },
];

const getErrorMessage = (error) =>
  error.response?.data?.message ||
  error.message ||
  'Something went wrong. Please try again.';

const downloadBlob = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(url);
};

const downloadCredentialsCsv = (credentials) => {
  const headers = [
    'Full Name',
    'Email',
    'Role',
    'Temporary Password',
  ];

  const escapeCsv = (value) =>
    `"${String(value ?? '').replace(/"/g, '""')}"`;

  const rows = credentials.map((item) => [
    item.fullName,
    item.email,
    item.role,
    item.temporaryPassword,
  ]);

  const csv = [
    headers.map(escapeCsv).join(','),
    ...rows.map((row) => row.map(escapeCsv).join(',')),
  ].join('\r\n');

  const blob = new Blob(['\uFEFF', csv], {
    type: 'text/csv;charset=utf-8;',
  });

  downloadBlob(blob, 'bulk-user-import-credentials.csv');
};

const BulkUserImport = ({ onImported }) => {
  const [role, setRole] = useState('student');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [credentials, setCredentials] = useState([]);
  const [result, setResult] = useState(null);
  const [loadingTemplate, setLoadingTemplate] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const resetMessages = () => {
    setError('');
    setSuccess('');
    setResult(null);
    setCredentials([]);
  };

  const handleRoleChange = (event) => {
    setRole(event.target.value);
    setFile(null);
    setPreview(null);
    resetMessages();
  };

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];

    resetMessages();
    setPreview(null);

    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith('.xlsx')) {
      setFile(null);
      setError('Please select an Excel .xlsx file.');
      event.target.value = '';
      return;
    }

    setFile(selectedFile);
  };

  const handleTemplateDownload = async () => {
    setLoadingTemplate(true);
    setError('');
    setSuccess('');

    try {
      const response = await api.get(
        `/users/bulk-import/template?role=${role}`,
        { responseType: 'blob' }
      );

      downloadBlob(
        response.data,
        `${role}-import-template.xlsx`
      );

      setSuccess('Excel template downloaded successfully.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingTemplate(false);
    }
  };

  const handlePreview = async (event) => {
    event.preventDefault();

    if (!file) {
      setError('Please select an Excel file first.');
      return;
    }

    setPreviewing(true);
    setError('');
    setSuccess('');
    setPreview(null);
    setResult(null);
    setCredentials([]);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('role', role);

      const response = await api.post(
        '/users/bulk-import/preview',
        formData
      );

      setPreview(response.data);
      setSuccess('File validated. Review the results below.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPreviewing(false);
    }
  };

  const handleImport = async () => {
    if (!file || !preview || preview.valid < 1) return;

    const confirmed = window.confirm(
      `You are about to create ${preview.valid} ${role} account(s). ` +
      `${preview.invalid} invalid record(s) will be skipped. Continue?`
    );

    if (!confirmed) return;

    setImporting(true);
    setError('');
    setSuccess('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('role', role);

      const response = await api.post(
        '/users/bulk-import/commit',
        formData
      );

      const data = response.data;

      setResult(data);
      setCredentials(data.credentials || []);
      setSuccess(data.message || 'Import completed successfully.');

      if (data.created > 0) {
        onImported?.();
      }

      if (data.credentials?.length) {
        downloadCredentialsCsv(data.credentials);
      }

      // The same spreadsheet should not accidentally be imported twice.
      setPreview(null);
      setFile(null);

    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setImporting(false);
    }
  };

  const downloadCredentials = () => {
    if (!credentials.length) return;
    downloadCredentialsCsv(credentials);
  };

  return (
    <section className="card bulk-user-import">
      <div className="bulk-import-heading">
        <div>
          <h2>Bulk Import Users</h2>
          <p>
            Register multiple students, teachers or parents
            using an Excel spreadsheet.
          </p>
        </div>

        <span className="bulk-import-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path
              d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v3h14v-3"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success" role="status">
          {success}
        </div>
      )}

      <div className="bulk-import-steps">
        <div className="bulk-import-step">
          <span>1</span>
          <div>
            <strong>Download template</strong>
            <small>Get the correct Excel format.</small>
          </div>
        </div>

        <div className="bulk-import-step">
          <span>2</span>
          <div>
            <strong>Upload and preview</strong>
            <small>Check records before importing.</small>
          </div>
        </div>

        <div className="bulk-import-step">
          <span>3</span>
          <div>
            <strong>Import accounts</strong>
            <small>Download generated credentials.</small>
          </div>
        </div>
      </div>

      <div className="bulk-import-controls">
        <div className="form-group">
          <label htmlFor="bulk-import-role">User category</label>
          <select
            id="bulk-import-role"
            value={role}
            onChange={handleRoleChange}
            disabled={previewing || importing}
          >
            {ROLES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleTemplateDownload}
          disabled={loadingTemplate || importing}
        >
          {loadingTemplate ? 'Preparing template...' : 'Download Excel Template'}
        </button>
      </div>

      <form onSubmit={handlePreview} className="bulk-import-upload">
        <label htmlFor="bulk-import-file">
          Excel spreadsheet (.xlsx)
        </label>

        <input
          id="bulk-import-file"
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={handleFileChange}
          disabled={previewing || importing}
        />

        {file && (
          <p className="bulk-import-file-name">
            Selected: <strong>{file.name}</strong>
          </p>
        )}

        <button
          type="submit"
          className="btn btn-primary"
          disabled={!file || previewing || importing}
        >
          {previewing ? 'Validating spreadsheet...' : 'Upload and Preview'}
        </button>
      </form>

      {preview && (
        <div className="bulk-import-preview">
          <h3>Import Preview</h3>

          <div className="bulk-import-stats">
            <div>
              <strong>{preview.total}</strong>
              <span>Total records</span>
            </div>

            <div className="is-valid">
              <strong>{preview.valid}</strong>
              <span>Valid records</span>
            </div>

            <div className="is-invalid">
              <strong>{preview.invalid}</strong>
              <span>Invalid records</span>
            </div>
          </div>

          <div className="bulk-import-table-wrap">
            <table className="bulk-import-table">
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Full Name</th>
                  <th>Email</th>

                  {role === 'student' && (
                    <>
                      <th>Admission No.</th>
                      <th>Class</th>
                    </>
                  )}

                  {role === 'teacher' && <th>Staff ID</th>}

                  {role === 'parent' && (
                    <th>Student Admission No.</th>
                  )}

                  <th>Status / Issues</th>
                </tr>
              </thead>

              <tbody>
                {preview.rows.map((row) => (
                  <tr key={row.rowNumber}>
                    <td>{row.rowNumber}</td>
                    <td>{row.fullName || '—'}</td>
                    <td>{row.email || '—'}</td>

                    {role === 'student' && (
                      <>
                        <td>{row.admissionNumber || '—'}</td>
                        <td>{row.className || '—'}</td>
                      </>
                    )}

                    {role === 'teacher' && (
                      <td>{row.staffId || '—'}</td>
                    )}

                    {role === 'parent' && (
                      <td>
                        {row.studentAdmissionNumbers?.join(', ') || '—'}
                      </td>
                    )}

                    <td>
                      {row.valid ? (
                        <span className="bulk-row-valid">Valid</span>
                      ) : (
                        <span className="bulk-row-invalid">
                          {row.errors?.join('; ')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bulk-import-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleImport}
              disabled={preview.valid < 1 || importing}
            >
              {importing
                ? 'Importing accounts...'
                : `Import ${preview.valid} Valid Account(s)`}
            </button>

            <p>
              Invalid records will be skipped. Existing accounts
              will not be overwritten.
            </p>
          </div>
        </div>
      )}

      {result && (
        <div className="bulk-import-result">
          <h3>Import Summary</h3>

          <div className="bulk-import-stats">
            <div className="is-valid">
              <strong>{result.created}</strong>
              <span>Accounts created</span>
            </div>

            <div className="is-invalid">
              <strong>{result.skippedCount}</strong>
              <span>Records skipped</span>
            </div>
          </div>

          {credentials.length > 0 && (
            <div className="bulk-import-credentials">
              <strong>Temporary login credentials are ready.</strong>
              <p>
                Download and securely share these credentials
                with the newly registered users. They are not
                stored in this import screen after you leave it.
              </p>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={downloadCredentials}
              >
                Download Credentials CSV
              </button>
            </div>
          )}

          {result.skipped?.length > 0 && (
            <div className="bulk-import-skipped">
              <h4>Skipped Records</h4>
              <ul>
                {result.skipped.map((item, index) => (
                  <li key={`${item.row}-${index}`}>
                    Row {item.row}: {item.fullName || 'Unnamed'} — {item.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default BulkUserImport;

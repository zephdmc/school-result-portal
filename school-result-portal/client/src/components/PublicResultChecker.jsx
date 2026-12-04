
import { useState } from 'react';
import api from '../services/api';
import './PublicResultChecker.css';

const PublicResultChecker = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [email, setEmail] = useState('');
  const [periods, setPeriods] = useState([]);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  const resetChecker = () => {
    setAdmissionNumber('');
    setEmail('');
    setPeriods([]);
    setSelectedPeriod('');
    setResult(null);
    setError('');
    setLoading(false);
    setDownloading(false);
  };

  const closeChecker = () => {
    setIsOpen(false);
    resetChecker();
  };

  const fetchResult = async (session, term) => {
    const response = await api.post('/results/public-check', {
      admissionNumber: admissionNumber.trim(),
      email: email.trim(),
      ...(session && term ? { session, term } : {}),
    });

    if (response.data.periods) {
      setPeriods(response.data.periods);
    }

    if (response.data.result) {
      setResult(response.data.result);
      setSelectedPeriod(
        `${response.data.result.session}::${response.data.result.term}`
      );
    }
  };

  const handleCheck = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);
    setPeriods([]);

    try {
      await fetchResult();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to retrieve the result. Please check your details and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePeriodChange = async (event) => {
    const value = event.target.value;
    setSelectedPeriod(value);

    const [session, term] = value.split('::');

    setLoading(true);
    setError('');
    setResult(null);

    try {
      await fetchResult(session, term);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load the selected result.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!result) return;

    setDownloading(true);
    setError('');

    try {
      const response = await api.post(
        '/results/public-download',
        {
          admissionNumber: admissionNumber.trim(),
          email: email.trim(),
          session: result.session,
          term: result.term,
        },
        { responseType: 'blob' }
      );

      const blobUrl = window.URL.createObjectURL(
        new Blob([response.data], { type: 'application/pdf' })
      );

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `report-card-${result.student.admissionNumber}-${result.term}-${result.session}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setError(
        'The report card could not be downloaded. Please verify your details and try again.'
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="public-result-trigger"
        onClick={() => setIsOpen(true)}
      >
        Check result
        <span aria-hidden="true">→</span>
      </button>

      {isOpen && (
        <div
          className="public-result-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeChecker();
          }}
        >
          <section
            className="public-result-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="public-result-title"
          >
            <div className="public-result-header">
              <div>
                <span className="public-result-eyebrow">
                  Student result portal
                </span>
                <h2 id="public-result-title">Check your result</h2>
                <p>
                  Enter your registration number and registered email
                  address to view your published result.
                </p>
              </div>

              <button
                type="button"
                className="public-result-close"
                onClick={closeChecker}
                aria-label="Close result checker"
              >
                ×
              </button>
            </div>

            <div className="public-result-body">
              <form onSubmit={handleCheck} className="public-result-form">
                <label htmlFor="public-admission-number">
                  Registration / Admission number
                </label>
                <input
                  id="public-admission-number"
                  type="text"
                  value={admissionNumber}
                  onChange={(event) =>
                    setAdmissionNumber(event.target.value)
                  }
                  placeholder="Enter your registration number"
                  autoComplete="off"
                  required
                  disabled={loading || !!result}
                />

                <label htmlFor="public-result-email">
                  Registered email address
                </label>
                <input
                  id="public-result-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter your registered email"
                  autoComplete="email"
                  required
                  disabled={loading || !!result}
                />

                {error && (
                  <p className="public-result-error" role="alert">
                    {error}
                  </p>
                )}

                {!result && (
                  <button
                    type="submit"
                    className="public-result-submit"
                    disabled={loading}
                  >
                    {loading ? 'Checking result...' : 'Check result'}
                  </button>
                )}
              </form>

              {periods.length > 0 && (
                <div className="public-result-period">
                  <label htmlFor="public-result-period">
                    Select session and term
                  </label>
                  <select
                    id="public-result-period"
                    value={selectedPeriod}
                    onChange={handlePeriodChange}
                    disabled={loading}
                  >
                    {periods.map((period) => (
                      <option
                        key={`${period.session}::${period.term}`}
                        value={`${period.session}::${period.term}`}
                      >
                        {period.term} — {period.session}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {loading && result === null && periods.length > 0 && (
                <p className="public-result-loading">
                  Loading selected result...
                </p>
              )}

              {result && (
                <div className="public-result-details">
                  <div className="public-result-student">
                    <div>
                      <span>Student name</span>
                      <strong>{result.student.fullName}</strong>
                    </div>
                    <div>
                      <span>Admission number</span>
                      <strong>{result.student.admissionNumber}</strong>
                    </div>
                    <div>
                      <span>Class</span>
                      <strong>{result.student.className || '—'}</strong>
                    </div>
                    <div>
                      <span>Academic period</span>
                      <strong>{result.term} — {result.session}</strong>
                    </div>
                  </div>

                  <div className="public-result-table-wrap">
                    <table className="public-result-table">
                      <thead>
                        <tr>
                          <th>Subject</th>
                          <th>CA</th>
                          <th>Exam</th>
                          <th>Total</th>
                          <th>Grade</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.subjects.map((subject, index) => (
                          <tr key={`${subject.code}-${index}`}>
                            <td>{subject.subject}</td>
                            <td>{subject.caScore}</td>
                            <td>{subject.examScore}</td>
                            <td>{subject.totalScore}</td>
                            <td>{subject.grade || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

              
                  <button
                    type="button"
                    className="public-result-download"
                    onClick={handleDownload}
                    disabled={downloading || loading}
                  >
                    {downloading
                      ? 'Preparing PDF...'
                      : 'Download result (PDF)'}
                  </button>

                  <button
                    type="button"
                    className="public-result-back"
                    onClick={() => {
                      setResult(null);
                      setPeriods([]);
                      setSelectedPeriod('');
                      setError('');
                    }}
                  >
                    Check another result
                  </button>
                </div>
              )}

              <p className="public-result-privacy">
                Only published results can be accessed through this checker.
              </p>
            </div>
          </section>
        </div>
      )}
    </>
  );
};

export default PublicResultChecker;

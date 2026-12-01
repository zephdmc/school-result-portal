
import { useState } from 'react';
import api from '../../services/api';

const SmsSettingsPanel = () => {
  const [to, setTo] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const sendTest = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!to.trim()) {
      setError('Enter a phone number');
      return;
    }

    setSending(true);

    try {
      const res = await api.post('/users/sms-test', { to: to.trim() });
      setResult(res.data);
    } catch (err) {
      setError(err.message || 'Unable to send test SMS.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="sms-settings-layout">

      {/* HEADER */}
      <div className="sms-settings-header">
        <div className="sms-settings-heading">
          <div className="sms-settings-icon">
            <span>✉</span>
          </div>

          <div>
            <h3>SMS Notifications</h3>
            <p>Configure and test school SMS notifications</p>
          </div>
        </div>

        <span className="sms-settings-status">
          Server Configured
        </span>
      </div>

      {/* CONFIGURATION INFORMATION */}
      <div className="sms-config-notice">
        <div className="sms-notice-icon">i</div>

        <div>
          <strong>Server-side configuration</strong>
          <p>
            SMS settings are managed through your server environment
            variables. Provider credentials are not configured from
            this dashboard.
          </p>
        </div>
      </div>

      <div className="sms-config-intro">
        <h4>Available SMS Providers</h4>
        <p>
          Configure one of the supported providers in your server
          environment.
        </p>
      </div>

      {/* PROVIDERS */}
      <div className="sms-provider-grid">

        {/* TERMII */}
        <div className="sms-provider-card">
          <div className="sms-provider-header">
            <div className="sms-provider-icon termii-icon">
              T
            </div>

            <div>
              <h4>Termii</h4>
              <span>Recommended provider</span>
            </div>
          </div>

          <p className="sms-provider-description">
            Use Termii to deliver SMS notifications to your school
            users and students.
          </p>

          <div className="sms-provider-details">
            <div>
              <span>Environment variable</span>
              <code>SMS_PROVIDER=termii</code>
            </div>

            <div>
              <span>Sender ID</span>
              <code>SMS_SENDER_ID</code>
            </div>
          </div>

          <div className="sms-provider-note">
            Register your preferred Sender ID with Termii. It is
            typically limited to 11 characters.
          </div>

          <a
            href="https://termii.com"
            target="_blank"
            rel="noreferrer"
            className="sms-provider-link"
          >
            Visit Termii <span>↗</span>
          </a>
        </div>

        {/* AFRICA'S TALKING */}
        <div className="sms-provider-card">
          <div className="sms-provider-header">
            <div className="sms-provider-icon africas-icon">
              A
            </div>

            <div>
              <h4>Africa's Talking</h4>
              <span>Alternative provider</span>
            </div>
          </div>

          <p className="sms-provider-description">
            Connect your Africa's Talking account to send school
            notifications through its SMS service.
          </p>

          <div className="sms-provider-details">
            <div>
              <span>Environment variable</span>
              <code>SMS_PROVIDER=africastalking</code>
            </div>

            <div>
              <span>API credentials</span>
              <code>AT_USERNAME</code>
              <code>AT_API_KEY</code>
              <code>AT_FROM (optional)</code>
            </div>
          </div>

          <div className="sms-provider-note">
            Add the required account credentials to your server
            environment.
          </div>

          <a
            href="https://africastalking.com"
            target="_blank"
            rel="noreferrer"
            className="sms-provider-link"
          >
            Visit Africa's Talking <span>↗</span>
          </a>
        </div>

      </div>

      {/* CONSOLE MODE */}
      <div className="sms-console-notice">
        <div className="sms-console-icon">⌘</div>

        <div>
          <strong>Console Mode</strong>
          <p>
            Leave <code>SMS_PROVIDER</code> blank to use console mode.
            Messages will be printed in the server terminal instead
            of being delivered to the recipient.
          </p>
        </div>
      </div>

      {/* TEST SMS */}
      <div className="sms-test-panel">
        <div className="sms-test-heading">
          <div className="sms-test-icon">➤</div>

          <div>
            <h4>Send a Test SMS</h4>
            <p>Verify that your SMS configuration is working.</p>
          </div>
        </div>

        {error && (
          <div className="sms-feedback sms-feedback-error">
            <span className="sms-feedback-symbol">!</span>
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div
            className={`sms-feedback ${
              result.delivered
                ? 'sms-feedback-success'
                : 'sms-feedback-info'
            }`}
          >
            <span className="sms-feedback-symbol">
              {result.delivered ? '✓' : 'i'}
            </span>

            <div>
              <strong>
                {result.delivered ? 'SMS request successful' : 'Console mode response'}
              </strong>

              <p>
                {result.message}. To: {result.to}.
                {!result.delivered &&
                  ' Check the server logs to view the test message.'}
              </p>
            </div>
          </div>
        )}

        <form onSubmit={sendTest} className="sms-test-form">
          <div className="sms-test-field">
            <label htmlFor="sms-test-phone">
              Recipient Phone Number
            </label>

            <input
              id="sms-test-phone"
              type="tel"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="08012345678"
              autoComplete="tel"
              disabled={sending}
            />

            <small>
              Enter the phone number that should receive the test message.
            </small>
          </div>

          <button
            type="submit"
            className="sms-send-button"
            disabled={sending}
          >
            {sending ? (
              <>
                <span className="sms-button-spinner"></span>
                Sending SMS…
              </>
            ) : (
              <>
                <span>➤</span>
                Send Test SMS
              </>
            )}
          </button>
        </form>
      </div>

    </div>
  );
};

export default SmsSettingsPanel;

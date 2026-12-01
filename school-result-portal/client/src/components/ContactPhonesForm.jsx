// client/src/components/ContactPhonesForm.jsx
import { useEffect, useState } from 'react';
import api from '../services/api';

const ContactPhonesForm = ({ targetUserId = null }) => {
  // targetUserId === null → editing self. Otherwise admin edits another user.
  const [phones, setPhones] = useState([]);
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifySms, setNotifySms] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const url = targetUserId ? `/users/${targetUserId}/contact` : '/users/me/contact';
    // For admin fetching another user's contacts, use the target's data
    // We don't have a GET-for-other endpoint, so rely on edit self path
    if (!targetUserId) {
      api.get('/users/me/contact').then((r) => {
        setPhones(r.data.contactPhones || []);
        setNotifyEmail(r.data.notifyEmail ?? true);
        setNotifySms(r.data.notifySms ?? true);
      }).catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    } else {
      // Admin edits: start with empty — the admin will replace existing numbers
      setLoading(false);
    }
  }, [targetUserId]);

  const addPhone = () => {
    if (phones.length >= 5) return;
    setPhones([...phones, { number: '', label: 'primary', whatsapp: false }]);
  };

  const updatePhone = (idx, k, v) => {
    setPhones((prev) => prev.map((p, i) => (i === idx ? { ...p, [k]: v } : p)));
  };

  const removePhone = (idx) => {
    setPhones(phones.filter((_, i) => i !== idx));
  };

  const save = async () => {
    setSaving(true); setError(''); setSuccess('');
    try {
      const url = targetUserId ? `/users/${targetUserId}/contact` : '/users/me/contact';
      const res = await api.put(url, { contactPhones: phones, notifyEmail, notifySms });
      setSuccess(res.data.message);
      if (res.data.contactPhones) setPhones(res.data.contactPhones);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p>Loading…</p>;

  return (
    <div className="card">
      <h3>{targetUserId ? 'Contact Information' : 'My Contact Information'}</h3>
      <p className="muted" style={{ marginTop: 0 }}>
        Used for SMS and email notifications when results are published.
        Nigerian numbers (080…, 0803…, +234…) are auto-normalised.
      </p>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="phones-list">
        {phones.length === 0 && <p className="muted">No phone numbers yet.</p>}
        {phones.map((p, idx) => (
          <div key={idx} className="phone-row">
            <input
              placeholder="08012345678"
              value={p.number}
              onChange={(e) => updatePhone(idx, 'number', e.target.value)}
            />
            <select value={p.label} onChange={(e) => updatePhone(idx, 'label', e.target.value)}>
              <option value="primary">Primary</option>
              <option value="spouse">Spouse</option>
              <option value="emergency">Emergency</option>
            </select>
            <label className="checkbox-inline">
              <input
                type="checkbox"
                checked={p.whatsapp}
                onChange={(e) => updatePhone(idx, 'whatsapp', e.target.checked)}
              />
              <span>WhatsApp</span>
            </label>
            <button className="btn btn-ghost btn-sm" onClick={() => removePhone(idx)}>Remove</button>
          </div>
        ))}
      </div>

      <div style={{ marginTop: '0.75rem' }}>
        <button className="btn btn-ghost btn-sm" onClick={addPhone} disabled={phones.length >= 5}>
          + Add Phone
        </button>
      </div>

      <div className="notify-toggles">
        <label className="checkbox">
          <input type="checkbox" checked={notifyEmail} onChange={(e) => setNotifyEmail(e.target.checked)} />
          <span>Email notifications</span>
        </label>
        <label className="checkbox">
          <input type="checkbox" checked={notifySms} onChange={(e) => setNotifySms(e.target.checked)} />
          <span>SMS notifications</span>
        </label>
      </div>

      <div className="form-actions">
        <button className="btn btn-primary" onClick={save} disabled={saving}>
          {saving ? 'Saving…' : 'Save Contact Info'}
        </button>
      </div>
    </div>
  );
};

export default ContactPhonesForm;
// server/utils/sms.js
const axios = require('axios');

let mode = 'uninitialised';
const sentLog = []; // in-memory rate limiter

const init = () => {
  if (mode !== 'uninitialised') return;
  const provider = (process.env.SMS_PROVIDER || '').toLowerCase().trim();

  if (provider === 'termii' && process.env.TERMII_API_KEY) {
    mode = 'termii';
    console.log('[sms] Termii mode active');
  } else if (
    provider === 'africastalking' &&
    process.env.AT_USERNAME &&
    process.env.AT_API_KEY
  ) {
    mode = 'africastalking';
    console.log("[sms] Africa's Talking mode active");
  } else {
    mode = 'console';
    console.warn(
      '[sms] Console mode — SMS will print to terminal (no provider configured).'
    );
  }
};

const enforceRateLimit = () => {
  const now = Date.now();
  const cutoff = now - 60_000;
  while (sentLog.length && sentLog[0] < cutoff) sentLog.shift();
  const max = Number(process.env.SMS_MAX_PER_MINUTE || 60);
  if (sentLog.length >= max) {
    throw new Error(`SMS rate limit (${max}/min) reached — deferring rest`);
  }
  sentLog.push(now);
};

exports.sendSms = async ({ to, message }) => {
  init();
  const recipient = String(to || '').trim();
  if (!recipient) throw new Error('SMS recipient missing');

  if (mode === 'console') {
    console.log('\n──── SMS (console mode) ────────────────');
    console.log('To:      ', recipient);
    console.log('Message: ', message);
    console.log('────────────────────────────────────────\n');
    return { mode: 'console', delivered: false };
  }

  enforceRateLimit();

  try {
    if (mode === 'termii') {
      const res = await axios.post(
        `${process.env.TERMII_BASE_URL || 'https://api.ng.termii.com'}/api/sms/send`,
        {
          to: recipient.replace(/^\+/, ''),
          from: process.env.SMS_SENDER_ID || 'N-Alert',
          sms: message,
          type: 'plain',
          channel: 'generic',
          api_key: process.env.TERMII_API_KEY,
        },
        { timeout: 15_000 }
      );
      return { mode, delivered: true, data: res.data };
    }

    if (mode === 'africastalking') {
      const params = new URLSearchParams();
      params.append('username', process.env.AT_USERNAME);
      params.append('to', recipient);
      params.append('message', message);
      if (process.env.AT_FROM) params.append('from', process.env.AT_FROM);

      const res = await axios.post(
        'https://api.africastalking.com/version1/messaging',
        params.toString(),
        {
          headers: {
            apiKey: process.env.AT_API_KEY,
            'Content-Type': 'application/x-www-form-urlencoded',
            Accept: 'application/json',
          },
          timeout: 15_000,
        }
      );
      return { mode, delivered: true, data: res.data };
    }
  } catch (err) {
    console.error(
      `[sms] send failed → ${recipient}:`,
      err.response?.data || err.message
    );
    throw err;
  }
};

exports.getSmsMode = () => {
  init();
  return mode;
};

// Shared template helper for consistent wording
exports.buildResultPublishedSms = ({ schoolShortName, portalDomain, term, session, studentFirstName }) => {
  const who = studentFirstName ? `${studentFirstName}'s ` : 'Your ';
  return `${schoolShortName}: ${who}${term} ${session} results are ready. Login: ${portalDomain}`;
};
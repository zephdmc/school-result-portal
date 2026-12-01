// server/utils/email.js
const nodemailer = require('nodemailer');
const schoolConfig = require('../config/schoolConfig');

let transporter = null;
let mode = 'uninitialised';

const init = () => {
  if (transporter || mode !== 'uninitialised') return;

  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    mode = 'smtp';
    console.log(`[email] SMTP mode — host: ${process.env.SMTP_HOST}`);
  } else {
    mode = 'console';
    console.warn('[email] Console mode — emails will print to terminal (no SMTP configured).');
  }
};

const defaultFrom = () =>
  process.env.SMTP_FROM ||
  `${schoolConfig.schoolShortName} Portal <no-reply@school.local>`;

const htmlWrapper = (heading, bodyHtml) => `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#1a1a1a">
    <div style="text-align:center;padding-bottom:16px;border-bottom:2px solid #1e3a5f">
      <h2 style="margin:0;color:#1e3a5f">${schoolConfig.schoolName}</h2>
      <p style="margin:4px 0 0;color:#6b7280;font-size:13px">${schoolConfig.schoolAddress}</p>
    </div>
    <h3 style="color:#1e3a5f;margin-top:24px">${heading}</h3>
    ${bodyHtml}
    <hr style="margin:24px 0;border:none;border-top:1px solid #e5e7eb" />
    <p style="font-size:12px;color:#6b7280;text-align:center">
      ${schoolConfig.schoolName} · Result Management Portal<br/>
      This is an automated message — please do not reply.
    </p>
  </div>
`;

exports.sendEmail = async ({ to, subject, text, html }) => {
  init();

  if (mode === 'console') {
    console.log('\n════════ EMAIL (console mode) ════════');
    console.log('To:      ', to);
    console.log('From:    ', defaultFrom());
    console.log('Subject: ', subject);
    console.log('──────────────────────────────────────');
    console.log(text);
    console.log('══════════════════════════════════════\n');
    return { mode: 'console', delivered: false };
  }

  try {
    const info = await transporter.sendMail({
      from: defaultFrom(),
      to,
      subject,
      text,
      html: html || htmlWrapper(subject, `<p>${text.replace(/\n/g, '<br/>')}</p>`),
    });
    console.log(`[email] sent → ${to} (${info.messageId})`);
    return { mode: 'smtp', delivered: true, messageId: info.messageId };
  } catch (err) {
    console.error(`[email] send failed → ${to}:`, err.message);
    throw err;
  }
};

// Expose mode for status endpoints (optional, useful for admin UI later)
exports.getEmailMode = () => {
  init();
  return mode;
};
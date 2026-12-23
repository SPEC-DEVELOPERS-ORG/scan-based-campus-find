// emailService.js - console is the default; provider details stay behind sendEmail.
import config from '../config/env.js';

let transporter;

const testOutbox = [];
const failingAddresses = new Set();
export const getTestOutbox = () => testOutbox;
export const clearTestOutbox = () => { testOutbox.length = 0; };
export const failTestEmailsTo = (address) => failingAddresses.add(address);
export const resetTestEmailFailures = () => failingAddresses.clear();

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const template = (title, url, action) => ({
  subject: title,
  text: `${title}\n\n${action}: ${url}\n\nThis link expires in 24 hours. If you did not request this, you can ignore this email.`,
  html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(action)} using the link below. It expires in 24 hours.</p><p><a href="${escapeHtml(url)}">${escapeHtml(action)}</a></p><p>If you did not request this, you can ignore this email.</p></div>`,
});

export const verificationEmail = (url) => template('Verify your CampusFind email', url, 'Verify email');
export const setPasswordEmail = (url) => template('Set your CampusFind password', url, 'Set password');
export const accountApprovedEmail = (url) => ({
  subject: 'Your CampusFind account is approved',
  text: `Your CampusFind account is approved. You can now sign in: ${url}`,
  html: `<div style="font-family:Arial,sans-serif"><h1>Account approved</h1><p>Your CampusFind account is ready.</p><p><a href="${escapeHtml(url)}">Sign in</a></p></div>`,
});

const maskAddress = (address) => {
  const [name = '', domain = ''] = String(address || '').split('@');
  return `${name.slice(0, 1)}***@${domain}`;
};

async function send({ to, subject, text, html }) {
  if (config.isTest) {
    if (failingAddresses.has(to)) throw new Error('Simulated email failure');
    testOutbox.push(html ? { to, subject, text, html } : { to, subject, text });
    return true;
  }
  if (config.emailProvider === 'console') {
    console.log('\n--- EMAIL (console provider) ---');
    const safeText = String(text || '').replace(/(token=)[A-Za-z0-9_-]+/g, '$1[redacted]');
    console.log(`To: ${to}\nSubject: ${subject}\n\n${safeText}`);
    console.log('--------------------------------\n');
    return true;
  }
  if (config.emailProvider === 'resend') {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.resendApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: config.emailFrom, to: [to], subject, text, html }),
    });
    if (!response.ok) throw new Error(`Email provider returned ${response.status}`);
    return true;
  }

  try {
    const nodemailer = await import('nodemailer');
    transporter ||= nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      requireTLS: !config.smtp.secure,
      connectionTimeout: 10000,
      socketTimeout: 10000,
      auth: { user: config.smtp.user, pass: config.smtp.pass },
    });
    const info = await transporter.sendMail({ from: config.emailFrom, to, subject, text, html });
    if (config.smtp.host.toLowerCase().includes('ethereal')) {
      console.log(`Email preview: ${nodemailer.getTestMessageUrl(info)}`);
    }
    return true;
  } catch (error) {
    console.error(`Email delivery failed (${maskAddress(to)}): ${String(error?.code || error?.name || 'send error').slice(0, 80)}`);
    throw error;
  }
}

export async function sendEmail(message) { return send(message); }

import dotenv from 'dotenv';
dotenv.config({ quiet: true });
const { default: config } = await import('../src/config/env.js');
if (config.emailProvider !== 'smtp') {
  console.error('Set EMAIL_PROVIDER=smtp in backend/.env before running this command.');
  process.exit(1);
}
const { sendEmail } = await import('../src/services/emailService.js');
const to = process.argv[2] || 'student@example.edu';
const sent = await sendEmail({
  to,
  subject: 'CampusFind SMTP test',
  text: 'This is a test email from CampusFind.',
  html: '<p>This is a test email from CampusFind.</p>',
});
if (!sent) process.exitCode = 1;

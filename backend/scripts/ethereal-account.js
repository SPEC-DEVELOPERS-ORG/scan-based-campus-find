import nodemailer from 'nodemailer';

const account = await nodemailer.createTestAccount();
console.log('# Throwaway Ethereal credentials; never commit these values.');
console.log('EMAIL_PROVIDER=smtp');
console.log('SMTP_HOST=smtp.ethereal.email');
console.log('SMTP_PORT=587');
console.log('SMTP_SECURE=false');
console.log(`SMTP_USER=${account.user}`);
console.log(`SMTP_PASS=${account.pass}`);
console.log(`EMAIL_FROM=CampusFind <${account.user}>`);

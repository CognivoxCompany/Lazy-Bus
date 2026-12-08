const env = require('./env');

/**
 * Creates a Nodemailer SMTP transporter using Gmail App Password credentials from backend/.env.
 */
function createMailTransporter(nodemailer) {
  if (!env.smtp.user || !env.smtp.pass) {
    throw new Error('Missing SMTP_USER or SMTP_PASS in environment variables.');
  }
  return nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.secure,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });
}

async function sendEmail(nodemailer, { to, subject, text, html }) {
  const transporter = createMailTransporter(nodemailer);
  return transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
    html,
  });
}

module.exports = {
  createMailTransporter,
  sendEmail,
};

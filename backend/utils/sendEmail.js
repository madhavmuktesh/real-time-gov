const nodemailer = require('nodemailer');
const { email: emailConfig, isProd } = require('../config/env');

let transporter;
const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'Gmail',
      auth: { user: emailConfig.user, pass: emailConfig.pass },
    });
  }
  return transporter;
};

/**
 * Sends an email. When SMTP is not configured in development, the email is
 * logged to the console instead so invitation flows can still be tested.
 * Returns true when the email was actually delivered.
 */
const sendEmail = async ({ email, subject, html, text }) => {
  if (!emailConfig.user || !emailConfig.pass) {
    if (isProd) throw new Error('Email service is not configured.');
    console.log(`📧 [dev] Email to ${email} — ${subject}\n${text || html}`);
    return false;
  }

  await getTransporter().sendMail({
    from: `GovConnect <${emailConfig.user}>`,
    to: email,
    subject,
    html,
    text,
  });
  return true;
};

module.exports = sendEmail;

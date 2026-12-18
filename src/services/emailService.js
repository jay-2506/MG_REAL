const { getMailTransporter } = require('../config/mailer');
const { env } = require('../config/env');

async function sendEmail({ to, subject, html }) {
  const transporter = getMailTransporter();
  if (!transporter || !env.EMAIL_FROM_ADDRESS) {
    if (env.NODE_ENV !== 'production') {
      console.log(`[Email Skipped - SMTP not configured] To: ${to} | Subject: ${subject}`);
    }
    return { sent: false, reason: 'SMTP_NOT_CONFIGURED' };
  }

  const info = await transporter.sendMail({
    from: `"${env.EMAIL_FROM_NAME}" <${env.EMAIL_FROM_ADDRESS}>`,
    to,
    subject,
    html,
  });

  return { sent: true, messageId: info.messageId };
}

module.exports = { sendEmail };

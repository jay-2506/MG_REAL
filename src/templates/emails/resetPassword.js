const { renderEmailLayout, escapeHtml } = require('./baseLayout');

function resetPasswordTemplate({ fullName, resetUrl, expiresMinutes = 15 }) {
  const safeName = escapeHtml(fullName || 'Client');
  const safeUrl = escapeHtml(resetUrl);

  return {
    subject: 'MG REALTY — Password Reset Request',
    html: renderEmailLayout({
      preheader: `Single-use password reset link valid for ${expiresMinutes} minutes.`,
      eyebrow: 'Account Security',
      title: 'Reset Your Password',
      bodyHtml: `
        <p>Dear ${safeName},</p>
        <p>We received a request to reset the password for your MG REALTY Client Concierge account. This single-use link expires in <strong>${expiresMinutes} minutes</strong>.</p>
        <p style="margin:24px 0;">
          <a href="${safeUrl}" style="display:inline-block;background-color:#101C30;color:#F8F7F4;text-decoration:none;padding:12px 24px;font-size:12px;letter-spacing:2px;text-transform:uppercase;border:1px solid #D8BD83;">
            Set New Password
          </a>
        </p>
        <p style="font-size:12px;color:#4E5561;">If you did not request this change, you may safely ignore this email. Your existing password remains unchanged.</p>
      `,
    }),
  };
}

module.exports = resetPasswordTemplate;

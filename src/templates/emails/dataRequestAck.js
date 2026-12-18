const { renderEmailLayout, escapeHtml } = require('./baseLayout');

function dataRequestAckTemplate({ fullName, referenceCode, requestType }) {
  return {
    subject: `MG REALTY — DPDP Data Request Logged (${escapeHtml(referenceCode)})`,
    html: renderEmailLayout({
      preheader: `Your data request ${referenceCode} has been logged.`,
      eyebrow: 'Privacy & DPDP Compliance',
      title: 'Data Request Logged',
      bodyHtml: `
        <p>Dear ${escapeHtml(fullName)},</p>
        <p>We have received your <strong>${escapeHtml(requestType)}</strong> request under reference <strong>${escapeHtml(referenceCode)}</strong>.</p>
        <p>Our privacy compliance team will verify your identity and process this request promptly in line with our Privacy Policy.</p>
      `,
    }),
  };
}

module.exports = dataRequestAckTemplate;

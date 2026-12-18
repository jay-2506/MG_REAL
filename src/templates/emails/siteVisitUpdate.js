const { renderEmailLayout, escapeHtml } = require('./baseLayout');

function siteVisitUpdateTemplate({ visitorName, referenceCode, propertyTitle, dateText, slot, status }) {
  return {
    subject: `MG REALTY — Site Visit ${escapeHtml(status).toUpperCase()} (${escapeHtml(referenceCode)})`,
    html: renderEmailLayout({
      preheader: `Update regarding your site visit ${referenceCode}.`,
      eyebrow: 'Site Visit Coordination',
      title: `Site Visit ${escapeHtml(status)}`,
      bodyHtml: `
        <p>Dear ${escapeHtml(visitorName)},</p>
        <p>Here is the latest update regarding your private property viewing:</p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0;background-color:#F8F7F4;border:1px solid #E2DDD0;">
          <tr>
            <td style="padding:16px 20px;font-size:13px;">
              <p style="margin:0 0 6px 0;"><strong>Reference:</strong> ${escapeHtml(referenceCode)}</p>
              <p style="margin:0 0 6px 0;"><strong>Property:</strong> ${escapeHtml(propertyTitle)}</p>
              <p style="margin:0 0 6px 0;"><strong>Date &amp; Window:</strong> ${escapeHtml(dateText)} (${escapeHtml(slot)})</p>
              <p style="margin:0;"><strong>Status:</strong> ${escapeHtml(status)}</p>
            </td>
          </tr>
        </table>
      `,
    }),
  };
}

module.exports = siteVisitUpdateTemplate;

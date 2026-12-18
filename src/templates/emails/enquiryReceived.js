const { renderEmailLayout, escapeHtml } = require('./baseLayout');

function enquiryReceivedTemplate({ name, referenceCode, propertyTitle }) {
  const safeName = escapeHtml(name);
  const safeRef = escapeHtml(referenceCode);
  const safeTitle = propertyTitle ? escapeHtml(propertyTitle) : 'General Advisory Consultation';

  return {
    subject: `MG REALTY — Enquiry Confirmation (${safeRef})`,
    html: renderEmailLayout({
      preheader: `Your advisory enquiry ${safeRef} has been received.`,
      eyebrow: 'Advisory Confirmation',
      title: 'We Have Received Your Enquiry',
      bodyHtml: `
        <p>Dear ${safeName},</p>
        <p>Thank you for contacting MG REALTY. Our Ahmedabad advisory desk has logged your enquiry and will respond during business hours.</p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0;background-color:#F8F7F4;border:1px solid #E2DDD0;">
          <tr>
            <td style="padding:16px 20px;font-size:13px;">
              <p style="margin:0 0 6px 0;"><strong>Reference Code:</strong> ${safeRef}</p>
              <p style="margin:0;"><strong>Subject:</strong> ${safeTitle}</p>
            </td>
          </tr>
        </table>
        <p>All client briefs and contact details are held in strict confidence.</p>
      `,
    }),
  };
}

module.exports = enquiryReceivedTemplate;

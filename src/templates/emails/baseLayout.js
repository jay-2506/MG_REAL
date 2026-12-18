function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Branded MG REALTY HTML email shell using strict brand tokens:
 * navy-900 (#101C30), gold-400 (#D8BD83), ivory-50 (#F8F7F4), charcoal-800 (#252A32).
 */
function renderEmailLayout({ preheader = '', eyebrow = 'MG REALTY ADVISORY', title, bodyHtml }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F8F7F4;font-family:Helvetica,Arial,sans-serif;color:#252A32;">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</span>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F8F7F4;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E2DDD0;">
          <tr>
            <td style="background-color:#101C30;padding:28px 32px;border-bottom:2px solid #D8BD83;">
              <p style="margin:0;font-family:Georgia,serif;font-size:20px;letter-spacing:5px;color:#F8F7F4;font-weight:bold;">
                MG REALTY
              </p>
              <p style="margin:6px 0 0 0;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#D8BD83;">
                Find Your Space. Build Your Future.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 32px;">
              <p style="margin:0 0 10px 0;font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:#6E582B;font-weight:bold;">
                ${escapeHtml(eyebrow)}
              </p>
              <h1 style="margin:0 0 18px 0;font-family:Georgia,serif;font-size:26px;line-height:1.25;color:#101C30;font-weight:normal;">
                ${escapeHtml(title)}
              </h1>
              <div style="font-size:14px;line-height:1.7;color:#252A32;">
                ${bodyHtml}
              </div>
            </td>
          </tr>
          <tr>
            <td style="background-color:#101C30;padding:20px 32px;color:#F8F7F4;font-size:11px;line-height:1.6;">
              <p style="margin:0;color:#D8BD83;letter-spacing:1.5px;text-transform:uppercase;">
                MG REALTY · Gandhinagar, Gujarat, India
              </p>
              <p style="margin:6px 0 0 0;color:#E2DDD0;">
                This is a transactional communication sent in accordance with your request. Please do not share confidential links.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

module.exports = { renderEmailLayout, escapeHtml };

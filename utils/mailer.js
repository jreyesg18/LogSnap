const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST,
  port:   parseInt(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const CATEGORY_COLORS = {
  new:        '#10b981',
  improved:   '#3b82f6',
  fixed:      '#f59e0b',
  deprecated: '#ef4444',
};

const CATEGORY_LABELS = {
  new:        'New',
  improved:   'Improved',
  fixed:      'Fixed',
  deprecated: 'Deprecated',
};

/**
 * Sends a new changelog entry notification to all product subscribers.
 * Errors per-recipient are caught individually so one bad address
 * doesn't abort the entire batch.
 */
const sendNewEntryEmails = async (product, entry, subscribers) => {
  if (!subscribers || !subscribers.length) return;

  const appUrl  = process.env.APP_URL || 'http://localhost:3000';
  const color   = CATEGORY_COLORS[entry.category] || '#7c3aed';
  const label   = CATEGORY_LABELS[entry.category]  || entry.category;
  const pubDate = new Date(entry.published_at).toLocaleDateString('en-US', {
    year: 'month', month: 'long', day: 'numeric',
  });

  const buildHtml = (unsubEmail) => `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0f172a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:600px;margin:40px auto;background:#1e293b;border-radius:16px;overflow:hidden;border:1px solid #334155;">
    <!-- Header -->
    <div style="background:linear-gradient(135deg,#7c3aed,#6d28d9);padding:32px;text-align:center;">
      <div style="font-size:28px;font-weight:800;color:white;letter-spacing:-0.5px;">LogSnap</div>
      <div style="color:rgba(255,255,255,0.7);font-size:14px;margin-top:4px;">Changelog Notification</div>
    </div>
    <!-- Body -->
    <div style="padding:32px;">
      <div style="margin-bottom:20px;">
        <span style="background:${color}22;color:${color};border:1px solid ${color}44;padding:4px 12px;border-radius:20px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;">${label}</span>
        ${entry.version ? `<span style="margin-left:8px;color:#8b5cf6;font-size:13px;font-weight:500;">${entry.version}</span>` : ''}
      </div>
      <h1 style="color:#f1f5f9;font-size:22px;font-weight:700;margin:0 0 8px;">${entry.title}</h1>
      <p style="color:#64748b;font-size:13px;margin:0 0 24px;">${product.name} · ${pubDate}</p>
      <div style="background:#0f172a;border-radius:10px;padding:20px;color:#cbd5e1;font-size:14px;line-height:1.7;border:1px solid #334155;">
        ${entry.content}
      </div>
      <div style="margin-top:28px;text-align:center;">
        <a href="${appUrl}/changelog/${product.slug}"
           style="background:linear-gradient(135deg,#7c3aed,#6d28d9);color:white;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:600;font-size:15px;display:inline-block;">
          View Full Changelog
        </a>
      </div>
    </div>
    <!-- Footer -->
    <div style="padding:20px 32px;border-top:1px solid #334155;text-align:center;">
      <p style="color:#475569;font-size:12px;margin:0;">
        You're subscribed to <strong style="color:#64748b;">${product.name}</strong> updates.
        <a href="${appUrl}/changelog/${product.slug}/unsubscribe?email=${encodeURIComponent(unsubEmail)}"
           style="color:#7c3aed;text-decoration:none;">Unsubscribe</a>
      </p>
    </div>
  </div>
</body>
</html>`;

  const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER;

  await Promise.all(
    subscribers.map((sub) =>
      transporter
        .sendMail({
          from:    fromAddress,
          to:      sub.email,
          subject: `[${product.name}] ${entry.title}`,
          html:    buildHtml(sub.email),
        })
        .catch((err) =>
          console.error(`[mailer] Failed to send to ${sub.email}:`, err.message)
        )
    )
  );
};

module.exports = { transporter, sendNewEntryEmails };

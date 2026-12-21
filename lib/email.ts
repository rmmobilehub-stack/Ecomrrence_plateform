import nodemailer from 'nodemailer';
import path from 'node:path';

type SendEmailInput = {
  to: string;
  subject: string;
  text: string;
  brandName?: string;
  actionUrl?: string;
  actionLabel?: string;
};
type SendEmailResult = { sent: boolean; reason?: string };

function isValidEmail(value?: string): boolean {
  return Boolean(value && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()));
}
function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[character] || character,
  );
}

function statusEmailHtml(input: SendEmailInput) {
  // Use the inline CID logo by default so Gmail does not depend on an external image URL.
  // Gmail requires the Content-ID in the HTML to match the inline MIME part
  // exactly. Keep a domain-style CID so clients do not treat the logo as a
  // downloadable attachment.
  const logoUrl = 'cid:rm-mobile-hub-logo@rmmobilehub';
  const brandName = input.brandName?.trim() || process.env.EMAIL_BRAND_NAME?.trim() || 'RM Mobile Hub';
  const body = escapeHtml(input.text).replace(/\n/g, '<br />');
  const logo = logoUrl
    ? `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(brandName)}" width="54" height="54" style="display:block;border:0;border-radius:12px;object-fit:cover" />`
    : '';
  const isWelcome = /welcome/i.test(input.subject);
  const subtitle = isWelcome ? 'Welcome to your account' : 'Order &amp; repair status update';
  const header = `<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td width="54" valign="middle">${logo}</td><td width="14"></td><td valign="middle"><div style="font-size:22px;line-height:1.15;font-weight:800;color:#ffffff">${escapeHtml(brandName)}</div><div style="margin-top:5px;font-size:13px;line-height:1.3;color:#d9f6ff">${subtitle}</div></td></tr></table>`;
  const action =
    input.actionUrl && input.actionLabel
      ? `<div style="margin:26px 0 8px"><a href="${escapeHtml(input.actionUrl)}" style="display:inline-block;padding:14px 22px;border-radius:999px;background:linear-gradient(135deg,#0b9ec6,#063b63);color:#ffffff;text-decoration:none;font-size:15px;font-weight:800">${escapeHtml(input.actionLabel)}</a></div><div style="font-size:12px;line-height:1.5;color:#7390a1;word-break:break-all">Or open this link:<br />${escapeHtml(input.actionUrl)}</div>`
      : '';
  return `<!doctype html><html><body style="margin:0;padding:28px 12px;background:#edf7fb;font-family:Arial,Helvetica,sans-serif;color:#173b52"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#ffffff;border:1px solid #d7eaf2;border-radius:22px;overflow:hidden"><tr><td style="padding:22px 30px;background:linear-gradient(135deg,#063b63,#0b9ec6)">${header}</td></tr><tr><td style="padding:30px;font-size:15px;line-height:1.7;color:#36596e">${body}${action}</td></tr><tr><td style="padding:18px 30px;border-top:1px solid #e4f0f5;font-size:12px;line-height:1.5;color:#7390a1">This is an automatic message from ${escapeHtml(brandName)}. Please contact us if you need help.</td></tr></table></td></tr></table></body></html>`;
}

/** Sends a branded customer email through the SMTP account configured in environment variables. */
export async function sendCustomerEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const to = input.to.trim();
  if (!isValidEmail(to)) return { sent: false, reason: 'missing_or_invalid_email' };
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASSWORD?.replace(/\s+/g, '');
  const port = Number(process.env.SMTP_PORT || 587);
  const from = process.env.EMAIL_FROM?.trim();
  const embedLogo = true;
  if (!host || !user || !pass || !from || !Number.isFinite(port)) {
    return { sent: false, reason: 'email_not_configured' };
  }
  try {
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: process.env.SMTP_SECURE === 'true' || port === 465,
      auth: { user, pass },
    });
    const text =
      input.actionUrl && input.actionLabel
        ? `${input.text}\n\n${input.actionLabel}:\n${input.actionUrl}`
        : input.text;
    await transport.sendMail({
      from,
      to,
      subject: input.subject,
      text,
      html: statusEmailHtml(input),
      attachments: embedLogo ? [{
        filename: 'rm-mobile-hub-logo.png',
        path: path.join(process.cwd(), 'public/storefront/rm-mobile-hub-logo-generated.png'),
        cid: 'rm-mobile-hub-logo@rmmobilehub',
        contentDisposition: 'inline',
      }] : undefined,
    });
    return { sent: true };
  } catch (error) {
    return { sent: false, reason: error instanceof Error ? error.message : 'email_send_failed' };
  }
}

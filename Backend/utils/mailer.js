const axios = require("axios");
const nodemailer = require("nodemailer");

/**
 * Sends a branded EV-Bharat password reset email.
 * Supports either:
 *   1) RESEND_API_KEY (+ optional RESEND_FROM_EMAIL)
 *   2) SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS (+ optional SMTP_FROM)
 *      (For Gmail: SMTP_USER + 16-char Gmail App Password auto-selects smtp.gmail.com)
 * Returns { sent: true, provider } on success, or throws if unconfigured / failed.
 */
async function sendPasswordResetEmail({ to, name = "EV Driver", resetUrl }) {
  const subject = "Reset your EV Bharat password";
  const html = `
    <div style="font-family:Poppins,Arial,sans-serif;background:#f8fafc;padding:32px 16px;">
      <div style="max-width:460px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 8px 24px rgba(15,23,42,0.06);">
        <div style="height:4px;background:linear-gradient(135deg,#14b8a6 0%,#2dd4a8 25%,#0f7a8a 65%,#0f2557 100%);"></div>
        <div style="padding:28px 28px 24px;">
          <h2 style="margin:0 0 8px;color:#0b1220;font-size:20px;font-weight:700;">Reset your password</h2>
          <p style="margin:0 0 18px;color:#475569;font-size:14px;line-height:1.6;">
            Hi ${String(name).replace(/[<>&"]/g, "")}, we received a request to reset your EV Bharat account password.
            Click the button below to choose a new password. This link expires in <strong>15 minutes</strong>.
          </p>
          <a href="${resetUrl}"
             style="display:inline-block;padding:12px 24px;border-radius:12px;background:linear-gradient(135deg,#14b8a6 0%,#0f7a8a 65%,#0f2557 100%);color:#ffffff;font-weight:600;font-size:14px;text-decoration:none;">
            Reset Password
          </a>
          <p style="margin:20px 0 0;color:#94a3b8;font-size:12px;line-height:1.5;">
            If you didn't request this, you can safely ignore this email — your password won't change.
          </p>
          <p style="margin:12px 0 0;color:#cbd5e1;font-size:11px;word-break:break-all;">
            ${resetUrl}
          </p>
        </div>
      </div>
    </div>
  `;
  const text = `Reset your EV Bharat password (valid for 15 minutes): ${resetUrl}`;

  // Option 1: Resend HTTP API
  if (process.env.RESEND_API_KEY) {
    const from = process.env.RESEND_FROM_EMAIL || "EV Bharat <onboarding@resend.dev>";
    await axios.post(
      "https://api.resend.com/emails",
      { from, to: [to], subject, html, text },
      { headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` } }
    );
    return { sent: true, provider: "resend" };
  }

  // Option 2: SMTP via Nodemailer (Gmail App Password, Brevo, Outlook, etc.)
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpHost = process.env.SMTP_HOST || (smtpUser?.includes("@gmail.com") ? "smtp.gmail.com" : "");
  const smtpPort = Number(process.env.SMTP_PORT) || 587;

  if (smtpHost && smtpUser && smtpPass) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
    });
    const from = process.env.SMTP_FROM || `"EV Bharat" <${smtpUser}>`;
    await transporter.sendMail({ from, to, subject, html, text });
    return { sent: true, provider: "smtp" };
  }

  const err = new Error("Password reset email service is not configured on the server yet.");
  err.statusCode = 503;
  throw err;
}

module.exports = { sendPasswordResetEmail };

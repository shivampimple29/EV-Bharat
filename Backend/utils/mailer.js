const axios = require("axios");
const nodemailer = require("nodemailer");

/**
 * Sends a branded EV-Bharat password reset email.
 * Supports (in priority order):
 *   1) Brevo HTTP API over HTTPS :443 (BREVO_API_KEY + optional BREVO_SENDER_EMAIL / BREVO_SENDER_NAME)
 *      — Recommended for Render Free tier where outbound SMTP ports (25/465/587) are blocked.
 *   2) Resend HTTP API over HTTPS :443 (RESEND_API_KEY + optional RESEND_FROM_EMAIL)
 *   3) SMTP fallback (SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS + optional SMTP_FROM)
 *      — Works locally or on paid Render instances.
 * Returns { sent: true, provider } on success, or throws if unconfigured / failed.
 */
async function sendPasswordResetEmail({ to, name = "EV Driver", resetUrl }) {
  const safeName = String(name || "EV Driver").replace(/[<>&"]/g, "");
  const subject = "Reset your EV Bharat password";
  const html = `
    <div style="font-family:Poppins,Arial,sans-serif;background:#f8fafc;padding:32px 16px;">
      <div style="max-width:460px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 8px 24px rgba(15,23,42,0.06);">
        <div style="height:4px;background:linear-gradient(135deg,#14b8a6 0%,#2dd4a8 25%,#0f7a8a 65%,#0f2557 100%);"></div>
        <div style="padding:28px 28px 24px;">
          <h2 style="margin:0 0 8px;color:#0b1220;font-size:20px;font-weight:700;">Reset your password</h2>
          <p style="margin:0 0 18px;color:#475569;font-size:14px;line-height:1.6;">
            Hi ${safeName}, we received a request to reset your EV Bharat account password.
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

  // Option 1: Brevo HTTP API (HTTPS :443 — works on Render Free tier with verified Gmail sender)
  if (process.env.BREVO_API_KEY) {
    const senderEmail = process.env.BREVO_SENDER_EMAIL || "evbharatind@gmail.com";
    const senderName = process.env.BREVO_SENDER_NAME || "EV Bharat";
    try {
      await axios.post(
        "https://api.brevo.com/v3/smtp/email",
        {
          sender: { name: senderName, email: senderEmail },
          to: [{ email: to, name: String(name || "EV Driver") }],
          subject,
          htmlContent: html,
          textContent: text,
        },
        {
          headers: {
            "api-key": process.env.BREVO_API_KEY.trim(),
            "content-type": "application/json",
            accept: "application/json",
          },
          timeout: 12000,
        }
      );
      return { sent: true, provider: "brevo" };
    } catch (apiErr) {
      const status = apiErr.response?.status;
      const providerMsg = apiErr.response?.data?.message || apiErr.message || "Brevo delivery failed.";
      const err = new Error("Could not send password reset email. Please try again later.");
      err.statusCode = 502;
      err.diagnostic = `brevo HTTP ${status || "error"}: ${providerMsg}`;
      throw err;
    }
  }

  // Option 2: Resend HTTP API (HTTPS :443)
  if (process.env.RESEND_API_KEY) {
    const from = process.env.RESEND_FROM_EMAIL || "EV Bharat <onboarding@resend.dev>";
    try {
      await axios.post(
        "https://api.resend.com/emails",
        { from, to: [to], subject, html, text },
        {
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}` },
          timeout: 12000,
        }
      );
      return { sent: true, provider: "resend" };
    } catch (apiErr) {
      const status = apiErr.response?.status;
      const providerMsg = apiErr.response?.data?.message || apiErr.message || "Resend delivery failed.";
      const err = new Error("Could not send password reset email. Please try again later.");
      err.statusCode = 502;
      err.diagnostic = `resend HTTP ${status || "error"}: ${providerMsg}`;
      throw err;
    }
  }

  // Option 3: SMTP via Nodemailer (local dev or paid Render instances)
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
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 12000,
    });
    const from = process.env.SMTP_FROM || `"EV Bharat" <${smtpUser}>`;
    try {
      await transporter.sendMail({ from, to, subject, html, text });
      return { sent: true, provider: "smtp" };
    } catch (smtpErr) {
      const err = new Error("Could not send password reset email. Please try again later.");
      err.statusCode = 502;
      err.diagnostic = `smtp ${smtpErr.code || "error"}: ${smtpErr.message}`;
      throw err;
    }
  }

  const err = new Error("Password reset email service is not configured on the server yet.");
  err.statusCode = 503;
  throw err;
}

module.exports = { sendPasswordResetEmail };

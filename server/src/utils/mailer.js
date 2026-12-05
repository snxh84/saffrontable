import nodemailer from 'nodemailer';

const hasSmtp = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);

/**
 * Sends an email when SMTP is configured, otherwise logs the message to the
 * server console (development mailbox) so flows remain fully testable.
 */
export const sendEmail = async ({ to, subject, html, text }) => {
  const from = process.env.MAIL_FROM || 'The Saffron Table <no-reply@saffrontable.in>';

  if (!hasSmtp()) {
    console.log('\n────────── ✉ EMAIL (dev — SMTP not configured) ──────────');
    console.log(`To: ${to}\nSubject: ${subject}`);
    console.log(text || html?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 400));
    console.log('──────────────────────────────────────────────────────────\n');
    return { dev: true };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  const info = await transporter.sendMail({ from, to, subject, html, text });
  return { messageId: info.messageId };
};

export const emailLayout = (title, body) => `
<div style="font-family:Georgia,serif;background:#FBF7F0;padding:32px;color:#1B1410">
  <div style="max-width:560px;margin:auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #EADFCF">
    <div style="background:#100C09;padding:22px 28px">
      <span style="color:#E0A126;font-size:12px;letter-spacing:4px">THE SAFFRON TABLE</span>
      <h2 style="color:#FBF7F0;margin:6px 0 0;font-size:22px">${title}</h2>
    </div>
    <div style="padding:28px;line-height:1.65;font-size:15px">${body}</div>
    <div style="padding:16px 28px;background:#F5EFE5;font-size:12px;color:#6b5c4e">
      © ${new Date().getFullYear()} The Saffron Table · Fine Dining &amp; Celebrations
    </div>
  </div>
</div>`;

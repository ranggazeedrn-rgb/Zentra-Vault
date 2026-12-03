import nodemailer, { type Transporter, type SendMailOptions } from 'nodemailer';

function buildTransport(): Transporter {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  // Jika tidak ada SMTP yang diatur, gunakan transport dummy yang hanya
  // menulis ke log console. Untuk development tanpa provider email nyata.
  if (!host || !user || !pass) {
    return {
      sendMail: async (mailOptions: SendMailOptions) => {
        // eslint-disable-next-line no-console
        console.log('[MAIL DEV] Would send email:', {
          to: mailOptions.to,
          subject: mailOptions.subject,
          preview: mailOptions.text ?? mailOptions.html,
        });
        return { messageId: 'dev-preview-' + Math.random().toString(36).slice(2) };
      },
    } as unknown as Transporter;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

const transport: Transporter = buildTransport();

const appName = 'Zentra Secrets';
const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export async function sendPasswordResetEmail({
  to,
  token,
}: {
  to: string;
  token: string;
}) {
  const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(token)}`;

  const html = `
    <div style="font-family: system-ui, -apple-system, sans-serif; background:#05070b; color:#ffffff; padding:24px;">
      <div style="max-width:600px; margin:0 auto; background:#0a0d14; border:1px solid rgba(255,255,255,0.1); border-radius:12px; padding:32px;">
        <h2 style="margin:0 0 16px; font-size:20px; font-weight:600;">Reset password Anda</h2>
        <p style="margin:0 0 24px; line-height:1.6; color:#e2e8f0;">
          Kami menerima permintaan untuk mengubah password akun <b>${appName}</b> Anda.
          Tekan tombol di bawah untuk membuat password baru.
        </p>
        <a
          href="${resetUrl}"
          style="display:inline-block; background:linear-gradient(90deg,#1b56f0,#2f6bf0); color:#ffffff; text-decoration:none; padding:12px 24px; border-radius:8px; font-weight:600;"
        >
          Buat password baru
        </a>
        <p style="margin-top:24px; font-size:12px; color:#94a3b8;">
          Jika Anda tidak meminta perubahan password, abaikan email ini. Link ini berlaku selama 60 menit.
        </p>
      </div>
    </div>
  `;

  const text = `
    Reset password Anda - ${appName}
    
    Kami menerima permintaan untuk mengubah password akun ${appName} Anda.
    Buka link berikut untuk membuat password baru:
    ${resetUrl}
    
    Jika Anda tidak meminta perubahan password, abaikan email ini. Link ini berlaku selama 60 menit.
  `;

  return transport.sendMail({
    from: `"${appName}" <noreply@${new URL(baseUrl).host}>`,
    to,
    subject: 'Reset password Anda - Zentra Secrets',
    text,
    html,
  });
}

export async function sendEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}) {
  return transport.sendMail({
    from: `"${appName}" <noreply@${new URL(baseUrl).host}>`,
    to,
    subject,
    html,
    text,
  });
}

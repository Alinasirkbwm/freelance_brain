import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY!);
const FROM = "FreelanceBrain <digest@freelancebrain.app>";

export async function sendDigestEmail(
  to: string,
  subject: string,
  text: string
): Promise<void> {
  const html = `
    <div style="font-family:Inter,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#1a1a1a">
      <div style="margin-bottom:24px">
        <span style="font-weight:600;color:#2563eb;font-size:18px">FreelanceBrain</span>
      </div>
      <div style="white-space:pre-wrap;line-height:1.7;font-size:15px">${text.replace(/\n/g, "<br>")}</div>
      <div style="margin-top:32px;padding-top:16px;border-top:1px solid #e5e7eb;font-size:12px;color:#6b7280">
        You're receiving this because you're a FreelanceBrain subscriber.
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/settings" style="color:#2563eb">Manage settings</a>
      </div>
    </div>
  `;

  await resend.emails.send({ from: FROM, to, subject, text, html });
}

export async function sendWelcomeEmail(
  to: string,
  name: string
): Promise<void> {
  const text = `Hi ${name},\n\nWelcome to FreelanceBrain! You're all set up.\n\nStart by adding your first client and dumping some notes. Then ask the AI anything — it remembers everything for you.\n\nFreelanceBrain`;
  await resend.emails.send({
    from: FROM,
    to,
    subject: "Welcome to FreelanceBrain",
    text
  });
}

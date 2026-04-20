import nodemailer from "nodemailer";

export interface EmailDraft {
  to: string;
  subject: string;
  body: string;
  cc?: string;
  bcc?: string;
}

const templates: Record<string, string> = {
  professional: "Hello {recipient},\n\nI hope you are doing well.\n\nBest regards,\nYour Name",
  casual: "Hi {recipient},\n\nQuick note to check in.\n\nThanks!",
  formal: "Dear {recipient},\n\nI am writing to formally discuss the matter.\n\nSincerely,\nYour Name",
  friendly: "Hey {recipient},\n\nHope your week is going great.\n\nCheers,\nYour Name"
};

export function composeEmail(recipient: string, subject: string, tone: string): EmailDraft {
  const base = templates[tone] || templates.professional;
  return {
    to: recipient,
    subject,
    body: base.replace("{recipient}", recipient)
  };
}

export async function sendEmail(email: EmailDraft): Promise<{ messageId: string }> {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    throw new Error("SMTP credentials are missing");
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: false,
    auth: { user, pass }
  });

  const info = await transporter.sendMail({
    from: user,
    to: email.to,
    cc: email.cc,
    bcc: email.bcc,
    subject: email.subject,
    text: email.body
  });

  return { messageId: info.messageId };
}

import { google } from "googleapis";
import nodemailer from "nodemailer";
import { getAuthorizedGoogleClient, getStoredGoogleTokens, getStoredUserEmail } from "./google_auth_service";

export interface SendEmailParams {
  to: string;
  subject: string;
  body: string;
}

function buildRawMessage(from: string, to: string, subject: string, body: string): string {
  const mime = [
    `To: ${to}`,
    `From: ${from}`,
    `Subject: ${subject}`,
    "Content-Type: text/plain; charset=utf-8",
    "MIME-Version: 1.0",
    "",
    body
  ].join("\r\n");

  return Buffer.from(mime)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

async function sendWithSmtpFallback(params: SendEmailParams, userEmail: string): Promise<{ messageId: string; to: string; from: string }> {
  const tokens = await getStoredGoogleTokens();
  if (!tokens?.access_token) {
    throw new Error("Google OAuth token not found. Connect account at /auth/google");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      type: "OAuth2",
      user: userEmail,
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      refreshToken: tokens.refresh_token || undefined,
      accessToken: tokens.access_token || undefined
    },
    connectionTimeout: 20000,
    greetingTimeout: 20000,
    socketTimeout: 30000
  });

  const info = await transporter.sendMail({
    from: userEmail,
    to: params.to,
    subject: params.subject,
    text: params.body
  });

  return { messageId: info.messageId, to: params.to, from: userEmail };
}

async function sendWithSmtpPasswordFallback(params: SendEmailParams, userEmail: string): Promise<{ messageId: string; to: string; from: string }> {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (!smtpUser || !smtpPass) {
    throw new Error("SMTP_USER and SMTP_PASS are required for fallback email sending");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: smtpUser,
      pass: smtpPass
    },
    connectionTimeout: 20000,
    greetingTimeout: 20000,
    socketTimeout: 30000
  });

  const info = await transporter.sendMail({
    from: userEmail,
    to: params.to,
    subject: params.subject,
    text: params.body
  });

  return { messageId: info.messageId, to: params.to, from: userEmail };
}

export async function send_email(params: SendEmailParams): Promise<{ messageId: string; to: string; from: string }> {
  const { to, subject, body } = params;
  const userEmail = await getStoredUserEmail();

  if (!userEmail) {
    throw new Error("User email not found. Connect your Google account at /auth/google first.");
  }

  try {
    const auth = await getAuthorizedGoogleClient();
    const gmail = google.gmail({ version: "v1", auth });
    const raw = buildRawMessage(userEmail, to, subject, body);

    const response = await gmail.users.messages.send({
      userId: "me",
      requestBody: {
        raw
      }
    });

    const messageId = response.data.id;
    if (!messageId) {
      throw new Error("Email sent but Gmail did not return a message id");
    }

    return { messageId, to, from: userEmail };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (/Gmail API has not been used|disabled|PERMISSION_DENIED|403/.test(message)) {
      try {
        return await sendWithSmtpFallback(params, userEmail);
      } catch (smtpError) {
        const smtpMessage = smtpError instanceof Error ? smtpError.message : String(smtpError);
        if (/Invalid login|535|Username and Password not accepted/i.test(smtpMessage)) {
          return sendWithSmtpPasswordFallback(params, userEmail);
        }
        throw smtpError;
      }
    }

    throw error;
  }
}

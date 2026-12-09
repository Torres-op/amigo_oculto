import nodemailer, { type Transporter } from "nodemailer";
import { Resend } from "resend";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

const DEFAULT_SENDER_NAME = "Amigo Secreto";
const DEFAULT_RESEND_FROM = "Amigo Secreto <onboarding@resend.dev>";

let resendClient: Resend | null = null;
let gmailTransport: Transporter | null = null;
let gmailTransportKey = "";

function getResendClient(apiKey: string): Resend {
  resendClient ??= new Resend(apiKey);
  return resendClient;
}

function getGmailTransport(user: string, password: string): Transporter {
  const key = `${user}:${password}`;

  if (!gmailTransport || gmailTransportKey !== key) {
    gmailTransport = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass: password },
    });
    gmailTransportKey = key;
  }

  return gmailTransport;
}

export function senderName(from: string | undefined): string {
  const name = from?.match(/^\s*"?([^"<]+?)"?\s*</)?.[1]?.trim();

  return name || DEFAULT_SENDER_NAME;
}

function canLogEmails(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.EMAIL_LOG_FALLBACK === "true"
  );
}

function logEmail(message: EmailMessage): void {
  console.info(
    [
      "",
      "========== E-MAIL (nenhum serviço de envio configurado) ==========",
      `Para: ${message.to}`,
      `Assunto: ${message.subject}`,
      "",
      message.text,
      "==================================================================",
      "",
    ].join("\n"),
  );
}

async function sendWithGmail(
  message: EmailMessage,
  user: string,
  password: string,
): Promise<void> {
  await getGmailTransport(user, password).sendMail({
    from: { name: senderName(process.env.EMAIL_FROM), address: user },
    to: message.to,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
}

async function sendWithResend(
  message: EmailMessage,
  apiKey: string,
): Promise<void> {
  const { error } = await getResendClient(apiKey).emails.send({
    from: process.env.EMAIL_FROM || DEFAULT_RESEND_FROM,
    to: message.to,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });

  if (error) {
    throw new Error(`Failed to send email: ${error.message}`);
  }
}

export async function sendEmail(message: EmailMessage): Promise<void> {
  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");

  if (gmailUser && gmailPassword) {
    await sendWithGmail(message, gmailUser, gmailPassword);
    return;
  }

  const resendApiKey = process.env.RESEND_API_KEY?.trim();

  if (resendApiKey) {
    await sendWithResend(message, resendApiKey);
    return;
  }

  if (!canLogEmails()) {
    throw new Error(
      "No email provider configured: define GMAIL_USER and GMAIL_APP_PASSWORD or RESEND_API_KEY",
    );
  }

  logEmail(message);
}

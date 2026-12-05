import { Resend } from "resend";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

const DEFAULT_FROM = "Amigo Secreto <onboarding@resend.dev>";

let resendClient: Resend | null = null;

function getResendClient(apiKey: string): Resend {
  resendClient ??= new Resend(apiKey);
  return resendClient;
}

function canLogEmails(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.EMAIL_LOG_FALLBACK === "true"
  );
}

export async function sendEmail(message: EmailMessage): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    if (!canLogEmails()) {
      throw new Error("RESEND_API_KEY environment variable is not defined");
    }

    console.info(
      [
        "",
        "========== E-MAIL (RESEND_API_KEY não definida) ==========",
        `Para: ${message.to}`,
        `Assunto: ${message.subject}`,
        "",
        message.text,
        "==========================================================",
        "",
      ].join("\n"),
    );
    return;
  }

  const { error } = await getResendClient(apiKey).emails.send({
    from: process.env.EMAIL_FROM || DEFAULT_FROM,
    to: message.to,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });

  if (error) {
    throw new Error(`Failed to send email: ${error.message}`);
  }
}

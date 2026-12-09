import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { createTransport, sendMail } = vi.hoisted(() => {
  const sendMail = vi.fn();
  const createTransport = vi.fn(() => ({ sendMail }));

  return { createTransport, sendMail };
});

vi.mock("nodemailer", () => ({ default: { createTransport } }));

import { senderName, sendEmail } from "@/lib/email";

const message = {
  to: "ana@example.com",
  subject: "Seu código de acesso: 123456",
  html: "<p>123456</p>",
  text: "123456",
};

beforeEach(() => {
  vi.stubEnv("GMAIL_USER", "");
  vi.stubEnv("GMAIL_APP_PASSWORD", "");
  vi.stubEnv("RESEND_API_KEY", "");
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  sendMail.mockReset();
  createTransport.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("sendEmail without an email provider", () => {
  it("logs the email in development", async () => {
    vi.stubEnv("NODE_ENV", "development");

    await sendEmail(message);

    expect(console.info).toHaveBeenCalledWith(
      expect.stringContaining("Para: ana@example.com"),
    );
  });

  it("refuses to log access codes in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("EMAIL_LOG_FALLBACK", "");

    await expect(sendEmail(message)).rejects.toThrow("GMAIL_USER");
    expect(console.info).not.toHaveBeenCalled();
  });

  it("logs in production only when the fallback is explicitly enabled", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("EMAIL_LOG_FALLBACK", "true");

    await sendEmail(message);

    expect(console.info).toHaveBeenCalledTimes(1);
  });
});

describe("sendEmail with Gmail", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("GMAIL_USER", "familia@gmail.com");
    vi.stubEnv("GMAIL_APP_PASSWORD", "abcd efgh ijkl mnop");
    vi.stubEnv("EMAIL_FROM", "Amigo Secreto Los Torres <nao-responda@x.com>");
  });

  it("sends through the Gmail account with the configured sender name", async () => {
    sendMail.mockResolvedValue({});

    await sendEmail(message);

    expect(createTransport).toHaveBeenCalledWith({
      service: "gmail",
      auth: { user: "familia@gmail.com", pass: "abcdefghijklmnop" },
    });
    expect(sendMail).toHaveBeenCalledWith({
      from: { name: "Amigo Secreto Los Torres", address: "familia@gmail.com" },
      to: "ana@example.com",
      subject: message.subject,
      html: message.html,
      text: message.text,
    });
    expect(console.info).not.toHaveBeenCalled();
  });

  it("prefers Gmail when Resend is also configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    sendMail.mockResolvedValue({});

    await sendEmail(message);

    expect(sendMail).toHaveBeenCalledTimes(1);
  });

  it("propagates Gmail failures", async () => {
    sendMail.mockRejectedValue(new Error("Invalid login"));

    await expect(sendEmail(message)).rejects.toThrow("Invalid login");
  });
});

describe("senderName", () => {
  it("reads the display name from the sender", () => {
    expect(senderName("Amigo Secreto <nao-responda@x.com>")).toBe(
      "Amigo Secreto",
    );
    expect(senderName('"Família Torres" <a@b.com>')).toBe("Família Torres");
  });

  it("falls back to the default name", () => {
    expect(senderName(undefined)).toBe("Amigo Secreto");
    expect(senderName("nao-responda@x.com")).toBe("Amigo Secreto");
  });
});

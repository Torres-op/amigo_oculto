import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendEmail } from "@/lib/email";

const message = {
  to: "ana@example.com",
  subject: "Seu código de acesso: 123456",
  html: "<p>123456</p>",
  text: "123456",
};

describe("sendEmail without RESEND_API_KEY", () => {
  beforeEach(() => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.spyOn(console, "info").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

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

    await expect(sendEmail(message)).rejects.toThrow("RESEND_API_KEY");
    expect(console.info).not.toHaveBeenCalled();
  });

  it("logs in production only when the fallback is explicitly enabled", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("EMAIL_LOG_FALLBACK", "true");

    await sendEmail(message);

    expect(console.info).toHaveBeenCalledTimes(1);
  });
});

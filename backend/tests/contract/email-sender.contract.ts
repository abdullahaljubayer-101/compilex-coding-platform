import { describe, expect, it } from "vitest";
import type { EmailMessage, EmailSender } from "../../src/ports/email-sender.ts";

const message: EmailMessage = {
  to: "nadia@example.com",
  subject: "Your code",
  text: "Your code is 123456",
  html: "<p>Your code is <b>123456</b></p>",
};

/** What every email sender must do. `received` lists what arrived on the other side. */
export function describeEmailSender(
  name: string,
  create: () => Promise<{ sender: EmailSender; received: () => readonly EmailMessage[] }>,
) {
  describe(`${name} keeps the email contract`, () => {
    it("delivers the message unchanged", async () => {
      const { sender, received } = await create();
      await sender.send(message);
      expect(received()).toEqual([message]);
    });

    it.each([
      { ...message, subject: "Hello\r\nBcc: someone@example.com" },
      { ...message, to: "nadia@example.com\nBcc: someone@example.com" },
      { ...message, to: "nadia@example.com, someone@example.com" },
      { ...message, to: "nadia" },
    ])("refuses a header that could reach someone else: $to $subject", async (unsafe) => {
      const { sender, received } = await create();
      await expect(sender.send(unsafe)).rejects.toThrow();
      expect(received()).toEqual([]);
    });
  });
}

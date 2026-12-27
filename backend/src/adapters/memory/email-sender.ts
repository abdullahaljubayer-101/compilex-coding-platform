import { assertSafeHeaders, type EmailMessage, type EmailSender } from "../../ports/email-sender.ts";

/** Sends nothing. A test, or the preview of the demo, can read what would have been sent. */
export function createMemoryEmailSender(): EmailSender & { readonly sent: readonly EmailMessage[] } {
  const sent: EmailMessage[] = [];

  return {
    sent,
    send: (message) =>
      Promise.resolve().then(() => {
        assertSafeHeaders(message);
        sent.push({ ...message });
      }),
  };
}

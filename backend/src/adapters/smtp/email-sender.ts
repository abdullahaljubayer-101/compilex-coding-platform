import { createTransport } from "nodemailer";
import { assertSafeHeaders, type EmailSender } from "../../ports/email-sender.ts";

export interface SmtpOptions {
  host: string;
  port: number;
  /** True for encryption from the first byte on, as Gmail does on port 465. */
  secure: boolean;
  user: string;
  password: string;
}

/** Works with every mail service that speaks SMTP. */
export function createSmtpEmailSender({ host, port, secure, user, password }: SmtpOptions): EmailSender {
  const transport = createTransport({
    host,
    port,
    secure,
    auth: { user, pass: password },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    // Our emails have no attachments. This stops a text from ever loading a file or an address.
    disableFileAccess: true,
    disableUrlAccess: true,
  });

  return {
    async send(message) {
      assertSafeHeaders(message);
      try {
        await transport.sendMail({ from: { name: "CompileX", address: user }, ...message });
      } catch (error) {
        throw failure(error);
      }
    },
  };
}

/** The message of a mail server often repeats the address, and errors end up in the log. So only its codes are kept. */
function failure(error: unknown): Error {
  const { code, responseCode } = error as { code?: string; responseCode?: number };
  return new Error(`The email was not sent (${code ?? "no code"}, answer ${responseCode ?? "none"})`);
}

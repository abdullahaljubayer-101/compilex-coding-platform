import type { EmailSender } from "../ports/email-sender.ts";
import { renderEmail, type EmailContent } from "./emails/render.ts";

export interface Mailer {
  send(to: string, content: EmailContent): Promise<void>;
}

export function createMailer(sender: EmailSender, siteUrl: string): Mailer {
  return { send: (to, content) => sender.send({ to, ...renderEmail(content, siteUrl) }) };
}

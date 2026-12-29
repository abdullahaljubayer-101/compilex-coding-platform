export interface EmailSender {
  /** Throws when the message was not accepted, or when `to` or `subject` could smuggle in more headers. */
  send(message: EmailMessage): Promise<void>;
}

export interface EmailMessage {
  /** Exactly one address. */
  to: string;
  subject: string;
  text: string;
  html: string;
}

/** Every adapter calls this first. A line break would start a new header, for example a hidden copy to someone else. */
export function assertSafeHeaders({ to, subject }: EmailMessage): void {
  if (/[\r\n]/.test(to + subject)) throw new Error("An email header must not contain a line break");
  if (/[,;\s]/.test(to) || !to.includes("@")) throw new Error("An email needs exactly one address");
}

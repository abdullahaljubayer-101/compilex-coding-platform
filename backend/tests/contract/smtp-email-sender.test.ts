import type { AddressInfo } from "node:net";
import { simpleParser, type ParsedMail } from "mailparser";
import { SMTPServer } from "smtp-server";
import { expect, it, onTestFinished } from "vitest";
import { createSmtpEmailSender } from "../../src/adapters/smtp/email-sender.ts";
import type { EmailMessage } from "../../src/ports/email-sender.ts";
import { describeEmailSender } from "./email-sender.contract.ts";

const account = { user: "team@example.com", password: "app password" };

/** A small mail server in this process, so the test sends real SMTP and needs no mail account. */
async function startMailServer() {
  const mails: ParsedMail[] = [];
  const server = new SMTPServer({
    disabledCommands: ["STARTTLS"],
    onAuth({ username, password }, _session, done) {
      if (username === account.user && password === account.password) done(null, { user: username });
      else done(new Error("Wrong account"));
    },
    onData(stream, _session, done) {
      simpleParser(stream).then(
        (mail) => {
          mails.push(mail);
          done();
        },
        (error: Error) => done(error),
      );
    },
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  onTestFinished(() => void server.close());
  const { port } = server.server.address() as AddressInfo;
  return { mails, server: { host: "127.0.0.1", port, secure: false } };
}

describeEmailSender("the SMTP sender", async () => {
  const { mails, server } = await startMailServer();
  const toMessage = (mail: ParsedMail): EmailMessage => ({
    to: Array.isArray(mail.to) ? "" : (mail.to?.text ?? ""),
    subject: mail.subject ?? "",
    text: mail.text?.trimEnd() ?? "",
    html: mail.html ? mail.html.trimEnd() : "",
  });
  return { sender: createSmtpEmailSender({ ...server, ...account }), received: () => mails.map(toMessage) };
});

it("sends from our own address with our name, and fails when the account is refused", async () => {
  const { mails, server } = await startMailServer();
  const message = { to: "nadia@example.com", subject: "Hello", text: "Hello", html: "<p>Hello</p>" };

  await createSmtpEmailSender({ ...server, ...account }).send(message);
  expect(mails[0]?.from?.value).toEqual([{ name: "CompileX", address: "team@example.com" }]);

  await expect(createSmtpEmailSender({ ...server, ...account, password: "wrong" }).send(message)).rejects.toThrow(
    "The email was not sent (EAUTH, answer 535)",
  );
  expect(mails).toHaveLength(1);
});

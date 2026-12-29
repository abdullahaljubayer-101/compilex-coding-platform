import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { onTestFinished } from "vitest";
import { createEmailFolder } from "../../src/adapters/local/email-folder.ts";
import type { EmailMessage } from "../../src/ports/email-sender.ts";
import { describeEmailSender } from "./email-sender.contract.ts";

describeEmailSender("the email folder", () => {
  const parent = mkdtempSync(join(tmpdir(), "compilex-emails-"));
  onTestFinished(() => rmSync(parent, { recursive: true }));
  const folder = join(parent, "emails");

  const readEmails = () =>
    readdirSync(folder)
      .filter((file) => file.endsWith(".json"))
      .map((file) => JSON.parse(readFileSync(join(folder, file), "utf8")) as EmailMessage);
  return Promise.resolve({
    sender: createEmailFolder(folder),
    received: () => (existsSync(folder) ? readEmails() : []),
  });
});

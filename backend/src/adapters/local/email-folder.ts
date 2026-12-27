import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { assertSafeHeaders, type EmailSender } from "../../ports/email-sender.ts";

/**
 * Saves emails as files instead of sending them, so the site can be tried on a computer without a mail account.
 * The codes inside are secrets, so it must never be used on the live site.
 */
export function createEmailFolder(folder: string): EmailSender {
  let count = 0;

  return {
    async send(message) {
      assertSafeHeaders(message);
      await mkdir(folder, { recursive: true });
      const name = `${Date.now()}-${String(++count).padStart(4, "0")}`;
      await writeFile(join(folder, `${name}.html`), message.html);
      // Last, so a reader who waits for this file finds the other one too.
      await writeFile(join(folder, `${name}.json`), JSON.stringify(message, null, 2));
    },
  };
}

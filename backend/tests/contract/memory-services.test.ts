import { createMemoryAuthProvider } from "../../src/adapters/memory/auth-provider.ts";
import { createMemoryEmailSender } from "../../src/adapters/memory/email-sender.ts";
import { createMemoryFileStorage } from "../../src/adapters/memory/file-storage.ts";
import { describeAuthProvider } from "./auth-provider.contract.ts";
import { describeEmailSender } from "./email-sender.contract.ts";
import { describeFileStorage } from "./file-storage.contract.ts";

describeAuthProvider("the in-memory login service", (logins) => Promise.resolve(createMemoryAuthProvider(logins)));
describeFileStorage("the in-memory file storage", () => Promise.resolve(createMemoryFileStorage()));
describeEmailSender("the in-memory email sender", () => {
  const sender = createMemoryEmailSender();
  return Promise.resolve({ sender, received: () => sender.sent });
});

import { createHmac } from "node:crypto";
import { createServer, request } from "node:http";
import type { AddressInfo } from "node:net";
import { createClient } from "@supabase/supabase-js";

/** Address of the login server from `tests/auth-server`. Without it, its tests are skipped. */
export const authServerUrl = process.env["TEST_AUTH_URL"];

/** Address of the file server from the same place. */
export const storageServerUrl = process.env["TEST_STORAGE_URL"];

/** The secret stands in `tests/auth-server/compose.yaml` and opens nothing but these servers. */
export const testServerKey = signToken("only-for-tests-on-this-computer-0123456789");

function signToken(secret: string): string {
  const encode = (part: object) => Buffer.from(JSON.stringify(part)).toString("base64url");
  const claims = { role: "service_role", aud: "authenticated", exp: Math.floor(Date.now() / 1000) + 3600 };
  const content = `${encode({ alg: "HS256", typ: "JWT" })}.${encode(claims)}`;
  return `${content}.${createHmac("sha256", secret).update(content).digest("base64url")}`;
}

/** In a Supabase project, all servers answer at one address, each below a path of its own. This small gateway does the same. */
export async function startGateway(targets: { auth?: string | undefined; storage?: string | undefined }) {
  const server = createServer((incoming, answer) => {
    const [, name, rest] = incoming.url!.match(/^\/(auth|storage)\/v1(.*)$/)!;
    const forwarded = request(targets[name as "auth" | "storage"]! + rest, { method: incoming.method, headers: incoming.headers }, (reply) => {
      answer.writeHead(reply.statusCode!, reply.headers);
      reply.pipe(answer);
    });
    incoming.pipe(forwarded);
  }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  return { url: `http://localhost:${(server.address() as AddressInfo).port}`, close: () => server.close() };
}

/** The way the person who deploys makes it: private, small files, only PDF files. */
export async function createTestBucket(url: string, allowedMimeTypes = ["application/pdf"]): Promise<string> {
  const bucket = `test-${crypto.randomUUID()}`;
  const { error } = await createClient(url, testServerKey).storage.createBucket(bucket, {
    public: false,
    fileSizeLimit: 2 * 1024 * 1024,
    allowedMimeTypes,
  });
  if (error) throw error;
  return bucket;
}

import { createHmac } from "node:crypto";
import { createServer, request } from "node:http";
import type { AddressInfo } from "node:net";

/** Address of the login server from `tests/auth-server`. Without it, its tests are skipped. */
export const authServerUrl = process.env["TEST_AUTH_URL"];

/** The secret stands in `tests/auth-server/compose.yaml` and opens nothing but that server. */
export const authServerKey = signToken("only-for-tests-on-this-computer-0123456789");

function signToken(secret: string): string {
  const encode = (part: object) => Buffer.from(JSON.stringify(part)).toString("base64url");
  const claims = { role: "service_role", aud: "authenticated", exp: Math.floor(Date.now() / 1000) + 3600 };
  const content = `${encode({ alg: "HS256", typ: "JWT" })}.${encode(claims)}`;
  return `${content}.${createHmac("sha256", secret).update(content).digest("base64url")}`;
}

/** In a Supabase project the login server answers below /auth/v1. This small gateway does the same. */
export async function startGateway(target: string) {
  const server = createServer((incoming, answer) => {
    const path = incoming.url!.replace(/^\/auth\/v1/, "");
    const forwarded = request(target + path, { method: incoming.method, headers: incoming.headers }, (reply) => {
      answer.writeHead(reply.statusCode!, reply.headers);
      reply.pipe(answer);
    });
    incoming.pipe(forwarded);
  }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  return { url: `http://localhost:${(server.address() as AddressInfo).port}`, close: () => server.close() };
}

import { isIPv6 } from "node:net";
import type { Request } from "express";

/**
 * Who sends the request, for limits. Vercel writes the header itself and overwrites what a client sends.
 * On any other live server the header could be invented, so there the connection counts.
 */
export function clientAddress(request: Request, trustsHeader: boolean): string {
  const header = trustsHeader ? request.headers["x-real-ip"] : undefined;
  const address = (typeof header === "string" ? header : request.socket.remoteAddress) ?? "unknown";
  return isIPv6(address) ? networkOf(address) : address;
}

/** Vercel writes this header itself too. Without it, the country is unknown. */
export function countryOf(request: Request, trustsHeader: boolean): string | null {
  const header = trustsHeader ? request.headers["x-vercel-ip-country"] : undefined;
  return typeof header === "string" && /^[A-Z]{2}$/.test(header) ? header : null;
}

/** One home or phone gets a whole /64 network of IPv6 addresses, so its first half stands for one visitor. */
function networkOf(address: string): string {
  if (address.startsWith("::ffff:") && address.includes(".")) return address.slice("::ffff:".length);
  const [start = "", end] = address.split("::");
  const first = start.split(":").filter(Boolean);
  const last = end?.split(":").filter(Boolean) ?? [];
  const zeros = Array<string>(Math.max(0, 8 - first.length - last.length)).fill("0");
  const groups = end === undefined ? first : [...first, ...zeros, ...last];
  return `${groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

const browsers: [RegExp, string][] = [
  [/Edg/, "Edge"],
  [/OPR/, "Opera"],
  [/SamsungBrowser/, "Samsung Internet"],
  [/Firefox|FxiOS/, "Firefox"],
  [/Chrome|CriOS/, "Chrome"],
  [/Safari/, "Safari"],
];
const systems: [RegExp, string][] = [
  [/Windows/, "Windows"],
  [/Android/, "Android"],
  [/iPhone|iPad/, "iPhone or iPad"],
  [/Mac OS X/, "Mac"],
  [/CrOS/, "ChromeOS"],
  [/Linux/, "Linux"],
];

/** Something a person recognizes in the list of devices, like "Chrome on Android". */
export function deviceLabel(request: Request): string {
  const agent = request.headers["user-agent"] ?? "";
  const nameOf = (list: [RegExp, string][]) => list.find(([pattern]) => pattern.test(agent))?.[1];
  const [browser, system] = [nameOf(browsers), nameOf(systems)];
  if (!browser && !system) return "Unknown device";
  return system ? `${browser ?? "A browser"} on ${system}` : browser!;
}

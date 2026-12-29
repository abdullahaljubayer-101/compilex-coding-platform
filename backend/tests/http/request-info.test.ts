import type { Request } from "express";
import { describe, expect, it } from "vitest";
import { clientAddress, countryOf, deviceLabel } from "../../src/http/request-info.ts";

const requestWith = (headers: Record<string, string>, remoteAddress = "10.0.0.1") =>
  ({ headers, socket: { remoteAddress } }) as unknown as Request;

describe("the address of a visitor", () => {
  it("comes from the header on Vercel only, because anywhere else it can be invented", () => {
    const request = requestWith({ "x-real-ip": "203.0.113.7" });
    expect(clientAddress(request, true)).toBe("203.0.113.7");
    expect(clientAddress(request, false)).toBe("10.0.0.1");
  });

  it.each([
    ["2001:db8:1:2:aaaa::1", "2001:db8:1:2::/64"],
    ["2001:db8:1:2:bbbb:1:2:3", "2001:db8:1:2::/64"],
    ["2001:db8::1", "2001:db8:0:0::/64"],
    ["2001:0db8:0001:0002::1", "2001:db8:1:2::/64"],
    ["::1", "0:0:0:0::/64"],
    ["::ffff:203.0.113.7", "203.0.113.7"],
  ])("counts a whole home network as one: %s", (address, expected) => {
    expect(clientAddress(requestWith({ "x-real-ip": address }), true)).toBe(expected);
  });
});

describe("the country of a visitor", () => {
  it("is only known when Vercel says it", () => {
    expect(countryOf(requestWith({ "x-vercel-ip-country": "BD" }), true)).toBe("BD");
    expect(countryOf(requestWith({ "x-vercel-ip-country": "BD" }), false)).toBeNull();
    expect(countryOf(requestWith({ "x-vercel-ip-country": "bd, US" }), true)).toBeNull();
    expect(countryOf(requestWith({}), true)).toBeNull();
  });
});

describe("the name of a device", () => {
  it.each([
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Safari/537.36 Edg/143.0", "Edge on Windows"],
    ["Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Mobile Safari/537.36", "Chrome on Android"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile Safari/604.1", "Safari on iPhone or iPad"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:145.0) Gecko/20100101 Firefox/145.0", "Firefox on Mac"],
    ["curl/8.9", "Unknown device"],
    ["<script>alert(1)</script>", "Unknown device"],
  ])("is made from known words only", (agent, expected) => {
    expect(deviceLabel(requestWith({ "user-agent": agent }))).toBe(expected);
  });
});

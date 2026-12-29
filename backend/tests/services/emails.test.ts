import { describe, expect, it } from "vitest";
import { emails } from "../../src/services/emails/contents.ts";
import { renderEmail } from "../../src/services/emails/render.ts";

const siteUrl = "https://compilex.example.com";

describe("emails", () => {
  it("show the code in the subject, the text and the page", () => {
    const { subject, text, html } = renderEmail(emails.signUp("012345"), siteUrl);
    for (const part of [subject, text, html]) expect(part).toContain("012345");
    expect(text).toContain("Welcome to CompileX");
  });

  it("show every text as text and never as HTML", () => {
    const { html } = renderEmail({ subject: "A test", title: '<img src=x onerror="alert(1)">', lines: ["One line."], note: "A note." }, siteUrl);
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
  });

  it("load nothing from outside, because that would tell someone when an email is read", () => {
    for (const content of [emails.signIn("012345"), emails.passwordChanged(), emails.twoStepOff()]) {
      const { html } = renderEmail(content, siteUrl);
      expect(html).not.toMatch(/<img|<link|<script|url\(|@import/i);
      expect([...html.matchAll(/https?:\/\/[^"<\s]+/g)].map(([address]) => address)).toEqual([siteUrl]);
    }
  });
});

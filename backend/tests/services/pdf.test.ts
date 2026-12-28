import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { cleanName, isPdf } from "../../src/services/jobs/pdf.ts";
import { sampleCv } from "../../src/services/jobs/sample-cv.ts";
import { aPdf } from "../helpers/jobs.ts";

describe("the look into an uploaded file", () => {
  it("accepts PDFs, also with a table of the newer kind", () => {
    expect(isPdf(sampleCv)).toBe(true);
    expect(isPdf(aPdf())).toBe(true);
    const start = "%PDF-1.5\n1 0 obj\n<< /Type /Catalog >>\nendobj\n";
    expect(isPdf(Buffer.from(`${start}12 0 obj\n<< /Type /XRef >>\nendobj\r\nstartxref\r\n${start.length}\r\n%%EOF`))).toBe(true);
  });

  it("refuses everything that only has the name", () => {
    const pdf = aPdf().toString("latin1");
    const files: Record<string, string | Buffer> = {
      nothing: "",
      "a web page": "<!doctype html><script>alert(1)</script>",
      "a web page with the mark of a PDF": "%PDF-1.7\n<script>alert(1)</script>",
      "a web page with both marks": "%PDF-1.7\n<script>alert(1)</script>\n%%EOF",
      "a table that is not there": "%PDF-1.7\n<script>alert(1)</script>\nstartxref\n9\n%%EOF",
      "a place outside of the file": "%PDF-1.7\nstartxref\n99999\n%%EOF",
      "a program": Buffer.from("MZ\x90\0\x03\0\0\0", "latin1"),
      "a picture": Buffer.from("\x89PNG\r\n\x1a\n", "latin1"),
      "a packed PDF": gzipSync(pdf),
      "something before the PDF": `x${pdf}`,
      "half a PDF": pdf.slice(0, pdf.length / 2),
      "a PDF with something behind it": pdf + "x".repeat(2_000),
    };
    for (const [name, content] of Object.entries(files)) expect([name, isPdf(Buffer.from(content))]).toEqual([name, false]);
  });
});

describe("the name of an uploaded file", () => {
  it.each([
    ["Nadia Rahman CV.pdf", "Nadia Rahman CV.pdf"],
    ["জীবনবৃত্তান্ত.PDF", "জীবনবৃত্তান্ত.pdf"],
    ["C:\\Users\\nadia\\cv.pdf", "cv.pdf"],
    ["../../etc/passwd", "passwd.pdf"],
    ["cv.exe", "cv.exe.pdf"],
    ["fdp.\u202Eexe", "fdp.exe.pdf"],
    ['a"b\r\nSet-Cookie: x.pdf', "abSet-Cookie x.pdf"],
    ["...pdf", "cv.pdf"],
    ["", "cv.pdf"],
    [`${"long ".repeat(50)}.pdf`, `${"long ".repeat(19)}l.pdf`],
  ])("makes %j to %j", (given, expected) => {
    expect(cleanName(given)).toBe(expected);
  });
});

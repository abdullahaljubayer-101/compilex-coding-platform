import { describe, expect, it } from "vitest";
import { toCsv } from "../../src/services/jobs/csv.ts";

/** One cell between two others, as it stands in the file. */
const cell = (text: string) => toCsv([["a", text, "b"]]).slice('\uFEFF"a",'.length, -',"b"\r\n'.length);

describe("the CSV file", () => {
  it("marks its letters, so Excel shows them right, and ends every line like Excel does", () => {
    expect(toCsv([["ক", "ü"], ["1", ""]])).toBe('\uFEFF"ক","ü"\r\n"1",""\r\n');
  });

  it("keeps commas, quotes and signs inside a cell", () => {
    expect(cell('a "good", quick job')).toBe('"a ""good"", quick job"');
    for (const text of ["C++", "BDT 45,000 to 60,000", "Dhaka - Sylhet", "a = b", "me@example.com"]) expect(cell(text)).toBe(`"${text}"`);
  });

  it.each(["=1+1", "+1", "-1", "@SUM(A1)", "\t=1+1", "\r=1+1", "\n=1+1", "  =1+1", "＝1+1", "＋1", "－1", "＠SUM(A1)", '=HYPERLINK("https://evil.example","Click")'])(
    "never lets %j become a formula",
    (text) => {
      expect(cell(text)).toMatch(/^"\s*'[=+\-@＝＋－＠]/);
    },
  );

  it("does the same where a program could start a new cell or a new line", () => {
    expect(cell("nice; =1+1")).toBe(`"nice; '=1+1"`);
    expect(cell("nice\t=1+1")).toBe(`"nice\t'=1+1"`);
    // Always on one line, so no reader can take the rest for a new row.
    expect(cell("nice\r\n=1+1")).toBe('"nice =1+1"');
    expect(cell('";=1+1')).toBe(`""";'=1+1"`);
  });
});

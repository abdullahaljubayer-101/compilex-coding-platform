/** What a spreadsheet program could take for the start of a formula, also in the wide signs of East Asian keyboards. */
const formula = /(^|[;\t])([^\S\t]*)([=+\-@\uFF1D\uFF0B\uFF0D\uFF20])/g;

/**
 * A table as CSV that is safe to open in a spreadsheet program. People write the texts themselves, and a cell that
 * starts like a formula could be run on the computer of the reader. A quote in front makes it plain text.
 * The same goes behind a semicolon, because some programs start a new cell there.
 */
export function toCsv(rows: string[][]): string {
  const lines = rows.map((row) => row.map(toCell).join(","));
  // Without this sign at the start, Excel shows letters like "ü" and "ক" wrong.
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

function toCell(text: string): string {
  const safe = text.replaceAll(/[\r\n]+/g, " ").replaceAll(formula, "$1$2'$3");
  return `"${safe.replaceAll('"', '""')}"`;
}

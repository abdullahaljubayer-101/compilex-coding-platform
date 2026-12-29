/**
 * Looks into the file, because a name and a type can say anything. A PDF starts with its version and ends with the
 * place of its table of contents, and that table must really be there. So a web page or a program with another name
 * is refused. It does not prove that the file is harmless, which is why it is only ever saved and never shown here.
 */
export function isPdf(content: Uint8Array): boolean {
  const bytes = Buffer.from(content.buffer, content.byteOffset, content.byteLength);
  if (!/^%PDF-[12]\.\d/.test(bytes.toString("latin1", 0, 8))) return false;
  const end = bytes.toString("latin1", Math.max(0, bytes.length - 1024));
  const place = [...end.matchAll(/startxref\s+(\d{1,10})\s+%%EOF/g)].at(-1)?.[1];
  if (place === undefined) return false;
  const table = bytes.toString("latin1", Number(place), Number(place) + 32);
  return /^\s*(?:xref\s|\d+ \d+ obj)/.test(table);
}

const longestName = 100;

/** The name for the download. Without folders and without characters that a file name cannot have or that nobody sees. */
export function cleanName(name: string): string {
  const base = (name.split(/[/\\]/).at(-1) ?? "").replaceAll(/[\p{C}\p{Zl}\p{Zp}"<>:|?*]/gu, "").replace(/\.pdf$/i, "").trim();
  const short = [...base].slice(0, longestName - ".pdf".length).join("").replace(/^\.+/, "").trim();
  return `${short || "cv"}.pdf`;
}

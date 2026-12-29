/**
 * Takes out what could tell who somebody is, before a text goes to an AI company. It finds email addresses, phone
 * numbers and the own name of the person who asks. It cannot know the names of others, so the notice asks people not
 * to write any. Phone numbers need a "+", the form of a mobile number in Bangladesh or lines in between, because code
 * is full of numbers.
 */
export function redact(text: string, ownName: string): string {
  let safe = text
    .replaceAll(/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/gu, "[email address]")
    .replaceAll(/(?<![\w+])\+\d(?:[ ().-]{0,2}\d){7,14}(?!\d)/g, "[phone number]")
    .replaceAll(/(?<!\d)(?:88)?01[3-9]\d{2}[ -]?\d{6}(?!\d)/g, "[phone number]")
    .replaceAll(/(?<![\d-])(?:\(\d{3}\) ?|\d{3}[-.])\d{3}[-.]\d{4}(?![\d-])/g, "[phone number]");
  // A single word, like "Max", would also be a word of the code.
  const words = ownName.trim().split(/\s+/);
  if (words.length > 1) {
    const name = words.map((word) => word.replaceAll(/[^\p{L}\p{N}]/gu, "\\$&")).join("\\s+");
    safe = safe.replaceAll(new RegExp(`(?<![\\p{L}\\p{N}])${name}(?![\\p{L}\\p{N}])`, "giu"), "[name]");
  }
  return safe;
}

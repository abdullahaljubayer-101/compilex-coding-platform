/**
 * The ready CV that everyone can apply with. It is made here from its text, so there is no file that could get lost,
 * and it needs no place in the file storage.
 */
type Line = [style: keyof typeof styles, text: string];

const styles = {
  name: { font: "F2", size: 24, before: 0 },
  role: { font: "F1", size: 13, before: 24 },
  mark: { font: "F1", size: 10, before: 20 },
  heading: { font: "F2", size: 14, before: 34 },
  strong: { font: "F2", size: 11, before: 20 },
  text: { font: "F1", size: 11, before: 16 },
} as const;

const lines: Line[] = [
  ["name", "Robin Sample"],
  ["role", "Junior web developer, Dhaka"],
  ["mark", "This CV is made up. CompileX offers it to everyone who wants to try out an application."],
  ["heading", "About me"],
  ["text", "I like small programs that solve a real problem. I ask when something is unclear, I write tests,"],
  ["text", "and I explain my code in words that others understand."],
  ["heading", "Experience"],
  ["strong", "Intern, web development, 6 months"],
  ["text", "- built a page where shops change their opening hours"],
  ["text", "- found out why the search was slow, and added the missing index"],
  ["text", "- wrote the first tests of the project"],
  ["heading", "Projects"],
  ["strong", "Rain or bike"],
  ["text", "- tells people in the morning whether they can go by bike, with TypeScript and React"],
  ["strong", "Library shelf"],
  ["text", "- a small API with a database that knows who has borrowed which book"],
  ["heading", "Skills"],
  ["text", "JavaScript, TypeScript, React, Node.js, SQL, Git, HTML, CSS"],
  ["heading", "Education"],
  ["text", "Bachelor in computer science, last year"],
  ["heading", "Languages"],
  ["text", "Bangla, English"],
];

export const sampleCvName = "sample-cv.pdf";
export const sampleCv: Uint8Array = writePdf(lines);

function writePdf(lines: Line[]): Uint8Array {
  let commands = "BT 60 780 Td";
  for (const [style, text] of lines) {
    const { font, size, before } = styles[style];
    commands += `\n0 -${before} Td /${font} ${size} Tf (${text.replaceAll(/[\\()]/g, String.raw`\$&`)}) Tj`;
  }
  commands += "\nET";
  const font = (name: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R /Lang (en) >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>",
    `<< /Length ${commands.length} >>\nstream\n${commands}\nendstream`,
    font("Helvetica"),
    font("Helvetica-Bold"),
    "<< /Title (Sample CV) /Author (CompileX) >>",
  ];

  let file = "%PDF-1.4\n";
  const places = objects.map((object, index) => {
    const place = file.length;
    file += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return place;
  });
  const count = objects.length + 1;
  const table = places.map((place) => `${String(place).padStart(10, "0")} 00000 n \n`).join("");
  const end = `trailer\n<< /Size ${count} /Root 1 0 R /Info ${objects.length} 0 R >>\nstartxref\n${file.length}\n%%EOF\n`;
  return Buffer.from(`${file}xref\n0 ${count}\n0000000000 65535 f \n${table}${end}`, "latin1");
}

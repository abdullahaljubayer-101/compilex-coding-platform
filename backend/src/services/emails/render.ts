import type { EmailMessage } from "../../ports/email-sender.ts";

/** What an email says. The email itself and the preview in the demo are both made from it. */
export interface EmailContent {
  subject: string;
  title: string;
  /** Short paragraphs of plain text. */
  lines: string[];
  code?: string;
  /** Why this person gets the email and what to do if it was not them. */
  note: string;
}

const colors = { page: "#14141f", card: "#1e1e30", text: "#e8e8f0", quiet: "#a3a3b8", accent: "#ff5e78", line: "#34344a" };

/** Mail programs know only old HTML: tables, and styles written on each element. */
export function renderEmail(content: EmailContent, siteUrl: string): Omit<EmailMessage, "to"> {
  const { subject, title, lines, code, note } = content;
  const text = [title, ...lines, ...(code ? [code] : []), note, `CompileX - ${siteUrl}`].join("\n\n");

  const paragraph = (line: string) =>
    `<p style="margin:0 0 16px;font-size:16px;line-height:24px;color:${colors.text}">${escapeHtml(line)}</p>`;
  const codeBox = (digits: string) =>
    `<p style="margin:8px 0 24px;padding:16px;border:1px solid ${colors.line};border-radius:8px;text-align:center;` +
    `font-family:Menlo,Consolas,monospace;font-size:32px;line-height:40px;letter-spacing:8px;color:#ffffff">${escapeHtml(digits)}</p>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:${colors.page}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${colors.page}">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;font-family:Helvetica,Arial,sans-serif">
<tr><td style="padding:0 0 20px;font-size:22px;font-weight:bold;color:#ffffff">Compile<span style="color:${colors.accent}">X</span></td></tr>
<tr><td style="padding:28px 24px;background-color:${colors.card};border:1px solid ${colors.line};border-radius:12px">
<h1 style="margin:0 0 16px;font-size:20px;line-height:28px;color:#ffffff">${escapeHtml(title)}</h1>
${lines.map(paragraph).join("\n")}
${code ? codeBox(code) : ""}
<p style="margin:0;font-size:13px;line-height:20px;color:${colors.quiet}">${escapeHtml(note)}</p>
</td></tr>
<tr><td style="padding:20px 0 0;font-size:13px;line-height:20px;color:${colors.quiet}"><a href="${escapeHtml(siteUrl)}" style="color:${colors.quiet}">${escapeHtml(new URL(siteUrl).host)}</a></td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;
  return { subject, text, html };
}

export function escapeHtml(text: string): string {
  const names: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return text.replaceAll(/[&<>"']/g, (character) => names[character]!);
}

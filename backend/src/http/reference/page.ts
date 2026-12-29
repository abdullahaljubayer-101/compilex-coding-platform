import { escapeHtml } from "../../services/emails/render.ts";
import type { ApiReference, Operation } from "./openapi.ts";

type Entry = { method: string; path: string } & Operation;

/** One plain page without any script, because our security headers allow none that is not a file of the site. */
export function renderReference({ info, paths }: ApiReference): string {
  const entries = Object.entries(paths).flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, operation]): Entry => ({ method: method.toUpperCase(), path, ...operation })),
  );
  const chapters = [...Map.groupBy(entries, ({ tags }) => tags[0])];
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(info.title)}</title>
<link rel="stylesheet" href="/api/docs/style.css">
</head>
<body>
<header>
<h1>${escapeHtml(info.title)}</h1>
<p>${escapeHtml(info.description)}</p>
<p>All ${entries.length} addresses start with <code>/api</code>. <a href="/api/openapi.json">The same as an OpenAPI file</a> or <a href="/">back to the site</a>.</p>
<nav aria-label="Chapters"><ul>${chapters.map(([name]) => `<li><a href="#${idOf(name)}">${escapeHtml(name)}</a></li>`).join("")}</ul></nav>
</header>
<main>
${chapters.map(([name, inside]) => `<section id="${idOf(name)}">\n<h2>${escapeHtml(name)}</h2>\n${inside.map(renderEntry).join("\n")}\n</section>`).join("\n")}
</main>
</body>
</html>
`;
}

const idOf = (name: string) => name.toLowerCase().replaceAll(/\W+/g, "-");

function renderEntry({ method, path, summary, description, parameters, requestBody, responses }: Entry): string {
  const parts = [["What to send", requestBody], ["In the address", parameters], ["What comes back", responses["200"]]] as const;
  const details = parts.flatMap(([name, value]) =>
    value ? [`<details><summary>${name}</summary><pre tabindex="0">${escapeHtml(JSON.stringify(value, null, 2))}</pre></details>`] : [],
  );
  return `<article>
<h3><span class="${method.toLowerCase()}">${method}</span> <code>${escapeHtml(path)}</code></h3>
<p>${escapeHtml(summary)}. ${escapeHtml(description)}</p>
${details.join("\n")}
</article>`;
}

export const referenceStyle = `:root { color-scheme: dark; }
* { box-sizing: border-box; }
body { margin: 0 auto; max-width: 60rem; padding: 1.5rem 1rem 4rem; background: #14141f; color: #e8e8f0; font: 1rem/1.6 system-ui, sans-serif; }
h1 { font-size: 1.75rem; line-height: 1.2; }
h2 { margin: 3rem 0 1rem; font-size: 1.35rem; }
h3 { margin: 0 0 0.25rem; font-size: 1rem; overflow-wrap: anywhere; }
p { margin: 0.25rem 0 0.5rem; }
a { color: #ff8a9e; }
code, pre { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 0.9rem; }
nav ul { display: flex; flex-wrap: wrap; gap: 0.25rem 1.25rem; margin: 1rem 0 0; padding: 0; list-style: none; }
nav a { display: inline-block; padding: 0.5rem 0; }
article { margin: 0 0 0.75rem; padding: 1rem; background: #1e1e30; border: 1px solid #34344a; border-radius: 0.75rem; }
summary { padding: 0.5rem 0; cursor: pointer; color: #c3c3d6; }
pre { margin: 0; padding: 1rem; max-height: 24rem; overflow: auto; background: #14141f; border-radius: 0.5rem; }
h3 span { font-size: 0.8rem; letter-spacing: 0.04em; color: #8fd3ff; }
h3 .post, h3 .put, h3 .patch { color: #ffd479; }
h3 .delete { color: #ff8a9e; }
:focus-visible { outline: 2px solid #ff8a9e; outline-offset: 2px; }
`;

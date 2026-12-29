import type { File, Tutorial } from "./tutorial.ts";

const head = (hasScript: boolean) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width">
    <title>Join a walk</title>
    <link rel="stylesheet" href="style.css">${hasScript ? '\n    <script src="form.js" defer></script>' : ""}
  </head>
  <body class="page">
    <main>
      <h1>Join a walk</h1>
`;

const page = (form: string, hasScript = false): File => ({
  file: "index.html",
  language: "html",
  code: `${head(hasScript)}${form.replaceAll(/^(?=.)/gm, "      ")}
    </main>
  </body>
</html>`,
});

const plainForm = `<form action="/join" method="post">
  <p>
    <label for="name">Your name</label>
    <input id="name" name="name" autocomplete="name" pattern=".*\\S.*" required>
  </p>
  <p>
    <label for="email">Email</label>
    <input id="email" name="email" type="email" autocomplete="email" required>
  </p>
  <fieldset>
    <legend>Which walk?</legend>
    <label><input id="walk" name="walk" type="radio" value="river" required> Along the river, 5 km</label>
    <label><input name="walk" type="radio" value="hills"> Over the hills, 12 km</label>
  </fieldset>
  <p>
    <label for="notes">Anything we should know? (optional)</label>
    <textarea id="notes" name="notes" rows="3"></textarea>
  </p>
  <button>Join the walk</button>
</form>`;

interface Mistakes {
  name: string;
  email: string;
  walk: string;
}

/** The form with its hints, and in a picture also with the mistakes that the script shows. */
const formWith = (mistakes?: Mistakes) => {
  const invalid = mistakes ? ' aria-invalid="true"' : "";
  const summary = mistakes
    ? `<div id="mistakes">
  <h2>Please correct 3 things</h2>
  <ul>
    <li><a href="#name">${mistakes.name}</a></li>
    <li><a href="#email">${mistakes.email}</a></li>
    <li><a href="#walk">${mistakes.walk}</a></li>
  </ul>
</div>`
    : '<div id="mistakes" role="group" aria-labelledby="mistakes-title" tabindex="-1" hidden></div>';
  return `<p>Please fill in everything that is not marked as optional.</p>
${summary}
<form action="/join" method="post">
  <p>
    <label for="name">Your name</label>
    <span class="error" id="name-error">${mistakes?.name ?? ""}</span>
    <input id="name" name="name" autocomplete="name" pattern=".*\\S.*" required${invalid}
      aria-describedby="name-error">
  </p>
  <p>
    <label for="email">Email</label>
    <span class="hint" id="email-hint">We only write to you when the weather changes our plan.</span>
    <span class="error" id="email-error">${mistakes?.email ?? ""}</span>
    <input id="email" name="email" type="email" autocomplete="email" required${invalid}
      aria-describedby="email-hint email-error">
  </p>
  <fieldset aria-describedby="walk-error">
    <legend>Which walk?</legend>
    <span class="error" id="walk-error">${mistakes?.walk ?? ""}</span>
    <label><input id="walk" name="walk" type="radio" value="river" required> Along the river, 5 km</label>
    <label><input name="walk" type="radio" value="hills"> Over the hills, 12 km</label>
  </fieldset>
  <p>
    <label for="notes">Anything we should know? (optional)</label>
    <textarea id="notes" name="notes" rows="3"></textarea>
  </p>
  <button>Join the walk</button>
</form>`;
};

const css = `.page {
  max-width: 32rem;
  margin: 0 auto;
  padding: 1rem;
  background: #ffffff;
  color: #1f2937;
  font: 1rem/1.5 system-ui, sans-serif;
}
label, legend { font-weight: bold; }
p label, fieldset label, .hint, .error { display: block; }
fieldset { margin: 0; padding: 0; border: 0; }
fieldset label { padding: 0.5rem 0; font-weight: normal; }
input:not([type="radio"]), textarea {
  box-sizing: border-box;
  width: 100%;
  min-height: 2.75rem;
  padding: 0.5rem;
  border: 1px solid #6b7280;
  border-radius: 0.375rem;
  background: #ffffff;
  color: inherit;
  font: inherit;
}
button {
  min-height: 2.75rem;
  margin-top: 1rem;
  padding: 0.5rem 1rem;
  border: 0;
  border-radius: 0.375rem;
  background: #0f4c5c;
  color: #ffffff;
  font: inherit;
}
:focus-visible { outline: 3px solid #1d4ed8; outline-offset: 2px; }
.hint { color: #4b5563; }
.error { color: #b42318; font-weight: bold; }
[aria-invalid="true"]:not(:focus-visible) { outline: 2px solid #b42318; }
#mistakes:not([hidden]) { padding: 0.5rem 1rem; border: 2px solid #b42318; border-radius: 0.375rem; }
#mistakes a { color: #b42318; }`;

const picture = (caption: string, description: string, form: string) => ({
  pictures: [{ caption, description, html: `<main>\n<h1>Join a walk</h1>\n${form}\n</main>`, css }],
});

export const accessibleWebForms: Tutorial = {
  slug: "accessible-web-forms",
  title: "Building Accessible Web Forms",
  summary: "Forms that everybody can fill in, with a mouse, a keyboard or a screen reader.",
  tags: ["Accessibility", "HTML"],
  result:
    "A form for joining a walk. It says what it wants, explains every mistake in words, leads the way to it, and works with the mouse, with the keyboard and without any JavaScript.",
  writtenIn: "December 2026",
  versions: [
    { name: "WCAG", version: "2.2" },
    { name: "Chromium", version: "161" },
    { name: "Firefox", version: "162" },
    { name: "WebKit (the engine of Safari)", version: "27.2" },
  ],
  needs: ["A browser and an editor for text. There is nothing to install.", "Some HTML and CSS, and a little JavaScript for part 4."],
  sections: [
    {
      title: "1. Let HTML do the work",
      content: [
        "A screen reader reads a page aloud. When it comes to a field, it must be able to say what belongs in there. HTML has an element for that, and it helps everybody else too. Make a folder with this file:",
        page(plainForm),
        "Open it in your browser. It looks plain, but it can do a lot already:",
        "- `label` with `for` belongs to the field with this `id`. The screen reader says it, and a click on the text goes into the field. A `placeholder` is no replacement for it, because it is gone as soon as somebody types.",
        "- `fieldset` and `legend` hold the choices together. Otherwise, somebody hears only \"Along the river\" and does not know the question.",
        "- `type=\"email\"` brings up a keyboard with an @ on a phone, and checks the address.",
        "- `autocomplete` lets the browser fill in what it knows. That is a great help for everybody who types slowly.",
        "- `required` says that a field must not be empty, and `pattern` that a name needs more than spaces.",
        "- `button` can be reached and pressed with the keyboard. A `div` with a click handler cannot.",
        "Press the button without filling in anything. The browser itself stops you and shows a message. There is no server for this form yet, so a complete form leads to an empty page. That changes in part 4.",
      ],
    },
    {
      title: "2. Say what you want before somebody makes a mistake",
      content: [
        "The best message about a mistake is the one that nobody needs. So write above the form what must be filled in, and explain a field where somebody could ask why. The second version also gets empty places for messages, and loads a script that you will write in part 4:",
        page(formWith(), true),
        "`aria-describedby` connects a field with other texts. The screen reader says the label first, and then these texts. Without it, somebody who jumps from field to field would never hear the hint.",
        "The hint stands above the field and not below it. There, no list with suggestions and no keyboard of a phone can cover it.",
      ],
    },
    {
      title: "3. Make it easy to see and to hit",
      content: [
        { file: "style.css", language: "css", code: css },
        picture(
          "The form with its styles.",
          "A form with one column: your name, email with a hint, two walks to choose from, a large field for notes and a dark button.",
          formWith(),
        ),
        "Some of these lines are there for a reason:",
        "- The fields and the button are 2.75rem high, which is 44 pixels with normal settings. That is large enough for a thumb.",
        "- The border of a field has a contrast of 4.8 to 1 with the background. WCAG asks for at least 3 to 1 for the parts that you need to recognize a field.",
        "- `:focus-visible` draws a thick ring around the field that the keyboard is in. Never remove this ring without a better one.",
        "- All fields stand below each other. Two columns are easy to miss for somebody who has made the page very large.",
      ],
    },
    {
      title: "4. Explain mistakes in words",
      content: [
        "The messages of the browser come one at a time, and you cannot change how they look. With a script, you can show all of them at once, and next to the fields:",
        {
          file: "form.js",
          language: "javascript",
          code: `const form = document.querySelector("form");
const summary = document.querySelector("#mistakes");

// From now on, this script checks. If it cannot load, the browser still does.
form.noValidate = true;

const messages = {
  name: () => "Enter your name.",
  email: ({ valueMissing }) =>
    valueMissing ? "Enter your email address." : "Write the address like this: mina@example.com",
  walk: () => "Choose one of the walks.",
};

const fieldOf = (name) => document.getElementById(name);

function show(name, text) {
  document.getElementById(\`\${name}-error\`).textContent = text;
  const field = fieldOf(name);
  if (field.type !== "radio") field.setAttribute("aria-invalid", String(text !== ""));
}

function showSummary(mistakes) {
  const title = document.createElement("h2");
  title.id = "mistakes-title";
  title.textContent = mistakes.length === 1 ? "Please correct 1 thing" : \`Please correct \${mistakes.length} things\`;
  const list = document.createElement("ul");
  for (const { name, text } of mistakes) {
    const link = document.createElement("a");
    link.href = \`#\${name}\`;
    link.textContent = text;
    // The address alone does not let you type in every browser.
    link.addEventListener("click", (event) => {
      event.preventDefault();
      fieldOf(name).focus();
    });
    const item = document.createElement("li");
    item.append(link);
    list.append(item);
  }
  summary.replaceChildren(title, list);
  summary.hidden = false;
  summary.focus();
  document.title = \`\${title.textContent} - Join a walk\`;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const mistakes = Object.keys(messages)
    .filter((name) => !fieldOf(name).validity.valid)
    .map((name) => ({ name, text: messages[name](fieldOf(name).validity) }));
  for (const name of Object.keys(messages)) {
    show(name, mistakes.find((mistake) => mistake.name === name)?.text ?? "");
  }
  if (mistakes.length > 0) return showSummary(mistakes);

  // A real page sends new FormData(form) to its server here, and waits for the answer.
  const thanks = document.createElement("h1");
  thanks.textContent = \`Thank you, \${fieldOf("name").value.trim()}. See you on the walk!\`;
  thanks.tabIndex = -1;
  document.querySelector("main").replaceChildren(thanks);
  thanks.focus();
  document.title = "You have joined - Join a walk";
});

// A message goes away as soon as its mistake is gone.
form.addEventListener("input", ({ target }) => {
  if (target.name in messages && fieldOf(target.name).validity.valid) show(target.name, "");
});`,
        },
        "Reload the page and press the button at once:",
        picture(
          "Every mistake is explained twice: in a list at the top, and next to its field.",
          "Above the form, a box with a red border says: Please correct 3 things. Below it are three links: enter your name, enter your email address, choose one of the walks. The same texts stand next to the fields.",
          formWith({ name: "Enter your name.", email: "Enter your email address.", walk: "Choose one of the walks." }),
        ),
        "This is what happens for somebody who cannot see the page:",
        "- The keyboard jumps to the box with the list, and the screen reader reads its title.",
        "- Each entry is a link into the field with the mistake. Press Enter, and you can start typing.",
        "- In the field, the screen reader says that the value is not valid, because of `aria-invalid`, and then reads the message, because of `aria-describedby`.",
        "- Afterwards, the keyboard goes to the thank you. Without this, somebody would press the button and hear nothing at all.",
        "The messages say what to do, and not only that something is wrong. The red color helps, but nobody needs it to understand them.",
        "`textContent` is important for the name. It shows whatever somebody has typed as plain text. With `innerHTML`, a stranger could bring code into your page.",
      ],
    },
    {
      title: "5. Never trust the browser alone",
      content: [
        "Everything until here helps honest people. It does not stop anybody else, because everyone can change a page in the own browser or send a request without it. So your server has to check every value again. If it finds a mistake, let it send the messages back, and show them in the same way.",
        "And do not throw away what somebody has written. A form that comes back empty after a mistake is the fastest way to lose a person.",
      ],
    },
    {
      title: "6. Test it like the people who use it",
      content: [
        "Take ten minutes for these four tests. They find most of the problems:",
        "- **Without the mouse:** fill in and send the whole form with Tab, Shift+Tab, the arrow keys, Space and Enter. You must always see where you are.",
        "- **Very large:** zoom the page to 200 percent, and then to 400 percent. Nothing may be cut off or lie on top of something else.",
        "- **With your ears:** switch on the screen reader of your computer and close your eyes. A Mac has VoiceOver, Windows has Narrator, and NVDA for Windows is free. Can you join the walk?",
        "- **Without the script:** switch JavaScript off in the developer tools. The browser must still stop an empty form.",
        "Programs like **axe** or Lighthouse find missing labels and weak contrast at once. Use them too, but do not stop there. They cannot tell if a message helps.",
      ],
    },
  ],
};

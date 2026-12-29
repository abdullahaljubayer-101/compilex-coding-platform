import type { File, Tutorial } from "./tutorial.ts";

const body = `<header class="top">
  <h1>River Festival</h1>
  <p>Three days of music by the water</p>
</header>
<nav class="menu" aria-label="Main">
  <a href="#program">Program</a>
  <a href="#info">Good to know</a>
</nav>
<main class="program" id="program">
  <article class="card finale">
    <h2>The Long Tide</h2>
    <p>The last concert, with everybody on the stage and lights on the water.</p>
    <p class="time">Sunday, 8 PM</p>
  </article>
  <article class="card">
    <h2>Paper Boats</h2>
    <p>Songs for children.</p>
    <p class="time">Friday, 4 PM</p>
  </article>
  <article class="card">
    <h2>Noor and the Night Train</h2>
    <p>Old songs, new sounds, and a drummer who never sits still.</p>
    <p class="time">Friday, 9 PM</p>
  </article>
  <article class="card">
    <h2>Seven Strings</h2>
    <p>One guitar, no microphone.</p>
    <p class="time">Saturday, 6 PM</p>
  </article>
</main>
<aside class="info" id="info">
  <h2>Good to know</h2>
  <p>The entry is free. Bring a blanket, because the grass is wet in the evening.</p>
</aside>
<footer class="bottom">See you at the river</footer>`;

const base = `.page {
  margin: 0;
  padding: 1rem;
  background: #ffffff;
  color: #1f2937;
  font-family: system-ui, sans-serif;
  line-height: 1.5;
}
h1, h2, p { margin: 0; }
h1 { font-size: 1.75rem; }
h2 { font-size: 1.125rem; }
.top, .bottom { padding: 1rem; background: #0f4c5c; color: #ffffff; }
.menu a { margin-right: 1rem; color: #0f4c5c; }
.card, .info { padding: 1rem; border: 1px solid #9ca3af; border-radius: 0.5rem; }
.info { background: #ecfeff; }
.finale { background: #fef3c7; }
.time { font-weight: bold; }`;

const columns = `.program {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 1rem;
}`;

const flexible = `.program {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(12rem, 100%), 1fr));
  gap: 1rem;
}`;

const wide = `.finale { grid-column: 1 / -1; }`;

const areas = `.page {
  display: grid;
  gap: 1rem;
  grid-template-areas:
    "top"
    "menu"
    "program"
    "info"
    "bottom";
}
.top { grid-area: top; }
.menu { grid-area: menu; }
.program { grid-area: program; }
.info { grid-area: info; }
.bottom { grid-area: bottom; }

@media (width >= 48rem) {
  .page {
    grid-template-columns: 1fr 14rem;
    grid-template-areas:
      "top     top"
      "menu    menu"
      "program info"
      "bottom  bottom";
  }
}`;

const lines = `.card {
  display: grid;
  grid-row: span 3;
  grid-template-rows: subgrid;
  gap: 0.25rem;
}`;

const layout = (...parts: string[]): File => ({ file: "layout.css", language: "css", code: parts.join("\n\n") });
const picture = (caption: string, description: string, ...parts: string[]) => ({
  pictures: [{ caption, description, html: body, css: [base, ...parts].join("\n") }],
});

export const cssGridLayout: Tutorial = {
  slug: "css-grid-layout",
  title: "CSS Grid Layout Mastery",
  summary: "Arrange a page in rows and columns that fit every screen.",
  tags: ["CSS", "Frontend"],
  result: "The page of a small festival. It has one column on a phone, and cards, a side column and straight lines on a large screen.",
  writtenIn: "December 2026",
  versions: [
    { name: "Chromium", version: "161" },
    { name: "Firefox", version: "162" },
    { name: "WebKit (the engine of Safari)", version: "27.2" },
  ],
  needs: ["A browser and an editor for text. There is nothing to install.", "A little HTML and CSS: elements, classes and colors."],
  sections: [
    {
      title: "1. Begin with the content",
      content: [
        "Make a folder with these two files. The HTML stands in the order in which somebody would read it aloud. It never changes in this tutorial, because arranging things is the job of CSS.",
        {
          file: "index.html",
          language: "html",
          code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width">
    <title>River Festival</title>
    <link rel="stylesheet" href="base.css">
    <link rel="stylesheet" href="layout.css">
  </head>
  <body class="page">
${body.replaceAll(/^(?=.)/gm, "    ")}
  </body>
</html>`,
        },
        "The second file is about colors, letters and space, and not about the arrangement:",
        { file: "base.css", language: "css", code: base },
        "Open `index.html` in your browser. Everything stands below each other:",
        picture("The page without any arrangement.", "A header, two links, four cards, a box with information and a footer, all below each other and without gaps."),
      ],
    },
    {
      title: "2. Make columns",
      content: [
        "The third file is the one that you will change again and again. The browser asks for it already, but it was missing until now:",
        layout(columns),
        "Save it and reload the page:",
        picture("Three columns, and the fourth card begins a new row. On a phone, they do not fit into the page. The next part repairs that.", "Three cards stand next to each other, and the fourth one stands alone below them.", columns),
        "`display: grid` makes `main` a **grid container**. Only its direct children are placed on the grid, so the four cards, but not the texts inside of them.",
        "`grid-template-columns` has one value for each column. `1fr` means one part of the free space, so three times `1fr` are three equal columns. With `2fr 1fr`, the first of two columns would get twice as much. `gap` is the space between them, and never at the edge.",
        "You never said how many rows there are. The browser adds a row whenever it needs one.",
      ],
    },
    {
      title: "3. Let the columns count themselves",
      content: [
        "On a phone, three columns are far too narrow. You could write a rule for each size of a screen. It is easier to say what a good column is, and let the browser count:",
        layout(flexible),
        picture("As many columns as there is room for.", "The cards stand in as many equal columns as fit next to each other.", flexible),
        "Read the long line from the inside to the outside:",
        "- `min(12rem, 100%)` is 12rem, but never more than the whole width. Without it, a column could be wider than a very small screen.",
        "- `minmax(..., 1fr)` is a column that has at least this width and shares the rest with the others.",
        "- `repeat(auto-fit, ...)` makes as many of them as fit into the row.",
        "Now make the window narrow and wide again. The number of columns changes, and there is no rule for phones at all.",
      ],
    },
    {
      title: "4. Give one card more room",
      content: [
        "The last concert is the most important one, so it gets a whole row:",
        layout(flexible, wide),
        picture("The yellow card goes from the first line to the last one.", "A yellow card fills the whole first row. The other three cards stand below it.", flexible, wide),
        "A grid has lines, and you can count them: three columns have four lines. `1 / -1` means from the first line to the last one, because negative numbers count from the end. It works for any number of columns.",
        "`grid-column: span 2` is the other way to do it. It means two columns, wherever the card happens to be. But be careful here: where only one column fits, it would add a second one, and the page would get too wide.",
      ],
    },
    {
      title: "5. Draw the whole page",
      content: [
        "The parts of the page can be a grid too. There is a way that looks like a drawing. Give each part a name with `grid-area`, and then write down where the names go:",
        layout(flexible, wide, areas),
        picture(
          "On a wide screen, the information stands next to the program. On a phone, it stands below.",
          "The header and the footer go over the whole width. Between them, the cards stand on the left and the box with information on the right.",
          flexible,
          wide,
          areas,
        ),
        "Each pair of quotes is a row, and each word is a cell. A name that stands in several cells makes one large area. These rules help when a drawing does not work:",
        "- every row needs the same number of cells",
        "- an area must be a rectangle",
        "- a dot stands for an empty cell",
        "Start with the small screen, outside of any `@media`. The wide screen then only gets another drawing.",
        "The media query looks at the whole window and not at the box in this text. So the picture above has two columns when your screen is at least 48rem wide.",
      ],
    },
    {
      title: "6. Put the texts on the same lines",
      content: [
        "Look at the times in the cards. Each one stands at another height, because the texts have different lengths. A card does not know its neighbors. But it can use the rows of the grid around it:",
        layout(flexible, wide, areas, lines),
        picture(
          "The times of cards in the same row stand on one line.",
          "The same page. In each row of cards, the titles, the texts and the times begin at the same height.",
          flexible,
          wide,
          areas,
          lines,
        ),
        "Each card has three parts, so it takes three rows with `span 3`. `subgrid` says that it makes no rows of its own and uses those three. So the longest title and the longest text of a row decide for all cards in it.",
      ],
    },
    {
      title: "7. Check your page",
      content: [
        "Before you build your own page, try these four things:",
        "- Open the developer tools of your browser, find `main` in the list of elements and press the small label `grid` next to it. The browser draws all lines on the page.",
        "- Make the window as narrow as possible. Nothing may be cut off, and nobody should have to scroll to the side.",
        "- Press Tab again and again. The links must follow in the order in which you see them.",
        "- Remove one card and add two others. A good grid needs no change for that.",
        "The third point is important. CSS can move things on the screen, but the keyboard and a screen reader still follow the HTML. So put the HTML into a good order first, and never use the grid to repair it.",
      ],
    },
  ],
};

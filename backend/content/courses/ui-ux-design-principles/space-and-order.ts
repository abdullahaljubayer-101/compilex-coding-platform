import type { Lesson } from "../course.ts";
import { page } from "./page.ts";

const recipe = `<h2>Rice pudding</h2>
<h3>You need</h3>
<ul><li>200 g rice</li><li>1 l milk</li></ul>
<h3>Do this</h3>
<ul><li>Boil the milk</li><li>Add the rice and stir</li></ul>`;

const steps = `.page {
  --small: 0.25rem;
  --medium: 0.5rem;
  --large: 1.5rem;
}
`;

const wrapping = `.cards {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
}
.card {
  flex: 1 1 12rem;
}
`;

export const spaceAndOrder: Lesson = {
  slug: "space-and-order",
  title: "Space and order",
  summary: "Show what belongs together with nothing but space and straight lines.",
  sections: [
    {
      title: "Near means together",
      content: [
        "People see groups before they read. Things that stand close to each other belong together, and a gap says that something new begins. If all gaps are equal, the page says nothing.",
        {
          pictures: [
            {
              verdict: "bad",
              caption: "Every gap has the same size. A title stands as close to the group before it as to its own.",
              description: "A recipe with two lists. All lines have the same distance, so it looks like one long list.",
              html: recipe,
              css: `${page}h2 { font-size: 1.25rem; }\nh3 { font-size: 1rem; }\nul { padding: 0; list-style: none; }\nh3, li { margin-top: 0.6rem; }\n`,
            },
            {
              verdict: "good",
              caption: "A large gap before each title and a small one after it. You see two groups at once.",
              description: "The same recipe. There is a clear gap between the two parts, and each title stands close to its own list.",
              html: recipe,
              css: `${page}${steps}h2 { font-size: 1.25rem; }\nh3 { margin-top: var(--large); font-size: 1rem; }\nul { padding: 0; list-style: none; }\nli { margin-top: var(--small); }\n`,
            },
          ],
        },
        "No line and no box was needed. When a page looks messy, first change the space. Add a border only if that is not enough.",
      ],
    },
    {
      title: "A few steps for all gaps",
      content: [
        "Do not decide about every gap anew. Choose a few steps, give them names, and use only these. Then the same kind of gap looks the same everywhere.",
        { language: "css", code: steps.trimEnd() },
        "On a normal page, you would write `:root` in place of `.page`. The steps should be clearly different. Nobody sees if a gap has 14 or 16 pixels, but everybody sees 8 or 24.",
      ],
    },
    {
      title: "One line for the eye",
      content: [
        "When things begin at the same line, the eye runs down along it and finds everything. Centered text has no such line. It is fine for a short title, but not for a list or a paragraph.",
        {
          pictures: [
            {
              verdict: "bad",
              caption: "Every line begins at another place, and the prices are hard to compare.",
              description: "A price list in the middle of the page. Names and prices stand behind each other and begin at different places.",
              html: `<h2>Tickets</h2><p>Adults 120</p><p>Children under twelve 60</p><p>Family with two children 300</p>`,
              css: `${page}.page { text-align: center; }\nh2 { font-size: 1.25rem; }\n`,
            },
            {
              verdict: "good",
              caption: "Names at the left edge, prices at the right one. Now you can compare them.",
              description: "The same price list. The names begin at the left edge, and the prices end at the right edge, one below the other.",
              html: `<h2>Tickets</h2><dl><div><dt>Adults</dt><dd>120</dd></div><div><dt>Children under twelve</dt><dd>60</dd></div><div><dt>Family with two children</dt><dd>300</dd></div></dl>`,
              css: `${page}h2 { margin-bottom: 0.5rem; font-size: 1.25rem; }\ndl div { display: flex; justify-content: space-between; gap: 1rem; }\ndd { font-variant-numeric: tabular-nums; }\n`,
            },
          ],
        },
        "Text begins on the left in English, so that is where the line for text belongs. Numbers that somebody compares end at the same line on the right.",
      ],
    },
    {
      title: "Small screens first",
      content: [
        "On a phone, there is room for one column. Begin with this version. It forces you to decide what is most important, because it has to come first. Then let the page grow.",
        {
          pictures: [
            {
              caption: "Three cards that stand next to each other when there is room, and below each other when there is not. Turn your phone, or make the window smaller.",
              description: "Three cards with the names of rooms and the number of free seats.",
              html: `<div class="cards"><div class="card"><h2>Library</h2><p>12 seats free</p></div><div class="card"><h2>Lab</h2><p>3 seats free</p></div><div class="card"><h2>Garden</h2><p>All seats free</p></div></div>`,
              css: `${page}${wrapping}h2 { font-size: 1rem; }\n.card { padding: 0.75rem 1rem; border: 1px solid #d1d5db; border-radius: 0.5rem; }\n`,
            },
          ],
        },
        { language: "css", code: wrapping.trimEnd() },
        "Each card wants to be 12rem wide and may grow. If three of them do not fit into one row, the last one goes to the next row by itself. The page needs no rule for phones at all.",
      ],
    },
  ],
  practice: ["responsive-dashboard"],
  quiz: [
    {
      prompt: "In a form, the space above a label is exactly as large as the space below it. What is the problem?",
      options: [
        { text: "The form gets too long", why: "It could even be longer with better gaps. The length is not the problem here." },
        { text: "Labels must always stand on the left of a field", why: "Above the field is a very good place, also on a phone. Only the distance is wrong." },
        { text: "You cannot see if the label belongs to the field above or below it", isRight: true, why: "The label should be clearly closer to its own field than to the one before." },
      ],
    },
    {
      prompt: "A page looks messy. What do you try first?",
      options: [
        { text: "Change the gaps, so that groups can be seen", isRight: true, why: "Space alone often solves it, and it adds nothing new that somebody has to look at." },
        { text: "Put a box around every part", why: "Boxes add lines everywhere. Often the page gets even more restless." },
        { text: "Give each part a color of its own", why: "Then the reader looks for a meaning behind the colors, and there is none." },
      ],
    },
    {
      prompt: "Why do you design for the small screen first?",
      options: [
        { text: "Large screens show the small page automatically in a nice way", why: "They show it, but often with much empty space. You still have to let the page grow." },
        { text: "It makes you decide what is most important", isRight: true, why: "There is room for only one thing after the other, so you have to choose the order." },
        { text: "Nobody uses large screens any more", why: "Many people do, for example at work. They get the version that has grown." },
      ],
    },
  ],
};

import type { Lesson } from "../course.ts";
import { buttons, page } from "./page.ts";

const ring = `summary:focus-visible {
  outline: 3px solid #1d4ed8;
  outline-offset: 2px;
}
`;

const calm = `.card {
  transition: translate 0.2s;
}
.card:hover {
  translate: 0 -0.25rem;
}
@media (prefers-reduced-motion: reduce) {
  .card {
    transition: none;
  }
  .card:hover {
    translate: none;
  }
}
`;

const questions = `<details><summary>When do you open?</summary><p>Every day at nine.</p></details>
<details><summary>Can I bring my dog?</summary><p>Yes, into the garden.</p></details>`;

const states = `ul { display: grid; gap: 0.5rem; padding: 0; list-style: none; }
li { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
`;

export const pagesForEverybody: Lesson = {
  slug: "pages-for-everybody",
  title: "Pages for everybody",
  summary: "Build pages that also work without a mouse, without colors and with a thumb.",
  sections: [
    {
      title: "Where am I?",
      content: [
        "Many people use a page without a mouse: because their hands shake, because they cannot see the pointer, or because the keyboard is faster. They press Tab to jump from one thing to the next. A ring shows where they are. Some designers find it ugly and remove it. That is like taking the mouse pointer away from everybody else.",
        {
          pictures: [
            {
              verdict: "bad",
              caption: "One of these buttons is chosen with the keyboard. Nobody can say which one.",
              description: "Three buttons that all look alike: Reply, Forward and Delete.",
              html: `<button>Reply</button> <button>Forward</button> <button>Delete</button>`,
              css: `${page}${buttons}button { border-color: #6b7280; }\n`,
            },
            {
              verdict: "good",
              caption: "The ring shows it at once: Enter would forward the message.",
              description: "The same three buttons. Forward has a thick blue ring around it.",
              html: `<button>Reply</button> <button class="chosen">Forward</button> <button>Delete</button>`,
              css: `${page}${buttons}button { border-color: #6b7280; }\n.chosen { outline: 3px solid #1d4ed8; outline-offset: 2px; }\n`,
            },
          ],
        },
        "Try it yourself. Click on this text, and then press Tab until the ring is in the small page. Enter opens an answer:",
        {
          pictures: [
            {
              caption: "Two questions that you can open with the mouse or with the keyboard.",
              description: "Two questions of a cafe, with answers that open.",
              html: questions,
              css: `${page}summary { padding: 0.5rem; border-radius: 0.25rem; cursor: pointer; font-weight: 600; }\ndetails p { padding: 0 0.5rem 0.5rem 1.5rem; }\n${ring}`,
              isLive: true,
            },
          ],
        },
        { language: "css", code: ring.trimEnd() },
        "`:focus-visible` shows the ring when it helps, mostly after a key was pressed, and not after every click. Use the elements that HTML has already, like `button`, `a`, `input` and `details`. They work with the keyboard by themselves. A `div` with a click handler does not.",
      ],
    },
    {
      title: "Color is not enough",
      content: [
        "Some people cannot tell red from green. Others print the page, or look at it in bright light. If only the color says something, these people miss it. So say it a second time, with a word or a sign.",
        {
          pictures: [
            {
              verdict: "bad",
              caption: "For some people, these three dots look the same.",
              description: "Three servers, each with a colored dot: one green, one red and one green.",
              html: `<ul><li>Server A <span class="dot good"></span></li><li>Server B <span class="dot bad"></span></li><li>Server C <span class="dot good"></span></li></ul>`,
              css: `${page}${states}.dot { width: 0.9rem; height: 0.9rem; border-radius: 50%; }\n.good { background: #15803d; }\n.bad { background: #b91c1c; }\n`,
            },
            {
              verdict: "good",
              caption: "The word says it. The color only helps to find it faster.",
              description: "The same three servers. Next to them stands Running in green, or Stopped in red with an exclamation mark.",
              html: `<ul><li>Server A <span class="good">Running</span></li><li>Server B <span class="bad">! Stopped</span></li><li>Server C <span class="good">Running</span></li></ul>`,
              css: `${page}${states}.good { color: #166534; }\n.bad { color: #b91c1c; font-weight: 700; }\n`,
            },
          ],
        },
      ],
    },
    {
      title: "Large enough for a thumb",
      content: [
        "A mouse pointer is as small as a dot. A thumb is not. WCAG asks for at least 24 by 24 pixels for everything that you can press, with some exceptions, like links inside of a sentence. For important buttons, 44 by 44 is a better goal.",
        {
          pictures: [
            {
              verdict: "bad",
              caption: "Three tiny signs without a gap. It is easy to hit the wrong one.",
              description: "A photo with three very small buttons right next to each other: a heart, an arrow and a cross.",
              html: `<p>Photo 12</p><button aria-label="Like">&hearts;</button><button aria-label="Share">&rarr;</button><button aria-label="Delete">&times;</button>`,
              css: `${page}button { width: 16px; height: 16px; padding: 0; border: 0; background: none; color: inherit; font-size: 0.8rem; line-height: 1; }\n`,
              breaks: "target-size",
            },
            {
              verdict: "good",
              caption: "Each button is 44 pixels high, and the one that deletes stands apart.",
              description: "The same photo. The buttons Like and Share stand on the left, and Delete stands on the right with a gap.",
              html: `<p>Photo 12</p><div class="row"><button>Like</button><button>Share</button><button class="far">Delete</button></div>`,
              css: `${page}${buttons}.row { display: flex; gap: 0.5rem; margin-top: 0.5rem; }\nbutton { min-height: 44px; border-color: #6b7280; }\n.far { margin-left: auto; }\n`,
            },
          ],
        },
      ],
    },
    {
      title: "Not everybody likes movement",
      content: [
        "Movement can show where something comes from. But for some people, large movements on a screen cause dizziness or headaches. They can tell their computer or phone that they want less of it, and your page can listen:",
        {
          pictures: [
            {
              caption: "With a mouse, the card rises a little. For people who have chosen less movement, it stays where it is.",
              description: "A card with the title Weekend trip.",
              html: `<div class="card"><h2>Weekend trip</h2><p>Two days at the river</p></div>`,
              css: `${page}h2 { font-size: 1.15rem; }\n.card { padding: 1rem; border: 1px solid #6b7280; border-radius: 0.5rem; }\n${calm}`,
              isLive: true,
            },
          ],
        },
        { language: "css", code: calm.trimEnd() },
        "Before you publish a page, do this short test. Use it with the keyboard only. Make the letters twice as large. Look at it without colors. And hold it in your hand on a real phone. It does not take long, and it often finds something that nobody has seen before.",
      ],
    },
  ],
  quiz: [
    {
      prompt: "A page has `* { outline: none; }` in its CSS. For whom is that a problem?",
      options: [
        { text: "For nobody, it only removes an ugly border", why: "The border has a job. It is the pointer of everybody who uses the keyboard." },
        { text: "For people with old browsers only", why: "Every browser does what this line says, also the newest one." },
        { text: "For everybody who uses the keyboard", isRight: true, why: "They press Tab and cannot see where they are." },
      ],
    },
    {
      prompt: "In a table, late orders have a red background, and nothing else is different. How do you improve it?",
      options: [
        { text: "Use a stronger red", why: "People who cannot see red well have the same problem with a stronger one." },
        { text: "Write \"Late\" into the row, and keep the color", isRight: true, why: "Now the word carries the meaning, and the color still helps everybody else." },
        { text: "Let the row blink", why: "That disturbs everybody, can be dangerous for some people, and still does not say what is wrong." },
      ],
    },
    {
      prompt: "Which element works with the keyboard without any extra code?",
      options: [
        { text: "`<button>`", isRight: true, why: "Tab reaches it, and Enter and Space press it. The browser does that for you." },
        { text: "`<div onclick=\"...\">`", why: "Tab passes over it, and no key presses it." },
        { text: "`<span class=\"button\">`", why: "The class only changes how it looks. It is still a piece of text." },
      ],
    },
  ],
};

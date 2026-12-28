import type { Lesson } from "../course.ts";
import { page } from "./page.ts";

const article = `<h2>Tea in the rain</h2>
<p>The small shop at the corner opens at six. The first guests are the drivers, and they never sit down. They hold the glass with two hands and look at the sky.</p>
<p>At eight, the students come. They sit for an hour with one cup, and nobody minds.</p>`;

const comfortable = `p {
  max-width: 60ch;
  font-size: 1rem;
  line-height: 1.6;
}
`;

export const readableText: Lesson = {
  slug: "readable-text",
  title: "Text that everybody can read",
  summary: "Choose colors, sizes and lines so that people read your text and do not fight with it.",
  sections: [
    {
      title: "Contrast",
      content: [
        "Most of a page is text. If people cannot read it, nothing else matters. The first question is **contrast**: how different are the color of the text and the color behind it? Thin gray letters look elegant on a good screen in a dark room. On a phone in the sun, they are gone.",
        {
          pictures: [
            {
              verdict: "bad",
              caption: "The gray text is hard to read, and in the sun you cannot read it at all.",
              description: "A card with the title Order 218. The address and the time below it are light gray on white.",
              html: `<h2>Order 218</h2><p>12 Lake Road, second floor</p><p>Arrives between 4 and 6 PM</p>`,
              css: `${page}h2 { font-size: 1.15rem; }\np { color: #9ca3af; }\n`,
              breaks: "color-contrast",
            },
            {
              verdict: "good",
              caption: "A darker gray still looks calmer than the title, and everybody can read it.",
              description: "The same card. The address and the time are dark gray on white.",
              html: `<h2>Order 218</h2><p>12 Lake Road, second floor</p><p>Arrives between 4 and 6 PM</p>`,
              css: `${page}h2 { font-size: 1.15rem; }\np { color: #4b5563; }\n`,
            },
          ],
        },
        "Contrast can be measured. `#9ca3af` on `#ffffff` has a contrast of 2.5 to 1. And `#4b5563` on `#ffffff` has a contrast of 7.5 to 1. The Web Content Accessibility Guidelines, WCAG for short, ask for at least **4.5 to 1**. For large text, 3 to 1 is enough. Large means from 24 pixels, or from about 18.5 pixels when it is bold.",
        "You do not have to calculate this yourself. The developer tools of the browser show the contrast when you look at the color of a text.",
      ],
    },
    {
      title: "Size and lines",
      content: [
        "The second question is how much work the eye has. Small letters tire it. When lines are very long and close together, it loses its place on the way back to the left.",
        {
          pictures: [
            {
              verdict: "bad",
              caption: "Small letters and lines that nearly touch each other.",
              description: "A short article in very small letters. The lines stand so close together that the text looks like a gray block.",
              html: article,
              css: `${page}h2 { font-size: 0.8rem; }\np { font-size: 0.7rem; line-height: 1.05; }\n`,
            },
            {
              verdict: "good",
              caption: "A normal size, air between the lines, and a space between the paragraphs.",
              description: "The same article in larger letters, with clear space between the lines and the paragraphs.",
              html: article,
              css: `${page}h2 { margin-bottom: 0.5rem; font-size: 1.25rem; }\n${comfortable}p + p { margin-top: 0.75rem; }\n`,
            },
          ],
        },
        "Three lines of CSS do most of the work:",
        { language: "css", code: comfortable.trimEnd() },
        "`1rem` is the size that the reader has chosen in the browser, normally 16 pixels. If you write `16px`, people who need larger letters do not get them. `60ch` is about as wide as 60 digits, so a line never gets too long, also on a very wide screen.",
      ],
    },
    {
      title: "A few sizes, always the same",
      content: [
        "The size of a text says how important it is. That works only when there are few sizes, and when the steps between them are easy to see. With five sizes that are nearly equal, everything looks like an accident.",
        {
          pictures: [
            {
              verdict: "bad",
              caption: "Which line is the title? Every line has another size, and none of them leads.",
              description: "Four lines about a concert, each in a slightly different size and thickness.",
              html: `<p class="a">Free entry</p><h2>River Concert</h2><p class="b">Friday, 7 PM</p><p class="c">At the old bridge</p>`,
              css: `${page}h2 { font-size: 1.05rem; font-weight: 500; }\n.a { font-size: 1.15rem; }\n.b { font-size: 0.95rem; font-weight: 700; }\n.c { font-size: 1.1rem; font-style: italic; }\n`,
            },
            {
              verdict: "good",
              caption: "One large title, one normal size for the rest, and one word that is a little stronger.",
              description: "River Concert is large and bold. Below it, the time, the place and the entry stand in one normal size.",
              html: `<h2>River Concert</h2><p><strong>Friday, 7 PM</strong></p><p>At the old bridge</p><p>Free entry</p>`,
              css: `${page}h2 { margin-bottom: 0.25rem; font-size: 1.6rem; line-height: 1.2; }\n`,
            },
          ],
        },
        "Do this test: close your eyes a little, until you cannot read the words any more. What stands out? It should be the thing that people look for first.",
      ],
    },
  ],
  quiz: [
    {
      prompt: "A text in normal size has a contrast of 3.2 to 1. What does that mean?",
      options: [
        { text: "It is fine, because WCAG asks for 3 to 1", why: "3 to 1 is enough only for large text. Normal text needs 4.5 to 1." },
        { text: "It is too weak, so make the text darker or the background lighter", isRight: true, why: "Normal text needs at least 4.5 to 1." },
        { text: "It is fine on phones, because they have good screens", why: "Phones are used in the sun, where weak contrast is even harder to read." },
      ],
    },
    {
      prompt: "Why is `font-size: 1rem` better than `font-size: 16px` for the text of an article?",
      options: [
        { text: "It follows the size that the reader has chosen in the browser", isRight: true, why: "Somebody who has set larger letters gets larger letters. With pixels, this setting does nothing." },
        { text: "It makes the letters sharper", why: "With normal settings, both give exactly the same letters." },
        { text: "It loads faster", why: "The unit makes no difference for loading." },
      ],
    },
    {
      prompt: "What does `max-width: 60ch` do for a paragraph?",
      options: [
        { text: "It cuts the text after 60 letters", why: "Nothing is cut. The text goes on in the next line." },
        { text: "It makes the paragraph 60 percent wide", why: "`ch` is not a percentage. It is as wide as the digit 0 of the font." },
        { text: "It keeps the lines short enough, so the eye finds the next one", isRight: true, why: "On a wide screen, the lines would otherwise run from one side to the other." },
      ],
    },
  ],
};

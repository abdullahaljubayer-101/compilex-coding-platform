import type { Lesson } from "../course.ts";
import { buttons, page } from "./page.ts";

const looks = `.first {
  background: #1d4ed8;
  color: #ffffff;
}
.second {
  border-color: #6b7280;
}
`;

const row = `.row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 1rem;
}
`;
const title = `h2 { font-size: 1.15rem; }\n`;

export const oneClearNextStep: Lesson = {
  slug: "one-clear-next-step",
  title: "One clear next step",
  summary: "Make the most important button easy to find, say what it does, and tell people what has happened.",
  sections: [
    {
      title: "Not everything can be important",
      content: [
        "Somebody comes to your page with a wish. Ask yourself for every page: what do most people want to do here? This one thing gets the strongest look. Everything else steps back.",
        {
          pictures: [
            {
              verdict: "bad",
              caption: "Three strong buttons fight for attention. You have to read all of them.",
              description: "A cart with two books. The buttons Pay, Go on shopping and Empty the cart are all large and blue.",
              html: `<h2>2 books, 640 taka</h2><div class="row"><button class="first">Empty the cart</button><button class="first">Go on shopping</button><button class="first">Pay</button></div>`,
              css: page + buttons + looks + row + title,
            },
            {
              verdict: "good",
              caption: "One strong button, one quiet one, and one that is only text.",
              description: "The same cart. Pay is a large blue button. Go on shopping has only a border, and Empty the cart is plain text.",
              html: `<h2>2 books, 640 taka</h2><div class="row"><button class="first">Pay</button><button class="second">Go on shopping</button><button class="third">Empty the cart</button></div>`,
              css: `${page}${buttons}${looks}${row}${title}.third { text-decoration: underline; }\n`,
            },
          ],
        },
        { language: "css", code: looks.trimEnd() },
        "Three looks are enough for nearly every page: strong, quiet and plain. When you want a second strong button on the same page, you probably have not decided yet.",
      ],
    },
    {
      title: "Say what happens",
      content: [
        "Many people read only the buttons. So a button should make sense alone. \"OK\" and \"Yes\" force them to go back and read the question. A verb and a thing are better: \"Delete 3 photos\".",
        {
          pictures: [
            {
              verdict: "bad",
              caption: "Does \"Cancel\" cancel the order, or does it cancel the canceling?",
              description: "A question: Do you want to cancel your order? The two buttons are called Cancel and OK.",
              html: `<h2>Do you want to cancel your order?</h2><div class="row"><button class="second">Cancel</button><button class="first">OK</button></div>`,
              css: page + buttons + looks + row + title,
            },
            {
              verdict: "good",
              caption: "Both buttons say exactly what they do.",
              description: "The same question. The two buttons are called Cancel the order and Keep the order.",
              html: `<h2>Do you want to cancel your order?</h2><div class="row"><button class="first">Cancel the order</button><button class="second">Keep the order</button></div>`,
              css: page + buttons + looks + row + title,
            },
          ],
        },
        "The same goes for links. \"Click here\" says nothing. \"See all opening hours\" tells people where they are going, also when a screen reader reads out only the links.",
      ],
    },
    {
      title: "Answer every click",
      content: [
        "After a click, people wait for a sign. If nothing happens, they click again, and maybe they buy the thing twice. So show three moments: it has begun, it is done, or it has failed.",
        {
          pictures: [
            {
              verdict: "bad",
              caption: "The page is saving, but nobody can see it.",
              description: "A field with a new name and a blue button Save. Nothing on the page has changed after the click.",
              html: `<h2>Name of the team</h2><p class="field">Night Owls</p><div class="row"><button class="first">Save</button></div>`,
              css: `${page}${buttons}${looks}${row}${title}.field { margin-top: 0.5rem; padding: 0.5rem 0.75rem; border: 1px solid #6b7280; border-radius: 0.5rem; }\n`,
            },
            {
              verdict: "good",
              caption: "A short sentence next to the button says what has happened, and what you can do now.",
              description: "The same field and button. Next to the button stands: Saved. Everybody in the team sees the new name now.",
              html: `<h2>Name of the team</h2><p class="field">Night Owls</p><div class="row"><button class="first">Save</button><p class="note">Saved. Everybody in the team sees the new name now.</p></div>`,
              css: `${page}${buttons}${looks}${row}${title}.field { margin-top: 0.5rem; padding: 0.5rem 0.75rem; border: 1px solid #6b7280; border-radius: 0.5rem; }\n.row { align-items: center; }\n.note { flex: 1 1 10rem; color: #166534; }\n`,
            },
          ],
        },
        "Put the message close to the place where the person has clicked. That is where they are looking.",
      ],
    },
    {
      title: "Honest and easy to undo",
      content: [
        "Everybody clicks the wrong thing some day. Make it easy to go back. \"Photo deleted. Undo\" is better than a question before every single deletion, because people stop reading such questions soon.",
        "If something really cannot be undone, ask once, and say what gets lost. Do not put this button right next to the one that people use all day.",
        "And never use these tools against people. Hiding the way out, choosing the expensive option for them, or writing \"No, I do not want to save money\" on a button may bring some clicks. It also teaches people not to trust you.",
      ],
    },
  ],
  quiz: [
    {
      prompt: "A page asks \"Leave without saving?\". Which pair of buttons is the best one?",
      options: [
        { text: "\"Leave without saving\" and \"Go on writing\"", isRight: true, why: "Each button says what it does, so nobody has to read the question twice." },
        { text: "\"Yes\" and \"No\"", why: "They make sense only together with the question, and many people read only the buttons." },
        { text: "\"OK\" and \"Cancel\"", why: "It is not clear what gets canceled: the leaving or the writing." },
      ],
    },
    {
      prompt: "Your page has four equally strong buttons. What is the first thing to do?",
      options: [
        { text: "Make all of them larger, so nobody misses one", why: "Then they still fight with each other, only louder." },
        { text: "Decide what most people want to do here", isRight: true, why: "This one keeps the strong look. The others get a quieter one, or another place." },
        { text: "Give each of them another color", why: "Four colors are four strong buttons too. Nobody knows what the colors mean." },
      ],
    },
    {
      prompt: "Somebody can delete a note with one click. What helps most when it was a mistake?",
      options: [
        { text: "A question before every deletion", why: "After the third time, people press \"Yes\" without reading it." },
        { text: "A small button, so that it is hard to hit", why: "That makes it hard for everybody, and most of all for people with shaky hands." },
        { text: "A message with \"Undo\"", isRight: true, why: "It is in nobody's way, and it helps exactly when something went wrong." },
      ],
    },
  ],
};

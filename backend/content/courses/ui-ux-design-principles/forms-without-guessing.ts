import type { Lesson } from "../course.ts";
import { page } from "./page.ts";

const field = `label { display: block; font-weight: 600; }
input {
  width: 100%;
  margin-top: 0.25rem;
  padding: 0.6rem 0.75rem;
  border: 1px solid #6b7280;
  border-radius: 0.5rem;
  background: #ffffff;
  color: inherit;
  font: inherit;
}
input:focus-visible {
  outline: 3px solid #1d4ed8;
  outline-offset: 2px;
}
`;

const labelled = `<label for="email">Email</label>
<input id="email" type="email" autocomplete="email">`;

const explained = `<label for="phone">Phone number</label>
<input id="phone" type="tel" value="01700 12" aria-invalid="true" aria-describedby="phone-problem">
<p id="phone-problem" class="problem">This number is too short. It needs 11 digits, like 01700 000000.</p>`;

export const formsWithoutGuessing: Lesson = {
  slug: "forms-without-guessing",
  title: "Forms without guessing",
  summary: "Ask for little, name every field, and explain a mistake at the place where it happened.",
  sections: [
    {
      title: "A name that stays",
      content: [
        "Some forms put the name of a field into the field itself, as a gray hint. It looks tidy, until you begin to type. Then the hint is gone, and you do not know any more what belongs there. A **label** above the field stays.",
        {
          pictures: [
            {
              verdict: "bad",
              caption: "Two fields are filled in. Which one is the city where you live, and which one is where you were born?",
              description: "Three fields without labels. The first two contain Khulna and Dhaka. The third one is empty and has the gray hint Postcode.",
              html: `<input value="Khulna" aria-label="City"><input value="Dhaka" aria-label="Place of birth"><input placeholder="Postcode" aria-label="Postcode">`,
              css: `${page}${field}input + input { margin-top: 0.75rem; }\n`,
            },
            {
              verdict: "good",
              caption: "Each field has a label, and the label is still there after typing.",
              description: "The same three fields. Above them stand the labels City, Place of birth and Postcode.",
              html: `<label for="city">City</label><input id="city" value="Khulna"><label for="birth">Place of birth</label><input id="birth" value="Dhaka"><label for="code">Postcode</label><input id="code">`,
              css: `${page}${field}input + label { margin-top: 0.75rem; }\n`,
            },
          ],
        },
        "In HTML, the `for` of the label and the `id` of the field belong together. Try it here: click on the word \"Email\", and the cursor jumps into the field. A screen reader uses the same connection to read out the name.",
        {
          pictures: [
            {
              caption: "This one works. Click on the word above the field.",
              description: "A field with the label Email.",
              html: labelled,
              css: page + field,
              isLive: true,
            },
          ],
        },
        { language: "html", code: labelled },
        "`type=\"email\"` brings the right keyboard on a phone. `autocomplete` lets the browser fill in what it knows already, so nobody has to type it for the hundredth time.",
      ],
    },
    {
      title: "Explain the mistake",
      content: [
        "\"Invalid input\" is what a machine says. A good message answers two questions: what is wrong, and how do I repair it? It stands next to the field, and it does not blame anybody.",
        {
          pictures: [
            {
              verdict: "bad",
              caption: "Something is wrong somewhere. The reader has to find out what.",
              description: "At the top of the form stands in red: Error 422, invalid input. Below it are two fields that look alike, Name and Phone number.",
              html: `<p class="problem">Error 422: invalid input</p><label for="name">Name</label><input id="name" value="Elena"><label for="phone">Phone number</label><input id="phone" type="tel" value="01700 12">`,
              css: `${page}${field}.problem { margin-bottom: 0.75rem; color: #b91c1c; }\ninput + label { margin-top: 0.75rem; }\n`,
            },
            {
              verdict: "good",
              caption: "The message stands at the field, says what is missing, and shows an example.",
              description: "The same form. The field for the phone number has a red border. Below it stands: This number is too short. It needs 11 digits, like 01700 000000.",
              html: `<label for="name">Name</label><input id="name" value="Elena">${explained}`,
              css: `${page}${field}input + label { margin-top: 0.75rem; }\ninput[aria-invalid="true"] { border: 2px solid #b91c1c; }\n.problem { margin-top: 0.25rem; color: #b91c1c; }\n`,
            },
          ],
        },
        "The message must also reach people who cannot see it. `aria-describedby` connects it with the field, and `aria-invalid` says that something is wrong here:",
        { language: "html", code: explained },
        "Keep what somebody has typed. Nothing is more annoying than an empty form after a small mistake. And do not complain too early: wait until the person has left the field or pressed the button.",
      ],
    },
    {
      title: "Ask for less",
      content: [
        "Every field costs time and patience. Go through your form and ask for every field: what happens if we leave it out? If the answer is \"nothing\", it can go.",
        "Accept what people write. Spaces in a phone number, a small letter in a code or a space at the end of an email address are no mistakes. Your program can remove them.",
        "Say in advance what you expect. If a password needs ten characters, write it above the field and not in the error message afterwards. If most fields are needed, mark the few that are not with the word \"optional\".",
        "The tutorial \"Building Accessible Web Forms\" shows how to build such a form from the first line to the last one.",
      ],
    },
  ],
  practice: ["validate-a-sign-up-request"],
  quiz: [
    {
      prompt: "What is wrong with a hint inside of a field in place of a label?",
      options: [
        { text: "Hints are not allowed in HTML", why: "`placeholder` is part of HTML. It is good for an example, but not for the name of a field." },
        { text: "It is gone as soon as somebody types", isRight: true, why: "Then nobody can check any more if the right thing stands in the right field." },
        { text: "It makes the form longer", why: "It makes the form shorter. That is why people use it." },
      ],
    },
    {
      prompt: "Which message helps most?",
      options: [
        { text: "\"Invalid date\"", why: "It says that something is wrong, but not what, and not how to repair it." },
        { text: "\"You have entered a wrong date!\"", why: "It blames the reader and still does not say what is wrong." },
        { text: "\"This day is in the past. Choose today or a later day.\"", isRight: true, why: "It says what is wrong and what to do now." },
      ],
    },
    {
      prompt: "Somebody types a phone number with spaces. What should the form do?",
      options: [
        { text: "Remove the spaces itself and go on", isRight: true, why: "A program can do that easily. People should not have to think like a computer." },
        { text: "Show a message that spaces are not allowed", why: "That makes work for the person, and the program could do it in one line." },
        { text: "Block the space key", why: "Then the keyboard seems broken, and pasted numbers still have their spaces." },
      ],
    },
  ],
};

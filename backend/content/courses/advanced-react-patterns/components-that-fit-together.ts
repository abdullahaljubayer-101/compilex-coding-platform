import type { Lesson } from "../course.ts";

export const componentsThatFitTogether: Lesson = {
  slug: "components-that-fit-together",
  title: "Components that fit together",
  summary: "Build small parts with open places, and stop adding one property after another.",
  sections: [
    {
      title: "Leave a place open",
      content: [
        "A component often starts small and then grows: first it gets a `title`, then an `icon`, then `showButton`, `buttonText` and `buttonColor`. After a year, nobody dares to touch it. The reason is that it wants to know everything about what is inside.",
        "Leave a place open instead. Whatever stands between the opening and the closing tag arrives as `children`:",
        {
          language: "tsx",
          code: `import type { ReactNode } from "react";

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export default function App() {
  return (
    <main>
      <Card title="Tea">
        <p>Two cups are left.</p>
      </Card>
      <Card title="Orders">
        <ul>
          <li>Milk</li>
          <li>Sugar</li>
        </ul>
      </Card>
    </main>
  );
}`,
          shows: [
            { page: `Tea
Two cups are left.
Orders
- Milk
- Sugar` },
          ],
        },
        "`ReactNode` is the type for everything that React can show: text, elements, lists of them, or nothing. `Card` only cares about the frame. What stands in it is the business of whoever uses it.",
        "Below each example of this course you see its page as text. Buttons and fields stand in square brackets.",
      ],
    },
    {
      title: "More than one place",
      content: [
        "An element is a normal value. So you can hand it over like a text, under any name. This gives a component several open places, which are often called **slots**.",
        {
          language: "tsx",
          code: `import { useState, type ReactNode } from "react";

function Row({ label, action }: { label: ReactNode; action?: ReactNode }) {
  return (
    <p>
      {label} {action}
    </p>
  );
}

export default function App() {
  const [isPaid, setIsPaid] = useState(false);
  return (
    <div>
      <Row label="Table 4" action={<button onClick={() => setIsPaid(true)}>Pay</button>} />
      <Row label={isPaid ? <strong>Paid</strong> : "Open"} />
    </div>
  );
}`,
          shows: [
            { page: `Table 4 [Pay]
Open` },
            { after: 'Click "Pay"', page: `Table 4 [Pay]
Paid` },
          ],
        },
        "This also solves another problem. The button belongs to `App`, so it can use `setIsPaid` directly. `Row` never hears about paying. Without the slot, the function would have to travel through `Row` as one more property.",
      ],
    },
    {
      title: "Let others decide how it looks",
      content: [
        "Sometimes a component has to do the work, but somebody else knows how the result looks. Then ask for a function that gives back an element. This list takes care of the empty case and of the keys, and works for every type of item:",
        {
          language: "tsx",
          code: `import type { ReactNode } from "react";

interface ListProps<T> {
  items: T[];
  keyOf: (item: T) => string;
  whenEmpty: string;
  children: (item: T) => ReactNode;
}

function List<T>({ items, keyOf, whenEmpty, children }: ListProps<T>) {
  if (items.length === 0) return <p>{whenEmpty}</p>;
  return (
    <ul>
      {items.map((item) => (
        <li key={keyOf(item)}>{children(item)}</li>
      ))}
    </ul>
  );
}

const books = [
  { isbn: "11", title: "Rivers", pages: 210 },
  { isbn: "12", title: "Bridges", pages: 180 },
];

export default function App() {
  return (
    <div>
      <List items={books} keyOf={(book) => book.isbn} whenEmpty="No books">
        {(book) => \`\${book.title}, \${book.pages} pages\`}
      </List>
      <List items={[]} keyOf={String} whenEmpty="No magazines">
        {String}
      </List>
    </div>
  );
}`,
          shows: [
            { page: `- Rivers, 210 pages
- Bridges, 180 pages
No magazines` },
          ],
        },
        "TypeScript follows `T` through the whole component. Inside of the function, it knows that `book` has `pages`.",
      ],
    },
    {
      title: "Take everything that a button takes",
      content: [
        "Your own button should also accept `disabled`, `type`, `onClick` and all the others. Do not write them down one by one. `ComponentProps<\"button\">` is the type of all of them, and `...rest` hands them on.",
        {
          language: "tsx",
          code: `import type { ComponentProps } from "react";

interface ButtonProps extends ComponentProps<"button"> {
  look?: "strong" | "quiet";
}

function Button({ look = "quiet", ...rest }: ButtonProps) {
  return <button type="button" className={look} {...rest} />;
}

export default function App() {
  return (
    <p>
      <Button look="strong">Save</Button>
      <Button look="loud">Cancel</Button>
    </p>
  );
}`,
          fails: "Type '\"loud\"' is not assignable to type '\"strong\" | \"quiet\" | undefined'.",
        },
        "The compiler finds the wrong word at once, because `look` allows only two. Change it to `\"quiet\"`, and the program works.",
        "The order in the button matters. `{...rest}` comes last, so somebody can write `type=\"submit\"` and win against our `type=\"button\"`.",
      ],
    },
  ],
  practice: ["class-name-builder"],
  quiz: [
    {
      prompt: "A `Dialog` has the properties `text`, `hasImage`, `imageAddress` and `imageBelow`, and now somebody wants a video in it. What is the best step?",
      options: [
        { text: "Give it `children`, and let the user of the dialog put in what they want", isRight: true, why: "The dialog keeps its job, which is the frame. It does not have to know about images or videos any more." },
        { text: "Add `hasVideo` and `videoAddress`", why: "That works today, and next month somebody wants a form in it. The list of properties never ends." },
        { text: "Copy it and make a `VideoDialog`", why: "Then there are two frames, and every correction has to be made twice." },
      ],
    },
    {
      prompt: "What does the page show?",
      code: {
        language: "tsx",
        text: `import type { ReactNode } from "react";

function Frame({ top, children }: { top: ReactNode; children: ReactNode }) {
  return <p>{children} {top}</p>;
}

export default function App() {
  return <Frame top="one">two</Frame>;
}`,
      },
      options: [
        { text: "one two", why: "The name `top` does not decide where something stands. `Frame` puts the children first." },
        { text: "two one", isRight: true, why: "`Frame` shows its children first and then `top`." },
        { text: "two", why: "`Frame` uses both, so both appear." },
      ],
    },
    {
      prompt: "Why does `{...rest}` stand after `type=\"button\"`?",
      options: [
        { text: "JSX does not allow it in front", why: "It is allowed at every place. Only the result is different." },
        { text: "It makes the button faster", why: "The order has nothing to do with speed." },
        { text: "So that a `type` in `rest` wins against the default one", isRight: true, why: "When a property is there twice, the later one counts." },
      ],
    },
  ],
};

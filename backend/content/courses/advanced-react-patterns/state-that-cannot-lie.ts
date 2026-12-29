import type { Lesson } from "../course.ts";

export const stateThatCannotLie: Lesson = {
  slug: "state-that-cannot-lie",
  title: "State that cannot lie",
  summary: "Keep less in the state, so that two parts of it can never say different things.",
  sections: [
    {
      title: "Calculate, do not store",
      content: [
        "Every value in the state has to be kept right, by you, in every click handler. So the best state is a small one. If you can calculate something from what is there already, do not store it.",
        {
          language: "tsx",
          code: `import { useState } from "react";

const prices = { Tea: 40, Cake: 90 };
type Name = keyof typeof prices;

export default function App() {
  const [order, setOrder] = useState<Name[]>([]);

  // Not in the state: they follow from the order.
  const total = order.reduce((sum, name) => sum + prices[name], 0);
  const isFreeDelivery = total >= 200;

  return (
    <div>
      <button onClick={() => setOrder([...order, "Tea"])}>Add tea</button>
      <button onClick={() => setOrder([...order, "Cake"])}>Add cake</button>
      <p>Things: {order.length}, price: {total} taka</p>
      <p>{isFreeDelivery ? "Free delivery" : \`\${200 - total} taka more for free delivery\`}</p>
    </div>
  );
}`,
          shows: [
            { page: `[Add tea] [Add cake]
Things: 0, price: 0 taka
200 taka more for free delivery` },
            { after: 'Click "Add cake"', page: `[Add tea] [Add cake]
Things: 1, price: 90 taka
110 taka more for free delivery` },
            { after: 'Click "Add cake"', page: `[Add tea] [Add cake]
Things: 2, price: 180 taka
20 taka more for free delivery` },
            { after: 'Click "Add tea"', page: `[Add tea] [Add cake]
Things: 3, price: 220 taka
Free delivery` },
          ],
        },
        "The total can never be wrong here. A version with `setTotal` in both handlers works too, until somebody adds a third button and forgets it.",
        "The same is true for effects. `useEffect(() => setTotal(...), [order])` is a detour: React shows the page with the old total first, and then a second time with the new one.",
      ],
    },
    {
      title: "One word instead of three switches",
      content: [
        "`isLoading`, `hasError` and `data` look harmless. But three switches have eight positions, and most of them make no sense. What should the page show when it is loading and has an error too?",
        "Say what can really happen. A union of objects has one word for each situation, and each situation has only the data that belongs to it:",
        {
          language: "tsx",
          code: `import { useState } from "react";

type Upload =
  | { status: "waiting" }
  | { status: "sending"; percent: number }
  | { status: "failed"; reason: string };

function describe(upload: Upload) {
  switch (upload.status) {
    case "waiting":
      return "Choose a file";
    case "sending":
      return \`\${upload.percent} percent sent\`;
    case "failed":
      return \`Not sent: \${upload.reason}\`;
  }
}

export default function App() {
  const [upload, setUpload] = useState<Upload>({ status: "waiting" });
  return (
    <div>
      <p>{describe(upload)}</p>
      <button onClick={() => setUpload({ status: "sending", percent: 30 })}>Send</button>
      <button onClick={() => setUpload({ status: "failed", reason: "no connection" })}>Pull the plug</button>
    </div>
  );
}`,
          shows: [
            { page: `Choose a file
[Send] [Pull the plug]` },
            { after: 'Click "Send"', page: `30 percent sent
[Send] [Pull the plug]` },
            { after: 'Click "Pull the plug"', page: `Not sent: no connection
[Send] [Pull the plug]` },
          ],
        },
        "A failed upload with a percentage cannot exist any more. The compiler refuses it, and nobody has to test for it.",
      ],
    },
    {
      title: "All changes in one place",
      content: [
        "When many buttons change the same state, move the changes into one function: a **reducer**. It gets the state and an action, and gives back the next state. The buttons only say what has happened.",
        {
          language: "tsx",
          code: `import { useReducer } from "react";

interface Seats {
  free: number;
  waiting: number;
}
type Action = { type: "book" } | { type: "cancel" };

function change({ free, waiting }: Seats, action: Action): Seats {
  switch (action.type) {
    case "book":
      return free > 0 ? { free: free - 1, waiting } : { free, waiting: waiting + 1 };
    case "cancel":
      // Whoever waits gets the seat at once.
      return waiting > 0 ? { free, waiting: waiting - 1 } : { free: free + 1, waiting };
  }
}

export default function App() {
  const [{ free, waiting }, dispatch] = useReducer(change, { free: 1, waiting: 0 });
  return (
    <div>
      <p>{free} free, {waiting} waiting</p>
      <button onClick={() => dispatch({ type: "book" })}>Book</button>
      <button onClick={() => dispatch({ type: "cancel" })}>Cancel</button>
    </div>
  );
}`,
          shows: [
            { page: `1 free, 0 waiting
[Book] [Cancel]` },
            { after: 'Click "Book"', page: `0 free, 0 waiting
[Book] [Cancel]` },
            { after: 'Click "Book"', page: `0 free, 1 waiting
[Book] [Cancel]` },
            { after: 'Click "Cancel"', page: `0 free, 0 waiting
[Book] [Cancel]` },
          ],
        },
        "`change` knows nothing about React. You can test all rules with plain function calls, without a page. It must not change the old state, and it must not do anything else, like sending a request.",
      ],
    },
    {
      title: "Start again with a key",
      content: [
        "State belongs to a place on the page. If you show another person at the same place, React keeps the state of the field, and the note for Anika suddenly stands next to Rafi. A `key` says that this is a different one, and React begins with a fresh state.",
        {
          language: "tsx",
          code: `import { useState } from "react";

function Note({ person }: { person: string }) {
  const [text, setText] = useState("");
  return (
    <label>
      Note for {person} <input value={text} onChange={(event) => setText(event.target.value)} />
    </label>
  );
}

export default function App() {
  const [person, setPerson] = useState("Anika");
  return (
    <div>
      <p><Note key={person} person={person} /></p>
      <button onClick={() => setPerson("Rafi")}>Next person</button>
    </div>
  );
}`,
          shows: [
            { page: `Note for Anika []
[Next person]` },
            { after: 'Type "call back" into "Note for Anika"', page: `Note for Anika [call back]
[Next person]` },
            { after: 'Click "Next person"', page: `Note for Rafi []
[Next person]` },
          ],
        },
        "Without the `key`, \"call back\" would still be there. You could repair this with an effect that empties the field. The key is shorter, and it also covers all other state inside.",
      ],
    },
  ],
  practice: ["undo-and-redo-state"],
  quiz: [
    {
      prompt: "`firstName` and `lastName` are in the state. The page also needs the full name. Where does it come from?",
      options: [
        { text: "From a third state that both handlers update", why: "Then every handler has to remember it, and one of them will forget it some day." },
        { text: "From an effect that watches both names", why: "It works, but React has to show the page twice, and the first time with an old name." },
        { text: "Calculate it while the component runs", isRight: true, why: "It follows from the other two, so it can never be out of date." },
      ],
    },
    {
      prompt: "What does the page show after two clicks on \"Next\"?",
      code: {
        language: "tsx",
        after: ['Click "Next"', 'Click "Next"'],
        text: `import { useReducer } from "react";

type Light = "red" | "green" | "yellow";
const following: Record<Light, Light> = { red: "green", green: "yellow", yellow: "red" };

export default function App() {
  const [light, next] = useReducer((now: Light) => following[now], "green");
  return (
    <div>
      <p>{light}</p>
      <button onClick={next}>Next</button>
    </div>
  );
}`,
      },
      options: [
        { text: "yellow", why: "That is the light after one click." },
        { text: "red", isRight: true, why: "It begins with green. The first click gives yellow and the second one red." },
        { text: "green", why: "The third click would bring it back to green." },
      ],
    },
    {
      prompt: "Why is `{ status: \"failed\"; reason: string }` better than `hasError` and `reason` next to each other?",
      options: [
        { text: "A reason without an error, or an error without a reason, cannot exist", isRight: true, why: "The type allows only the combinations that make sense." },
        { text: "It needs less memory", why: "The difference is far too small to matter. It is about mistakes." },
        { text: "React can show it faster", why: "React does not care about the shape of your state." },
      ],
    },
  ],
};

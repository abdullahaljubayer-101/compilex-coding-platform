import type { Lesson } from "../course.ts";

export const yourOwnHooks: Lesson = {
  slug: "your-own-hooks",
  title: "Your own hooks",
  summary: "Take logic out of a component, give it a name, and use it again.",
  sections: [
    {
      title: "A function that uses hooks",
      content: [
        "Components share how something looks. **Custom hooks** share how something works. A custom hook is a normal function that calls other hooks. Its name begins with `use`, so that everybody, also the linter, knows which rules apply to it.",
        {
          language: "tsx",
          code: `import { useState } from "react";

function useCounter(start: number, step = 1) {
  const [count, setCount] = useState(start);
  return {
    count,
    more: () => setCount((current) => current + step),
    reset: () => setCount(start),
  };
}

export default function App() {
  const cups = useCounter(1);
  const grams = useCounter(100, 50);
  return (
    <div>
      <p>{cups.count} cups <button onClick={cups.more}>Another cup</button></p>
      <p>{grams.count} grams <button onClick={grams.more}>More sugar</button></p>
      <button onClick={grams.reset}>Reset sugar</button>
    </div>
  );
}`,
          shows: [
            { page: `1 cups [Another cup]
100 grams [More sugar]
[Reset sugar]` },
            { after: 'Click "Another cup"', page: `2 cups [Another cup]
100 grams [More sugar]
[Reset sugar]` },
            { after: 'Click "More sugar"', page: `2 cups [Another cup]
150 grams [More sugar]
[Reset sugar]` },
            { after: 'Click "Reset sugar"', page: `2 cups [Another cup]
100 grams [More sugar]
[Reset sugar]` },
          ],
        },
        "Look at the first click: only the cups have changed. Each call of a hook has a state of its own. A hook shares the logic, not the data.",
        "`setCount((current) => current + step)` gets the newest value from React. With `setCount(count + step)`, two calls in the same click would count only once.",
      ],
    },
    {
      title: "Hide an effect",
      content: [
        "Hooks are most useful when there is an effect to hide. This one waits until somebody stops typing. A search can use it, so it does not ask the server for every letter.",
        {
          language: "tsx",
          code: `import { useEffect, useState } from "react";

function useSettled<T>(value: T, milliseconds: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), milliseconds);
    return () => clearTimeout(timer);
  }, [value, milliseconds]);
  return settled;
}

export default function App() {
  const [text, setText] = useState("");
  const wanted = useSettled(text, 500);
  return (
    <div>
      <label>
        Search <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <p>{wanted === "" ? "Nothing to search yet" : \`Searching for \${wanted}\`}</p>
    </div>
  );
}`,
          shows: [
            { page: `Search []
Nothing to search yet` },
            { after: 'Type "tea" into "Search"', page: `Search [tea]
Nothing to search yet` },
            { after: "Wait a moment", page: `Search [tea]
Searching for tea` },
          ],
        },
        "The function that the effect gives back is the important part. React calls it before the effect runs again, and when the component goes away. So each new letter stops the timer of the letter before.",
        "In `App`, nobody has to know about timers. One line says what happens, and you can test the hook alone.",
      ],
    },
    {
      title: "The rules",
      content: [
        "React knows your hooks only by the order in which you call them. That is why there are two rules:",
        "- Call hooks at the top of a component or of another hook, never in a condition, a loop or a function inside",
        "- Call them only from components and from other hooks",
        "Put the condition into the hook instead of around it. This one can be switched off:",
        {
          language: "tsx",
          code: `import { useEffect, useState } from "react";

function useSeconds(isRunning: boolean) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => setSeconds((current) => current + 1), 1000);
    return () => clearInterval(timer);
  }, [isRunning]);
  return seconds;
}

export default function App() {
  const [isRunning, setIsRunning] = useState(false);
  const seconds = useSeconds(isRunning);
  return (
    <p>
      {seconds} s, {isRunning ? "running" : "stopped"}
      <button onClick={() => setIsRunning(!isRunning)}>{isRunning ? "Stop" : "Start"}</button>
    </p>
  );
}`,
          shows: [
            { page: "0 s, stopped [Start]" },
            { after: 'Click "Start"', page: "0 s, running [Stop]" },
            { after: 'Click "Stop"', page: "0 s, stopped [Start]" },
          ],
        },
        "The official lint plugin, `eslint-plugin-react-hooks`, finds most mistakes with these rules. Turn it on in every React project.",
      ],
    },
    {
      title: "When not to write one",
      content: [
        "Not every function in a component file is a hook. If it calls no hook, give it a normal name. `sortByPrice(items)` can be used everywhere, also in a condition. `useSortedItems(items)` cannot.",
        "And do not hide everything. A hook with the name `useProductPage` that gives back 14 values only moves the mess into another file. A good hook does one thing, and you can guess from its name what comes back.",
      ],
    },
  ],
  quiz: [
    {
      prompt: "Two components call `useCounter(0)`. One of them counts up to 3. What does the other one show?",
      options: [
        { text: "3, because both use the same hook", why: "They share the code of the hook. Each call gets a state of its own." },
        { text: "0, because each call has its own state", isRight: true, why: "To share the value itself, keep it in a parent, or in a context." },
        { text: "Nothing, because a hook can be used only once", why: "You can use it as often as you like. That is what it is made for." },
      ],
    },
    {
      prompt: "What is on the page after a click on \"Add\"?",
      code: {
        language: "tsx",
        after: ['Click "Add"'],
        text: `import { useState } from "react";

function useList(start: string[]) {
  const [items, setItems] = useState(start);
  const add = (item: string) => setItems((current) => [item, ...current]);
  return { items, add };
}

export default function App() {
  const { items, add } = useList(["tea"]);
  return (
    <div>
      <p>{items.join(" and ")}</p>
      <button onClick={() => add("milk")}>Add</button>
    </div>
  );
}`,
      },
      options: [
        { text: "tea and milk", why: "The new item is put in front of the others: `[item, ...current]`." },
        { text: "tea", why: "`setItems` makes React show the component again, with the new list." },
        { text: "milk and tea", isRight: true, why: "The hook puts the new item first and keeps the others behind it." },
      ],
    },
    {
      prompt: "What is wrong with `if (isOpen) { useEffect(...) }`?",
      options: [
        { text: "The order of the hooks can change from one time to the next", isRight: true, why: "React knows hooks only by their order. Put the condition into the effect." },
        { text: "Effects cannot use conditions", why: "Inside of the effect, an `if` is fine. It must not stand around the hook." },
        { text: "Nothing, as long as `isOpen` is a boolean", why: "The type does not matter. The hook is called one time and not called another time." },
      ],
    },
  ],
};

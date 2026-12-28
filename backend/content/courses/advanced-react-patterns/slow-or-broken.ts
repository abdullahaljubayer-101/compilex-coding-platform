import type { Lesson } from "../course.ts";

export const slowOrBroken: Lesson = {
  slug: "slow-or-broken",
  title: "When something is slow or breaks",
  summary: "See which components run again, skip the work that is not needed, and keep one mistake from taking down the page.",
  sections: [
    {
      title: "Who runs again?",
      content: [
        "When the state of a component changes, React calls this component again, and normally all components in it too, whether their properties have changed or not. Here, every row writes into the console when it runs:",
        {
          language: "tsx",
          code: `import { useState } from "react";

function Row({ name }: { name: string }) {
  console.log(\`Row \${name}\`);
  return <li>{name}</li>;
}

export default function App() {
  const [clicks, setClicks] = useState(0);
  return (
    <div>
      <button onClick={() => setClicks(clicks + 1)}>Clicked {clicks} times</button>
      <ul>
        <Row name="tea" />
        <Row name="milk" />
      </ul>
    </div>
  );
}`,
          shows: [
            { page: `[Clicked 0 times]
- tea
- milk`, prints: `Row tea
Row milk` },
            { after: 'Click "Clicked 0 times"', page: `[Clicked 1 times]
- tea
- milk`, prints: `Row tea
Row milk` },
          ],
        },
        "Both rows ran again, although nothing about them has changed. Most of the time, this is fine. Running a component is not the same as changing the page: React compares the results, and touches only what is different. So measure before you change something. The React DevTools show how long each component takes.",
      ],
    },
    {
      title: "Skip what has not changed",
      content: [
        "If a component is slow and often gets the same properties, wrap it in `memo`. React then compares the properties, and uses the last result when they are all the same.",
        {
          language: "tsx",
          code: `import { memo, useState } from "react";

const Row = memo(function Row({ name, isChosen }: { name: string; isChosen: boolean }) {
  console.log(\`Row \${name}\`);
  return <li>{name}{isChosen && ", chosen"}</li>;
});

export default function App() {
  const [chosen, setChosen] = useState("tea");
  return (
    <div>
      <button onClick={() => setChosen("milk")}>Choose milk</button>
      <ul>
        {["tea", "milk", "sugar"].map((name) => (
          <Row key={name} name={name} isChosen={name === chosen} />
        ))}
      </ul>
    </div>
  );
}`,
          shows: [
            { page: `[Choose milk]
- tea, chosen
- milk
- sugar`, prints: `Row tea
Row milk
Row sugar` },
            { after: 'Click "Choose milk"', page: `[Choose milk]
- tea
- milk, chosen
- sugar`, prints: `Row tea
Row milk` },
          ],
        },
        "The row with sugar did not run again. Note that each row gets `isChosen` and not the whole `chosen`. Otherwise the property would be new for all of them.",
        "The comparison is a simple one. An object, a list or a function that you write directly in the JSX is a new one every time, and then `memo` never helps. `useMemo` and `useCallback` keep the old one.",
        "This is boring work, and there is a tool for it. The **React Compiler** adds such things by itself when your project is built. It is stable since October 2025, but you have to install it. With it, you rarely need to write `memo`, `useMemo` or `useCallback` by hand.",
      ],
    },
    {
      title: "Keep the damage small",
      content: [
        "When a component throws an error while it runs, React removes the whole page. An **error boundary** stops this. It shows something else in place of the broken part, and the rest stays.",
        {
          language: "tsx",
          code: `import { Component, type ReactNode } from "react";

class ErrorBoundary extends Component<{ instead: ReactNode; children: ReactNode }> {
  state = { isBroken: false };

  static getDerivedStateFromError() {
    return { isBroken: true };
  }

  render() {
    return this.state.isBroken ? this.props.instead : this.props.children;
  }
}

function Weather({ report }: { report: { degrees: number } | null }) {
  if (!report) throw new Error("No report");
  return <p>{report.degrees} degrees</p>;
}

export default function App() {
  return (
    <main>
      <h1>Today</h1>
      <ErrorBoundary instead={<p>The weather is not available right now.</p>}>
        <Weather report={null} />
      </ErrorBoundary>
      <p>Two meetings</p>
    </main>
  );
}`,
          shows: [
            { page: `Today
The weather is not available right now.
Two meetings` },
          ],
        },
        "This is the one place where you still need a class. React has no way to write an error boundary as a function. You write it once, or take the small package `react-error-boundary`.",
        "Put boundaries around parts that can live without each other. And know what they do not catch: errors in a click handler, or in a timer. There you need `try` and `catch`.",
      ],
    },
    {
      title: "Wait in style",
      content: [
        "`Suspense` does the same for waiting. While something below it is not ready, it shows the `fallback`. The hook `use` reads the result of a promise, and lets the component wait for it.",
        {
          language: "tsx",
          code: `import { Suspense, use } from "react";

const menu = new Promise<string[]>((resolve) => {
  setTimeout(() => resolve(["Soup", "Rice"]), 300);
});

function Menu() {
  return <p>{use(menu).join(", ")}</p>;
}

export default function App() {
  return (
    <div>
      <h1>Lunch</h1>
      <Suspense fallback={<p>Loading the menu</p>}>
        <Menu />
      </Suspense>
    </div>
  );
}`,
          shows: [
            { page: `Lunch
Loading the menu` },
            { after: "Wait a moment", page: `Lunch
Soup, Rice` },
          ],
        },
        "The promise is made outside of the component. If `Menu` made a new one each time it runs, it would never finish waiting. In a real app, a library or a framework keeps such promises for you.",
        "`lazy` works with the same `fallback`. It loads the code of a component only when somebody needs it. The lessons and the visualizer of CompileX are loaded in this way.",
      ],
    },
  ],
  practice: ["virtual-list-window"],
  quiz: [
    {
      prompt: "`<Chart options={{ color: \"red\" }} />` is wrapped in `memo` and still runs every time. Why?",
      options: [
        { text: "`memo` does not work with objects at all", why: "It does, as long as it is the same object as before." },
        { text: "The object is a new one each time, so the property counts as changed", isRight: true, why: "Two objects with the same content are still two objects. Move it out of the component, or keep it with `useMemo`." },
        { text: "`memo` works only once", why: "It compares each time with the properties from the time before." },
      ],
    },
    {
      prompt: "What does the page show?",
      code: {
        language: "tsx",
        text: `import { Component, type ReactNode } from "react";

class Safe extends Component<{ children: ReactNode }> {
  state = { isBroken: false };
  static getDerivedStateFromError = () => ({ isBroken: true });
  render = () => (this.state.isBroken ? "sorry" : this.props.children);
}

function Price({ value }: { value?: number }) {
  return <>{value!.toFixed(1)} taka</>;
}

export default function App() {
  return (
    <p>
      <Safe><Price value={5} /></Safe>, <Safe><Price /></Safe>
    </p>
  );
}`,
      },
      options: [
        { text: "5.0 taka, sorry", isRight: true, why: "The second price throws an error, because there is no value. Only its own boundary shows something else." },
        { text: "sorry, sorry", why: "Each price has a boundary of its own, so the first one is not touched." },
        { text: "5.0 taka,", why: "The boundary shows its text in place of the broken part." },
      ],
    },
    {
      prompt: "An error happens in a click handler. What does the error boundary above it do?",
      options: [
        { text: "It shows its replacement", why: "That happens only for errors while components run." },
        { text: "It calls the handler again", why: "A boundary never repeats anything by itself." },
        { text: "Nothing, so you need `try` and `catch` in the handler", isRight: true, why: "Boundaries catch errors while components run, and not in handlers or timers." },
      ],
    },
  ],
};

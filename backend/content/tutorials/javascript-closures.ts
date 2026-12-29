import type { Tutorial } from "./tutorial.ts";

export const javascriptClosures: Tutorial = {
  slug: "javascript-closures",
  title: "Understanding JavaScript Closures",
  summary: "Why a function remembers the variables around it, and what that is good for.",
  tags: ["JavaScript"],
  result: "A file with three small tools that you can use in every project, and tests that prove that they work.",
  writtenIn: "December 2026",
  versions: [{ name: "Node.js", version: "26" }],
  needs: ["Node.js 26. Version 24 works too.", "An editor and a terminal.", "Some JavaScript: variables, functions and loops."],
  sections: [
    {
      title: "1. A function that remembers",
      content: [
        "Make a folder for this tutorial:",
        { language: "shell", code: "mkdir closures\ncd closures" },
        "Then write a first program. It hands out numbers, like the machine in a post office:",
        {
          file: "tickets.mjs",
          language: "javascript",
          code: `function makeCounter() {
  let count = 0;
  return () => {
    count += 1;
    return count;
  };
}

const next = makeCounter();
console.log(next(), next(), next());

const other = makeCounter();
console.log(other());
console.log(next());`,
        },
        { language: "shell", code: "node tickets.mjs", prints: "1 2 3\n1\n4" },
        "Look at `count`. It belongs to `makeCounter`, and `makeCounter` has ended long before the first ticket. Normally, the variables of a function are gone when it ends. This one is still there, because the inner function uses it.",
        "A function together with the variables around it is called a **closure**. You do not have to ask for it. Every function in JavaScript is made this way.",
        "Each call of `makeCounter` makes a new `count`. So `next` and `other` count for themselves, and neither of them can disturb the other one.",
      ],
    },
    {
      title: "2. It keeps the variable, not a copy",
      content: [
        "What does this program print, 10 or 12? Decide before you read on:",
        {
          language: "javascript",
          code: `let price = 10;
const label = () => \`It costs \${price}\`;

price = 12;
console.log(label());`,
          prints: "It costs 12",
        },
        "The function did not write down the 10. It holds on to the variable itself, and looks at it when it runs. Whoever changes the variable later also changes what the function sees.",
      ],
    },
    {
      title: "3. A common mistake with loops",
      content: [
        "This explains why loops can surprise you. Both loops put three functions into a list:",
        {
          language: "javascript",
          code: `const withVar = [];
for (var i = 0; i < 3; i += 1) withVar.push(() => i);

const withLet = [];
for (let j = 0; j < 3; j += 1) withLet.push(() => j);

console.log(withVar.map((read) => read()));
console.log(withLet.map((read) => read()));`,
          prints: "[ 3, 3, 3 ]\n[ 0, 1, 2 ]",
        },
        "`var` makes one single `i` for the whole loop. All three functions hold on to the same variable, and at the end of the loop it is 3.",
        "`let` makes a new `j` for each round. So each function has its own. That is one good reason to write `let` and `const`, and never `var`.",
      ],
    },
    {
      title: "4. Keep something private",
      content: [
        "Nobody outside can reach a variable that only lives in a closure. So you can decide what is allowed:",
        {
          language: "javascript",
          code: `function makePiggyBank() {
  let saved = 0;
  return {
    add(amount) {
      if (amount <= 0) throw new Error("Only coins, please");
      saved += amount;
    },
    total: () => saved,
  };
}

const bank = makePiggyBank();
bank.add(20);
bank.add(5);
bank.saved = 1000;
console.log(bank.total());`,
          prints: "25",
        },
        "The line `bank.saved = 1000` gives the object a new property. The real `saved` never hears of it. The only way to change it is `add`, and `add` says no to a wrong amount.",
      ],
    },
    {
      title: "5. Build three tools",
      content: [
        "Now you know enough for something useful. Each of these functions takes some work, and gives back a function that remembers something about it:",
        {
          file: "tools.mjs",
          language: "javascript",
          code: `/** Does the work at the first call, and gives the same result ever after. */
export function once(work) {
  let isDone = false;
  let result;
  return () => {
    if (!isDone) {
      result = work();
      isDone = true;
    }
    return result;
  };
}

/** Works out each answer only one time. */
export function remember(work) {
  const answers = new Map();
  return (question) => {
    if (!answers.has(question)) answers.set(question, work(question));
    return answers.get(question);
  };
}

/** Waits until the calls stop, and then does the work with the last value. */
export function afterPause(work, milliseconds) {
  let timer;
  return (value) => {
    clearTimeout(timer);
    timer = setTimeout(() => work(value), milliseconds);
  };
}`,
        },
        "Find the closure in each of them:",
        "- `once` remembers if the work is done, and what came out. Use it for something that must happen a single time, like opening a connection.",
        "- `remember` keeps all answers so far. Use it when the work is slow and the same question always has the same answer.",
        "- `afterPause` remembers the timer. Each call stops the timer of the call before. Use it for a search field, so you do not search again after every letter. Many people call this **debounce**.",
        "Try them:",
        {
          file: "try.mjs",
          language: "javascript",
          code: `import { afterPause, once, remember } from "./tools.mjs";

const connect = once(() => {
  console.log("Connecting");
  return "connection 1";
});
console.log(connect(), connect());

const square = remember((number) => {
  console.log(\`Working out \${number}\`);
  return number * number;
});
console.log(square(12), square(12));

const search = afterPause((text) => console.log(\`Searching for \${text}\`), 300);
for (const text of ["r", "ri", "riv", "river"]) search(text);`,
        },
        { language: "shell", code: "node try.mjs", prints: "Connecting\nconnection 1 connection 1\nWorking out 12\n144 144\nSearching for river" },
        "Every message stands there one time, although each function was called several times.",
      ],
    },
    {
      title: "6. Prove that they work",
      content: [
        "You have seen it once. A test sees it again after every change. Node.js brings everything that you need for it:",
        {
          file: "tools.test.mjs",
          language: "javascript",
          code: `import assert from "node:assert/strict";
import { test } from "node:test";
import { afterPause, once, remember } from "./tools.mjs";

test("once does the work a single time", (t) => {
  const work = t.mock.fn(() => "result");
  const run = once(work);
  assert.equal(run(), "result");
  assert.equal(run(), "result");
  assert.equal(work.mock.callCount(), 1);
});

test("remember works out each answer one time", (t) => {
  const work = t.mock.fn((text) => text.length);
  const lengthOf = remember(work);
  assert.deepEqual(["tea", "tea", "coffee"].map(lengthOf), [3, 3, 6]);
  assert.equal(work.mock.callCount(), 2);
});

test("afterPause waits for the end, and takes the last value", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const seen = [];
  const search = afterPause((text) => seen.push(text), 300);
  search("ri");
  t.mock.timers.tick(200);
  search("river");
  t.mock.timers.tick(299);
  assert.deepEqual(seen, []);
  t.mock.timers.tick(1);
  assert.deepEqual(seen, ["river"]);
});`,
        },
        "`t.mock.fn` makes a function that counts its calls. `t.mock.timers` takes the place of the real clock, so the test does not have to wait.",
        { language: "shell", code: "node --test", prints: "ℹ tests 3\nℹ suites 0\nℹ pass 3\nℹ fail 0" },
        "Now break something on purpose: take the line with `clearTimeout` out of `tools.mjs` and run the tests again. The third one fails, because the search now also starts for `ri`. Then put the line back.",
      ],
    },
    {
      title: "7. What it costs",
      content: [
        "A closure keeps its variables in memory for as long as somebody can still call it. Mostly these are a few numbers and nobody notices. But `remember` never throws an answer away. If there are millions of different questions, its map grows and grows.",
        "So use it where the number of questions is small, or keep only the newest answers. That is a problem of its own, and you can solve it here.",
        "Some ideas for going on:",
        "- change `once` so that it hands its first arguments on to the work",
        "- write `atMost(work, times)`, which does nothing after the given number of calls",
        "- look for closures in code that you know: every click handler that uses a variable from outside is one",
      ],
    },
  ],
  practice: ["recent-items-cache"],
};

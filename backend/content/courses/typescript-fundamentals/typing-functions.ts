import type { Lesson } from "../course.ts";

export const typingFunctions: Lesson = {
  slug: "typing-functions",
  title: "Typing functions",
  summary: "Say what a function gets and what it gives back, also for functions that you hand to others.",
  sections: [
    {
      title: "What goes in, what comes out",
      content: [
        "A function is like a small contract. The types of its parameters say what it needs. The type after the brackets says what it gives back.",
        {
          language: "typescript",
          code: `function total(price: number, pieces: number): number {
  return price * pieces;
}

console.log(total(40, 3));`,
          prints: "120",
        },
        "The compiler checks both sides: whoever calls the function, and the function itself. It also counts the values:",
        {
          language: "typescript",
          code: `function total(price: number, pieces: number): number {
  return price * pieces;
}

console.log(total(40));`,
          fails: "Expected 2 arguments, but got 1.",
        },
        "TypeScript could find the type of the result alone. Writing it is still useful for bigger functions. When you forget a `return` or give back the wrong thing, the error then appears inside the function, where the mistake is.",
      ],
    },
    {
      title: "Parameters that you can leave out",
      content: [
        "A question mark makes a parameter optional, as with the fields of an object. A default value does the same and says what to use instead. Both come after the parameters that are needed.",
        {
          language: "typescript",
          code: `function greet(name: string, word = "Hello", mark?: string) {
  return word + ", " + name + (mark ?? ".");
}

console.log(greet("Sadia"));
console.log(greet("Sadia", "Welcome"));
console.log(greet("Sadia", "Welcome", "!"));`,
          prints: `Hello, Sadia.
Welcome, Sadia.
Welcome, Sadia!`,
        },
        "`word` needs no annotation, because its default value shows that it is a `string`.",
      ],
    },
    {
      title: "Functions that give nothing back",
      content: [
        "Some functions only do something, for example print a line. Their result has the type `void`. It tells the reader that there is no value to use.",
        {
          language: "typescript",
          code: `function log(message: string): void {
  console.log("[app] " + message);
}

log("started");`,
          prints: "[app] started",
        },
        "A function that works in the background gives back a promise. Its type names what comes out in the end: an `async` function that finds a number has the type `Promise<number>`.",
      ],
    },
    {
      title: "Hand over a function",
      content: [
        "In JavaScript you often pass a function to another one, like with `map` or `filter`. The type of a function looks like an arrow: the parameters on the left, the result on the right.",
        {
          language: "typescript",
          code: `type Rule = (value: number) => boolean;

function countIf(values: number[], rule: Rule): number {
  let count = 0;
  for (const value of values) {
    if (rule(value)) count += 1;
  }
  return count;
}

console.log(countIf([4, 11, 20], (value) => value > 10));
console.log(countIf([4, 11, 20], (value) => value % 2 === 0));`,
          prints: `2
2`,
        },
        "Look at the arrow functions in the last two lines. Nobody wrote a type for `value`. TypeScript knows it from `Rule`, because it knows what `countIf` expects. A function that does not fit is refused:",
        {
          language: "typescript",
          code: `type Rule = (value: number) => boolean;

const isShort: Rule = (value) => value.length < 5;`,
          fails: "Property 'length' does not exist on type 'number'.",
        },
      ],
    },
  ],
  quiz: [
    {
      prompt: "What does this program print?",
      code: {
        language: "typescript",
        text: `function ticket(price: number, discount = 10): number {
  return price - discount;
}

console.log(ticket(50) + ticket(50, 0));`,
      },
      options: [
        { text: "80", why: "The second call brings its own discount of 0, so it gives 50 and not 40." },
        { text: "100", why: "The first call has no second value, so the default discount of 10 is used." },
        { text: "90", isRight: true, why: "The first call uses the default value and gives 40, the second one gives 50." },
      ],
    },
    {
      prompt: "Which type fits a function that gets a text and gives back a number?",
      options: [
        { text: "`(text: string) => number`", isRight: true, why: "The parameters stand on the left of the arrow, the result on the right." },
        { text: "`(text: number) => string`", why: "This one gets a number and gives back a text, so it is the wrong way round." },
        { text: "`string | number`", why: "This is a value that is a text or a number, not a function." },
      ],
    },
    {
      prompt: "What does `void` say as the result of a function?",
      options: [
        { text: "The function gives back an empty text", why: "An empty text would be a `string`." },
        { text: "There is no result that you should use", isRight: true, why: "The function only does something, for example print or save." },
        { text: "The function can give back anything", why: "That would be `unknown` or `any`." },
      ],
    },
  ],
};

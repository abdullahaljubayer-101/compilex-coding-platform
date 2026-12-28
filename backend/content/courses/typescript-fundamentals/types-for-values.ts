import type { Lesson } from "../course.ts";

export const typesForValues: Lesson = {
  slug: "types-for-values",
  title: "Types for values",
  summary: "See what TypeScript adds to JavaScript, and when you need to write a type yourself.",
  sections: [
    {
      title: "JavaScript with a second pair of eyes",
      content: [
        "TypeScript is JavaScript plus **types**. A type says what kind of value something is. The compiler reads your code before it runs, compares the types and tells you about mistakes. This course expects that you know a little JavaScript.",
        "In plain JavaScript, this line would run and give the strange text \"52\". TypeScript stops you while you are still writing:",
        {
          language: "typescript",
          code: `let pieces: number = 5;
pieces = "5" + 2;`,
          fails: "Type 'string' is not assignable to type 'number'.",
        },
        "The part `: number` is a **type annotation**. It says that `pieces` holds a number, now and later.",
      ],
    },
    {
      title: "The first types",
      content: [
        "Three types cover most simple values:",
        "- `string` is text",
        "- `number` is every number, with or without a decimal point",
        "- `boolean` is `true` or `false`",
        "A list of values has the type of its values, followed by square brackets.",
        {
          language: "typescript",
          code: `const city: string = "Khulna";
const isOpen: boolean = true;
const scores: number[] = [7, 9, 4];

scores.push(10);
console.log(city, isOpen, scores.length);`,
          prints: "Khulna true 4",
        },
        "`const` protects only the name: it cannot get another value. The list itself may still change, as long as every new value is a number.",
      ],
    },
    {
      title: "Let TypeScript find the type",
      content: [
        "You do not have to write every type. When a variable gets a value at once, TypeScript knows the type from it. This is called **inference**.",
        {
          language: "typescript",
          code: `let title = "Lesson one";
title = title.toUpperCase();
console.log(title);

const lengths = ["tea", "milk"].map((word) => word.length);
console.log(lengths);`,
          prints: `LESSON ONE
[ 3, 4 ]`,
        },
        "Nobody wrote a type here, and still everything is checked. `title` is a `string`, `word` is a `string`, and `lengths` is a `number[]`. A mistake is found just as well:",
        {
          language: "typescript",
          code: `let title = "Lesson one";
title = 1;`,
          fails: "Type 'number' is not assignable to type 'string'.",
        },
        "A good habit: write types where your code gets values from others, like the parameters of a function. Leave them out where the value stands right beside the name.",
      ],
    },
    {
      title: "Types are gone when the program runs",
      content: [
        "The compiler checks the types and then removes them. What runs in the browser or on a server is plain JavaScript. So types cost no time, but they also cannot check what arrives from outside while the program runs, like the answer of another server or a text from a form.",
        "There is a type that switches the checks off: `any`. It allows everything, so the compiler cannot help you any more. When you do not know what a value is, use `unknown`. Then TypeScript asks you to check the value before you use it. You will see how in the third lesson.",
        {
          language: "typescript",
          code: `const answer: unknown = JSON.parse("42");
console.log(answer + 1);`,
          fails: "'answer' is of type 'unknown'.",
        },
      ],
    },
  ],
  quiz: [
    {
      prompt: "You write `let count = 3;` without a type. What does TypeScript do with `count = \"three\";` in the next line?",
      options: [
        { text: "It allows it, because no type was written", why: "TypeScript has found the type from the value 3. The rule is the same as with `: number`." },
        { text: "It reports an error, because `count` is a number", isRight: true, why: "The first value decides the type, and a text does not fit." },
        { text: "It turns the text into a number", why: "TypeScript never changes values. It only checks the code." },
      ],
    },
    {
      prompt: "What does this program print?",
      code: {
        language: "typescript",
        text: `const names: string[] = ["Lamia", "Noah"];
names.push("Grace");
console.log(names.length);`,
      },
      options: [
        { text: "2", why: "`push` adds a third name at the end." },
        { text: "Nothing, because a const list cannot change", why: "`const` protects only the name `names`. The values inside may change." },
        { text: "3", isRight: true, why: "The list has the type `string[]`, and \"Grace\" is a string, so it is added." },
      ],
    },
    {
      prompt: "What happens to the types when the program runs?",
      options: [
        { text: "They are removed, and plain JavaScript runs", isRight: true, why: "Types are only for checking the code before it runs." },
        { text: "The browser checks each value against its type", why: "The browser never sees the types. Values from outside have to be checked by your own code." },
        { text: "They make the program a bit slower", why: "They are not there any more when the program runs, so they cost nothing." },
      ],
    },
  ],
};

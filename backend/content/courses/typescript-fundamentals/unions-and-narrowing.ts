import type { Lesson } from "../course.ts";

export const unionsAndNarrowing: Lesson = {
  slug: "unions-and-narrowing",
  title: "Unions and narrowing",
  summary: "Allow several types for one value, and let TypeScript follow your checks.",
  sections: [
    {
      title: "One or the other",
      content: [
        "Some values can have more than one type. An id may be a number or a text. A **union** says so with a vertical line, which you can read as \"or\".",
        {
          language: "typescript",
          code: `function showId(id: number | string) {
  console.log("Id: " + id);
}

showId(12);
showId("a-12");`,
          prints: `Id: 12
Id: a-12`,
        },
        "With a union, TypeScript only allows what works for **all** of its types. Text has `toUpperCase`, but a number does not:",
        {
          language: "typescript",
          code: `function showId(id: number | string) {
  console.log(id.toUpperCase());
}`,
          fails: "Property 'toUpperCase' does not exist on type 'string | number'.",
        },
      ],
    },
    {
      title: "Check first, then use",
      content: [
        "So you check which type it is. TypeScript reads your `if` and understands it. Inside the block the type is smaller. This is called **narrowing**.",
        {
          language: "typescript",
          code: `function showId(id: number | string) {
  if (typeof id === "string") {
    console.log(id.toUpperCase());
  } else {
    console.log(id.toFixed(1));
  }
}

showId("a-12");
showId(12);`,
          prints: `A-12
12.0`,
        },
        "In the first block `id` is a `string`. In the `else` only `number` is left. You did not have to say this anywhere. The check is normal JavaScript, and it also protects the program while it runs.",
        "The same works for values that may be missing. After `if (user !== undefined)`, TypeScript knows that there is a user.",
      ],
    },
    {
      title: "Only these words",
      content: [
        "A type can also be one exact value. Together with a union, you get a short list of allowed words. That is much safer than `string`, because a typing mistake is found at once.",
        {
          language: "typescript",
          code: `type Size = "small" | "medium" | "large";

function price(size: Size) {
  return size === "large" ? 90 : 60;
}

console.log(price("large"));
console.log(price("small"));`,
          prints: `90
60`,
        },
        {
          language: "typescript",
          code: `type Size = "small" | "medium" | "large";

const size: Size = "larg";`,
          fails: "Type '\"larg\"' is not assignable to type 'Size'. Did you mean '\"large\"'?",
        },
      ],
    },
    {
      title: "Objects with a label",
      content: [
        "A very useful pattern puts both ideas together. Each object has a field with a fixed word, and this word tells you which other fields there are.",
        {
          language: "typescript",
          code: `type Result =
  | { status: "ok"; items: string[] }
  | { status: "failed"; reason: string };

function describe(result: Result) {
  switch (result.status) {
    case "ok":
      return result.items.length + " items";
    case "failed":
      return "Sorry: " + result.reason;
  }
}

console.log(describe({ status: "ok", items: ["pen", "ink"] }));
console.log(describe({ status: "failed", reason: "no connection" }));`,
          prints: `2 items
Sorry: no connection`,
        },
        "You can read `reason` only after you have checked the status. So nobody can forget the case in which something went wrong. The code of CompileX uses this pattern in many places, for example for the result of your runs.",
      ],
    },
  ],
  practice: ["class-name-builder"],
  quiz: [
    {
      prompt: "`value` has the type `string | number`. What may you do with it before any check?",
      options: [
        { text: "Everything that text can do", why: "It could be a number, and a number has no `toUpperCase`, for example." },
        { text: "Nothing at all", why: "What works for both types is allowed, like printing it." },
        { text: "Only what works for text and for numbers", isRight: true, why: "TypeScript allows what is safe for every type in the union." },
      ],
    },
    {
      prompt: "What does this program print?",
      code: {
        language: "typescript",
        text: `function size(value: string | string[]) {
  if (typeof value === "string") {
    return 1;
  }
  return value.length;
}

console.log(size("tea") + size(["tea", "milk"]));`,
      },
      options: [
        { text: "3", isRight: true, why: "The text counts as 1, and the list has 2 values. Together that is 3." },
        { text: "5", why: "The text never reaches `value.length`, because the function returns 1 for it." },
        { text: "2", why: "Both calls are added, not only the second one." },
      ],
    },
    {
      prompt: "Why is `\"left\" | \"right\"` better than `string` for a direction?",
      options: [
        { text: "It needs less memory", why: "Types are gone when the program runs, so they change nothing there." },
        { text: "The compiler finds every other word, for example \"rihgt\"", isRight: true, why: "Only the two words are allowed, so a typing mistake is reported at once." },
        { text: "It turns other words into one of the two", why: "TypeScript never changes a value. It only reports what does not fit." },
      ],
    },
  ],
};

import type { Lesson } from "../course.ts";

export const generics: Lesson = {
  slug: "generics",
  title: "Generics",
  summary: "Write a function or a type once, and use it with many types without losing the checks.",
  sections: [
    {
      title: "The problem",
      content: [
        "You want a function that gives back the last value of a list. It should work for every kind of list. With `unknown` it takes everything, but it forgets what was inside:",
        {
          language: "typescript",
          code: `function last(values: unknown[]) {
  return values[values.length - 1];
}

const word = last(["tea", "milk"]);
console.log(word.toUpperCase());`,
          fails: "'word' is of type 'unknown'.",
        },
        "You put texts in, so a text must come out. The function has to say this somehow.",
      ],
    },
    {
      title: "A place for a type",
      content: [
        "A **generic** function has a place for a type. It stands between angle brackets, and `T` is the usual name. Every call fills it with a real type.",
        {
          language: "typescript",
          code: `function last<T>(values: T[]): T | undefined {
  return values[values.length - 1];
}

const word = last(["tea", "milk"]);
const number = last([3, 8, 5]);

console.log(word?.toUpperCase());
console.log(number);
console.log(last([]));`,
          prints: `MILK
5
undefined`,
        },
        "Read the first line like this: for any type `T`, the function takes a list of `T` and gives back one `T`, or `undefined` for an empty list. In the first call `T` is `string`, in the second it is `number`. TypeScript finds that out alone.",
        "You know generics already. `string[]` is a short way to write `Array<string>`, and `Promise<number>` is a promise with a number.",
      ],
    },
    {
      title: "Generic types",
      content: [
        "Your own types can have such a place too. This one describes a page of any list. You write it once and use it for people, orders or books.",
        {
          language: "typescript",
          code: `interface Page<T> {
  items: T[];
  total: number;
}

const people: Page<string> = { items: ["Amir", "Chloe"], total: 12 };
const prices: Page<number> = { items: [40, 65, 80], total: 3 };

function describe<T>(page: Page<T>) {
  return page.items.length + " of " + page.total;
}

console.log(describe(people));
console.log(describe(prices));`,
          prints: `2 of 12
3 of 3`,
        },
      ],
    },
    {
      title: "Not every type",
      content: [
        "Inside a generic function you know nothing about `T`, so you cannot use any of its fields. With `extends` you ask for something. Here, every value must have a `price`:",
        {
          language: "typescript",
          code: `function cheapest<T extends { price: number }>(items: T[]) {
  return items.reduce((best, item) => (item.price < best.price ? item : best));
}

const phone = cheapest([
  { name: "Blue One", price: 300 },
  { name: "Red Two", price: 250 },
]);
console.log(phone.name);`,
          prints: "Red Two",
        },
        "The result still has a `name`. The function did not ask for it and did not lose it. A value without a price is refused:",
        {
          language: "typescript",
          code: `function cheapest<T extends { price: number }>(items: T[]) {
  return items.reduce((best, item) => (item.price < best.price ? item : best));
}

cheapest([{ name: "Gift" }]);`,
          fails: "Object literal may only specify known properties, and 'name' does not exist in type '{ price: number; }'.",
        },
        "Do not make everything generic. When a function works with one type only, name this type. A generic is worth it when the same code is useful for several types and the result depends on what goes in.",
      ],
    },
  ],
  practice: ["paginate-a-list"],
  quiz: [
    {
      prompt: "`function first<T>(values: T[]): T | undefined`. Which type does `first([true, false])` have?",
      options: [
        { text: "`T | undefined`", why: "`T` is only the name of the place. In a call it is filled with a real type." },
        { text: "`boolean | undefined`", isRight: true, why: "The list holds booleans, so `T` is `boolean` in this call." },
        { text: "`unknown`", why: "That is what you would get without a generic. The place for the type keeps what you put in." },
      ],
    },
    {
      prompt: "What does this program print?",
      code: {
        language: "typescript",
        text: `function pair<A, B>(one: A, two: B): [B, A] {
  return [two, one];
}

const [x, y] = pair("left", 7);
console.log(x, y);`,
      },
      options: [
        { text: "7 left", isRight: true, why: "The function gives the two values back in the other order, and each one keeps its own type." },
        { text: "left 7", why: "That is the order in the call. The function returns `two` first." },
        { text: "undefined undefined", why: "The function returns a list with two values, and `x` and `y` take them." },
      ],
    },
    {
      prompt: "What does `<T extends { id: number }>` ask for?",
      options: [
        { text: "`T` must be exactly `{ id: number }`", why: "More fields are fine. Only `id` has to be there." },
        { text: "`T` gets the field `id` added to it", why: "`extends` changes nothing. It only says which types are allowed." },
        { text: "`T` may be any type that has an `id` with a number", isRight: true, why: "Other fields are allowed too, and the result keeps them." },
      ],
    },
  ],
};

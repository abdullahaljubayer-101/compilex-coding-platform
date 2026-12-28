import type { Lesson } from "../course.ts";

export const describingObjects: Lesson = {
  slug: "describing-objects",
  title: "Describing objects",
  summary: "Give the shape of an object a name, with fields that may be missing or must not change.",
  sections: [
    {
      title: "A name for a shape",
      content: [
        "Most data comes as objects. With `interface` you describe which fields an object has and which type each one has. Then you use the name like any other type.",
        {
          language: "typescript",
          code: `interface Book {
  title: string;
  pages: number;
}

const book: Book = { title: "Small Steps", pages: 180 };

function describe(item: Book) {
  return item.title + ", " + item.pages + " pages";
}

console.log(describe(book));`,
          prints: "Small Steps, 180 pages",
        },
        "You can write the same with `type Book = { title: string; pages: number };`. For objects both work. Choose one and stay with it. `type` can also give a name to other things, as you will see in the next lesson.",
      ],
    },
    {
      title: "What the compiler finds",
      content: [
        "Now a forgotten field and a wrong name are found at once. In JavaScript you would only get `undefined`, often much later and in another place.",
        {
          language: "typescript",
          code: `interface Book {
  title: string;
  pages: number;
}

const book: Book = { title: "Small Steps" };`,
          fails: "Property 'pages' is missing in type '{ title: string; }' but required in type 'Book'.",
        },
        {
          language: "typescript",
          code: `interface Book {
  title: string;
  pages: number;
}

function isLong(book: Book) {
  return book.page > 300;
}`,
          fails: "Property 'page' does not exist on type 'Book'. Did you mean 'pages'?",
        },
      ],
    },
    {
      title: "Fields that may be missing",
      content: [
        "A question mark makes a field optional. The object is fine with it and without it. Inside your code the value can then be `undefined`, and TypeScript makes sure that you think of that.",
        {
          language: "typescript",
          code: `interface Person {
  name: string;
  city?: string;
}

function label(person: Person) {
  return person.name + " from " + (person.city ?? "somewhere");
}

console.log(label({ name: "Mateo", city: "Lima" }));
console.log(label({ name: "Hana" }));`,
          prints: `Mateo from Lima
Hana from somewhere`,
        },
        "`??` gives the value on its right when the left one is `undefined` or `null`.",
      ],
    },
    {
      title: "Fields that must not change",
      content: [
        "`readonly` protects a field after the object was made. That is good for an id, or for data that several parts of a program share.",
        {
          language: "typescript",
          code: `interface Order {
  readonly id: number;
  status: string;
}

const order: Order = { id: 7, status: "new" };
order.status = "sent";
order.id = 8;`,
          fails: "Cannot assign to 'id' because it is a read-only property.",
        },
        "Objects can also hold other objects. Give each shape its own name, and even big data stays easy to read:",
        {
          language: "typescript",
          code: `interface Address {
  street: string;
  city: string;
}

interface Shop {
  name: string;
  address: Address;
  openOn: string[];
}

const shop: Shop = {
  name: "Tea Corner",
  address: { street: "Lake Road", city: "Dhaka" },
  openOn: ["Saturday", "Sunday"],
};

console.log(shop.address.city, shop.openOn.length);`,
          prints: "Dhaka 2",
        },
      ],
    },
  ],
  quiz: [
    {
      prompt: "An interface has the field `email?: string`. What does the question mark mean?",
      options: [
        { text: "The field may be missing", isRight: true, why: "Objects without `email` are fine too. When you read it, you may get `undefined`." },
        { text: "The field can have any type", why: "When it is there, it must be a string." },
        { text: "TypeScript is not sure about the type", why: "The type is clear. Only its presence is open." },
      ],
    },
    {
      prompt: "What does this program print?",
      code: {
        language: "typescript",
        text: `interface Item {
  name: string;
  discount?: number;
}

const pen: Item = { name: "pen" };
console.log(pen.discount ?? 0);`,
      },
      options: [
        { text: "undefined", why: "`pen.discount` alone would be `undefined`. The `??` replaces it." },
        { text: "0", isRight: true, why: "The field is missing, so `??` gives the value on its right." },
        { text: "pen", why: "The program reads the field `discount` and not `name`." },
      ],
    },
    {
      prompt: "`interface User { readonly id: number; name: string }`. Which line does the compiler refuse for a `user` of this type?",
      options: [
        { text: "`console.log(user.id)`", why: "Reading is always allowed. `readonly` stops only changes." },
        { text: "`user.name = \"Priya\"`", why: "`name` is a normal field, so it can change." },
        { text: "`user.id = 5`", isRight: true, why: "`id` is `readonly`, so it cannot get a new value after the object was made." },
      ],
    },
  ],
};

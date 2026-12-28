import type { Lesson } from "../course.ts";

export const sharingState: Lesson = {
  slug: "sharing-state",
  title: "Sharing state",
  summary: "Let distant components use the same value, first without and then with a context.",
  sections: [
    {
      title: "Move it up",
      content: [
        "Two components need the same value. The first answer is always the same: move the state to the closest component that stands above both. It hands the value down, together with a function that changes it.",
        {
          language: "tsx",
          code: `import { useState } from "react";

const celsiusToFahrenheit = (celsius: number) => (celsius * 9) / 5 + 32;

function Control({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <p>
      {value} C <button onClick={() => onChange(value + 5)}>Warmer</button>
    </p>
  );
}

const Display = ({ celsius }: { celsius: number }) => <p>That is {celsiusToFahrenheit(celsius)} F</p>;

export default function App() {
  const [celsius, setCelsius] = useState(20);
  return (
    <div>
      <Control value={celsius} onChange={setCelsius} />
      <Display celsius={celsius} />
    </div>
  );
}`,
          shows: [
            { page: `20 C [Warmer]
That is 68 F` },
            { after: 'Click "Warmer"', page: `25 C [Warmer]
That is 77 F` },
          ],
        },
        "There is one temperature in the program, and `App` owns it. `Control` is easy to use again and easy to test, because everything that it needs comes in through its properties.",
      ],
    },
    {
      title: "When the way gets long",
      content: [
        "Some values are needed almost everywhere: the language, the colors, the person who is signed in. Handing them through ten components that do not use them is tiring. A **context** makes a value available to everything below it.",
        {
          language: "tsx",
          code: `import { createContext, useContext, useState } from "react";

type Language = "en" | "de";
const LanguageContext = createContext<Language>("en");

const greetings: Record<Language, string> = { en: "Good morning", de: "Guten Morgen" };

function Greeting() {
  const language = useContext(LanguageContext);
  return <h1>{greetings[language]}</h1>;
}

// It knows nothing about languages.
const Header = () => <header><Greeting /></header>;

export default function App() {
  const [language, setLanguage] = useState<Language>("en");
  return (
    <LanguageContext value={language}>
      <Header />
      <button onClick={() => setLanguage(language === "en" ? "de" : "en")}>Other language</button>
    </LanguageContext>
  );
}`,
          shows: [
            { page: `Good morning
[Other language]` },
            { after: 'Click "Other language"', page: `Guten Morgen
[Other language]` },
          ],
        },
        "The value that you give to `createContext` is used when there is no provider above. Since React 19, the context itself is the provider. In older code you will see `<LanguageContext.Provider value={...}>`, which does the same.",
      ],
    },
    {
      title: "A door with a clear sign",
      content: [
        "For state that changes, put everything into one file: the context, the component that owns the state, and a hook to read it. Others can only use the component and the hook.",
        {
          language: "tsx",
          code: `import { createContext, useContext, useState, type ReactNode } from "react";

interface Cart {
  items: string[];
  add: (item: string) => void;
}
const CartContext = createContext<Cart | null>(null);

function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<string[]>([]);
  const add = (item: string) => setItems((current) => [...current, item]);
  return <CartContext value={{ items, add }}>{children}</CartContext>;
}

function useCart(): Cart {
  const cart = useContext(CartContext);
  if (!cart) throw new Error("useCart needs a CartProvider above it");
  return cart;
}

const Badge = () => <p>Cart: {useCart().items.length}</p>;

function Product({ name }: { name: string }) {
  const { add } = useCart();
  return <button onClick={() => add(name)}>Buy {name}</button>;
}

export default function App() {
  return (
    <CartProvider>
      <Badge />
      <Product name="lamp" />
      <Product name="chair" />
    </CartProvider>
  );
}`,
          shows: [
            { page: `Cart: 0
[Buy lamp] [Buy chair]` },
            { after: 'Click "Buy lamp"', page: `Cart: 1
[Buy lamp] [Buy chair]` },
            { after: 'Click "Buy chair"', page: `Cart: 2
[Buy lamp] [Buy chair]` },
          ],
        },
        "Look at `useCart`. Without it, everybody who forgets the provider gets a strange error about `null` somewhere else. Now the message says what to do. And TypeScript knows that the result is never `null`.",
      ],
    },
    {
      title: "It has a price",
      content: [
        "When the value of a context changes, every component that reads it runs again. For a language that changes once a day, this is nothing. For the text of a search field, which changes with every letter, it can be a lot.",
        "A context also hides where a value comes from. A component that reads three of them is hard to use at another place. So go through these steps in order:",
        "- Can the state stay in the component that uses it?",
        "- Can it move up a little, to a common parent?",
        "- Can you hand over a ready element with `children`, so the parts between do not have to know the value?",
        "- Only then take a context, and keep unrelated things in different ones",
        "Data from a server is another case. It can be out of date, and several parts of the page may ask for it at once. Libraries for loading data take care of that, for example TanStack Query, which CompileX uses too.",
      ],
    },
  ],
  quiz: [
    {
      prompt: "What does the page show?",
      code: {
        language: "tsx",
        text: `import { createContext, useContext } from "react";

const Size = createContext("small");
const Show = () => <p>{useContext(Size)}</p>;

export default function App() {
  return (
    <Size value="large">
      <Size value="medium">
        <Show />
      </Size>
    </Size>
  );
}`,
      },
      options: [
        { text: "small", why: "The value of `createContext` counts only when there is no provider above." },
        { text: "large", why: "This provider is further away. The closest one above the component wins." },
        { text: "medium", isRight: true, why: "A component reads the closest provider above it." },
      ],
    },
    {
      prompt: "A search field and a list of results stand next to each other in the same component. Where does the search text belong?",
      options: [
        { text: "In the state of the component that holds both", isRight: true, why: "It is the closest common parent. Nothing else has to know the text." },
        { text: "In a context, because two components need it", why: "The way is only one step long. A context would only hide it." },
        { text: "In both of them, and an effect keeps them equal", why: "Two copies of the same value will be different at some moment." },
      ],
    },
    {
      prompt: "Why does `useCart` throw an error when there is no provider?",
      options: [
        { text: "React asks for it", why: "React would give back the default value without a word." },
        { text: "So that a forgotten provider is found at once, with a message that helps", isRight: true, why: "Otherwise the program fails later, at another place, and with a message about `null`." },
        { text: "To protect the cart from other users", why: "This has nothing to do with safety. The code runs in the browser of one person." },
      ],
    },
  ],
};

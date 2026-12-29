import type { AssistantTask } from "./assistant.ts";

/** Takes the place of a company under answers that people have written. */
export const exampleCompany = "example";

interface ExampleChat {
  title: string;
  problem: string | null;
  task: AssistantTask;
  question: string;
  answer: string;
}

/** Shows how the assistant answers. We wrote both by hand, and the page says so. New demo visits get them as saved chats. */
export const exampleChats: ExampleChat[] = [
  {
    title: "Why is my average wrong?",
    problem: null,
    task: "review",
    question: "Why is my average wrong?\n\n```python\nprices = [4, 7, 10]\ntotal = 0\nfor price in prices:\n    total = price\nprint(total / len(prices))\n```",
    answer:
      "Your loop is right, but it **forgets the earlier prices**.\n\n`total = price` puts a new number in the place of the old one. After the loop, `total` is only the last price, 10.\n\nAdd to it instead:\n\n```python\nprices = [4, 7, 10]\ntotal = 0\nfor price in prices:\n    total += price\nprint(total / len(prices))\n```\n\nTwo more ideas:\n\n1. Python can add a list by itself: `sum(prices)`.\n2. With an empty list, `len(prices)` is 0 and the program stops with an error. Check for that first.",
  },
  {
    title: "Two Sum",
    problem: "two-sum",
    task: "hint",
    question: "My answer is right, but too slow for the big test. I compare every price with every other one.",
    answer:
      "Good, you know already where the time goes: the second loop.\n\nThink about one price. You do not need to search for any partner, because only **one number** fits to it. Which one is it?\n\nIs there a way to remember the prices that you have seen, so that you can ask \"was this number there?\" without a loop?",
  },
];

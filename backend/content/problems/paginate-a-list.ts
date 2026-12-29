import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem } from "./problem.ts";

interface Item {
  id: number;
  day: string;
}
interface Request {
  items: Item[];
  query: { limit?: string; after?: string };
}

export const paginateAList = defineProblem<Request>({
  slug: "paginate-a-list",
  title: "Paginate a List",
  category: "backend",
  difficulty: "medium",
  minutes: 30,
  tags: ["web servers", "lists", "sorting"],
  summary: "Send a long list of messages in small pages, without losing one.",
  statement: [
    "A server has thousands of messages. Nobody wants to load all of them at once, so it sends one page at a time. To get the next page, the app tells the id of the last message that it has seen.",
    "Write the function `listPage`. First sort the messages: the newest day comes first, and on the same day the higher id comes first. Then read two values from the query. Both are texts, because they come from a web address, and both can be left out:",
    "- `limit`: how many messages fit on the page. Without it, use 20. It must be a whole number from 1 on, written only with digits. More than 50 is allowed, but the page still holds at most 50.",
    "- `after`: the id of the last message that the app has seen. The page starts with the message that comes next in the sorted list. Without it, the page starts at the beginning. If there is no message with this id, the value is wrong.",
    "When a value is wrong, answer with the status 400 and its name. If both are wrong, name `limit`.",
  ],
  given: ["`items`, a list of objects like `{ id: 7, day: \"2026-03-09\" }`. They come in no special order.", "`query`, for example `{ limit: \"2\", after: \"7\" }` or `{}`."],
  wanted: [
    "For a good request, return an object like `{ status: 200, ids: [9, 4], next: 4 }`. `ids` are the messages of the page. `next` is the last id on the page if more messages follow, and `null` if not.",
    "For a wrong value, return `{ status: 400, error: \"limit\" }` or `{ status: 400, error: \"after\" }`.",
  ],
  limits: ["There are at most 500 messages.", "Each id is a whole number from 1 on, and it is there only once.", "Numbers in the query have at most 6 digits and never start with a 0, except for `0` itself."],
  hints: [
    "Days like `2026-03-09` are texts that sort in the right way with `<` and `>`. `localeCompare` works too.",
    "`Number(\"\")` is 0 and `Number(\" 5 \")` is 5. A pattern like `/^\\d+$/` is stricter and says exactly which texts are fine.",
    "`findIndex` finds the message with the id from `after`. It gives -1 when there is none. The page starts one place later.",
    "More messages follow when the end of your page is before the end of the list. A page that is full can still be the last one.",
  ],
  kind: { type: "function", name: "listPage" },
  checker: "json",
  starters: {
    javascript: `function listPage(items, query) {
  // Write your answer here
  return { status: 200, ids: items.map((item) => item.id), next: null };
}
`,
  },
  examples: [
    {
      case: { items: [{ id: 4, day: "2026-03-01" }, { id: 7, day: "2026-03-09" }, { id: 9, day: "2026-03-01" }], query: { limit: "2" } },
      explanation: "7 is the newest. 4 and 9 are from the same day, so the higher id comes first. Message 4 is still missing, so `next` is 9.",
    },
    {
      case: { items: [{ id: 4, day: "2026-03-01" }, { id: 7, day: "2026-03-09" }, { id: 9, day: "2026-03-01" }], query: { limit: "2", after: "9" } },
      explanation: "This is the next page. Only 4 is left, and nothing follows.",
    },
    { case: { items: [{ id: 1, day: "2026-05-02" }], query: { limit: "many" } }, explanation: "This is not a number." },
  ],
  hidden: (random) => [
    { items: [], query: {} },
    { items: [], query: { after: "1" } },
    { items: messages(random, 3), query: { limit: "3" } },
    ...["", "2.5", "1e1"].map((limit) => ({ items: messages(random, 12), query: { limit } })),
    { items: messages(random, 5), query: { limit: "0", after: "999" } },
    { items: messages(random, 5), query: { limit: "2", after: "6" } },
    { items: messages(random, 21), query: {} },
    { items: messages(random, 90), query: { limit: "51" } },
    { items: messages(random, 500), query: { limit: "999999", after: String(random.between(1, 500)) } },
    ...[7, 33].map((limit) => ({ items: messages(random, 60), query: { limit: String(limit), after: String(random.between(1, 60)) } })),
    lastPage(random),
  ],
  write: ({ items, query }) => JSON.stringify([items, query]),
  solve({ items, query: { limit = "20", after } }) {
    const sorted = sort(items).map(({ id }) => id);
    if (!/^[1-9]\d*$/.test(limit)) return JSON.stringify({ status: 400, error: "limit" });
    if (after !== undefined && !sorted.some((id) => String(id) === after)) return JSON.stringify({ status: 400, error: "after" });
    const rest = after === undefined ? sorted : sorted.slice(sorted.indexOf(Number(after)) + 1);
    const ids = rest.slice(0, Math.min(50, Number(limit)));
    return JSON.stringify({ status: 200, ids, next: rest.length > ids.length ? ids.at(-1) : null });
  },
});

function sort(items: Item[]): Item[] {
  return items.toSorted((a, b) => (a.day === b.day ? b.id - a.id : a.day < b.day ? 1 : -1));
}

/** The ids are 1, 2, 3 and so on, and say nothing about the day. */
function messages(random: Random, count: number): Item[] {
  const days = Math.ceil(count / 3);
  return random.shuffle(
    Array.from({ length: count }, (_, index) => ({
      id: index + 1,
      day: new Date(Date.UTC(2026, 0, random.between(1, days))).toISOString().slice(0, 10),
    })),
  );
}

/** The app has seen everything already. */
function lastPage(random: Random): Request {
  const items = messages(random, 30);
  return { items, query: { limit: "10", after: String(sort(items).at(-1)!.id) } };
}

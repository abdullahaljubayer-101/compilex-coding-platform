import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem } from "./problem.ts";

interface Request {
  /** Seconds. */
  time: number;
  token: string | null;
  method: string;
  path: string;
  body: { text?: unknown } | null;
}
interface Situation {
  tokens: Record<string, string>;
  requests: Request[];
}

const windowSeconds = 60;
const maxInWindow = 5;

export const restfulApi = defineProblem<Situation>({
  slug: "restful-api",
  title: "RESTful API",
  category: "backend",
  difficulty: "hard",
  minutes: 60,
  tags: ["web servers", "sign-in", "limits"],
  summary: "Answer requests for notes, with tokens and a limit for each user.",
  statement: [
    "You write the server of a small app for notes. Each user has private notes, and nobody may use the server too often.",
    "Write the function `handleRequests`. It gets all requests in the order in which they arrive, and gives back one answer for each. Check each request in this order:",
    "**1. Who is it?** The object `tokens` says which token belongs to which user. Without a known token, answer 401.",
    "**2. Is it too often?** A user may make 5 requests within 60 seconds. If 5 requests of this user from the last 60 seconds were let through, answer 429. A request is out of this window when it is 60 seconds old or older. Requests with the answer 429 are not let through, so they do not count. All others do, also those with an error from step 3.",
    "**3. What do they want?**",
    "- `GET /notes`: 200 and the list of all notes of this user, oldest first",
    "- `POST /notes`: makes a note from `body.text`. Answer 201 and the new note. If the text is missing, is not a text, or holds only spaces, answer 400.",
    "- `GET /notes/3`: 200 and the note with the id 3",
    "- `DELETE /notes/3`: deletes the note. Answer 204.",
    "- If the note does not exist or belongs to someone else, answer 404. So nobody learns which ids are in use.",
    "- Another method on these addresses: 405. Any other address: 404.",
    "A note looks like `{ id: 1, text: \"Buy milk\" }`. The ids are 1, 2, 3 and so on, together for all users, and an id is never used again.",
  ],
  given: [
    "`tokens`, for example `{ \"abc\": \"asha\" }`.",
    "`requests`, a list of objects like `{ time: 12, token: \"abc\", method: \"POST\", path: \"/notes\", body: { text: \"Buy milk\" } }`. `time` is in seconds. `token` and `body` can be `null`.",
  ],
  wanted: ["Return a list of objects like `{ status: 200, body: [] }`. For 204 and for all errors, `body` is `null`."],
  limits: ["There are at most 500 requests.", "Their times never go back, but several can have the same time.", "The id in an address is always a whole number without zeros in front."],
  hints: [
    "Keep two things between the requests: the notes, and for each user the times of the requests that were let through.",
    "Write one function for a single request that returns early: first 401, then 429, then the rest. That keeps the order right.",
    "For the limit, throw away the times that are 60 seconds old or older, and then count the rest. Add the new time only when the request is let through.",
    "A pattern like `/^\\/notes\\/(\\d+)$/` finds the id in an address. Compare ids as numbers.",
    "404 for a wrong address and 405 for a wrong method are easy to mix up. Decide about the address first, and only then look at the method.",
  ],
  kind: { type: "function", name: "handleRequests" },
  checker: "json",
  starters: {
    javascript: `function handleRequests(tokens, requests) {
  const notes = [];

  function answer(request) {
    // Write your answer here
    return { status: 404, body: null };
  }

  return requests.map(answer);
}
`,
  },
  examples: [
    {
      case: {
        tokens: { abc: "asha" },
        requests: [
          { time: 0, token: "abc", method: "POST", path: "/notes", body: { text: "Buy milk" } },
          { time: 1, token: "abc", method: "GET", path: "/notes", body: null },
          { time: 2, token: "wrong", method: "GET", path: "/notes", body: null },
        ],
      },
      explanation: "Asha makes a note and reads it. Nobody has the token \"wrong\".",
    },
    {
      case: {
        tokens: { abc: "asha", xyz: "bilal" },
        requests: [
          { time: 0, token: "abc", method: "POST", path: "/notes", body: { text: "My secret" } },
          { time: 5, token: "xyz", method: "GET", path: "/notes/1", body: null },
          { time: 6, token: "abc", method: "DELETE", path: "/notes/1", body: null },
          { time: 7, token: "abc", method: "GET", path: "/notes/1", body: null },
        ],
      },
      explanation: "Bilal cannot see the note of Asha. After Asha has deleted it, it is gone for both.",
    },
    {
      case: {
        tokens: { abc: "asha" },
        requests: [0, 10, 20, 30, 40, 50, 60].map((time) => ({ time, token: "abc", method: "GET", path: "/notes", body: null })),
      },
      explanation: "The sixth request is one too many. At second 60, the first one is 60 seconds old and does not count any more.",
    },
  ],
  hidden: (random) => [
    { tokens: {}, requests: [{ time: 0, token: null, method: "GET", path: "/nothing", body: null }] },
    { tokens: { a: "one" }, requests: [] },
    story([["POST", "/notes", { text: "  " }], ["POST", "/notes", {}], ["POST", "/notes", { text: 5 }], ["POST", "/notes", null], ["GET", "/notes"]]),
    story([["PUT", "/notes"], ["DELETE", "/notes"], ["POST", "/notes/1", { text: "x" }], ["GET", "/note"], ["GET", "/notes/1/more"]]),
    // Ids are never used again, and a user with two devices is still one user.
    {
      tokens: { phone: "asha", laptop: "asha", b: "bilal" },
      requests: [
        { time: 0, token: "phone", method: "POST", path: "/notes", body: { text: "one" } },
        { time: 1, token: "laptop", method: "DELETE", path: "/notes/1", body: null },
        { time: 2, token: "phone", method: "POST", path: "/notes", body: { text: "two" } },
        { time: 3, token: "laptop", method: "GET", path: "/notes", body: null },
        { time: 3, token: "phone", method: "GET", path: "/", body: null },
        { time: 4, token: "laptop", method: "GET", path: "/notes", body: null },
        { time: 5, token: "b", method: "DELETE", path: "/notes/2", body: null },
        { time: 60, token: "laptop", method: "GET", path: "/notes/2", body: null },
        { time: 60, token: "phone", method: "GET", path: "/notes/2", body: null },
      ],
    },
    // Refused requests do not count, so a user who never stops asking is let through again after a while.
    { tokens: { a: "one" }, requests: Array.from({ length: 150 }, (_, time) => ({ time, token: "a", method: "GET", path: "/notes", body: null })) },
    traffic(random, 60, 12),
    traffic(random, 200, 9),
    traffic(random, 500, 6),
  ],
  write: ({ tokens, requests }) => JSON.stringify([tokens, requests]),
  solve: ({ tokens, requests }) => JSON.stringify(handleAll(tokens, requests)),
});

function handleAll(tokens: Record<string, string>, requests: Request[]) {
  const notes = new Map<number, { user: string; text: string }>();
  const letThrough = new Map<string, number[]>();
  let lastId = 0;
  const only = (status: number) => ({ status, body: null });

  return requests.map(({ time, token, method, path, body }) => {
    const user = token === null || !Object.hasOwn(tokens, token) ? null : tokens[token]!;
    if (user === null) return only(401);
    const recent = (letThrough.get(user) ?? []).filter((earlier) => time - earlier < windowSeconds);
    if (recent.length >= maxInWindow) return only(429);
    letThrough.set(user, [...recent, time]);

    if (path === "/notes") {
      if (method === "GET") {
        const own = [...notes].filter(([, note]) => note.user === user).map(([id, { text }]) => ({ id, text }));
        return { status: 200, body: own };
      }
      if (method !== "POST") return only(405);
      if (typeof body?.text !== "string" || body.text.trim() === "") return only(400);
      notes.set(++lastId, { user, text: body.text });
      return { status: 201, body: { id: lastId, text: body.text } };
    }
    const id = Number(/^\/notes\/(\d+)$/.exec(path)?.[1] ?? 0);
    if (id === 0) return only(404);
    if (method !== "GET" && method !== "DELETE") return only(405);
    const note = notes.get(id);
    if (note?.user !== user) return only(404);
    if (method === "GET") return { status: 200, body: { id, text: note.text } };
    notes.delete(id);
    return only(204);
  });
}

const story = (steps: [method: string, path: string, body?: Request["body"]][]): Situation => ({
  tokens: { a: "one" },
  requests: steps.map(([method, path, body = null], time) => ({ time, token: "a", method, path, body })),
});

/** `pause` is the longest time between two requests. A short one brings more users to their limit. */
function traffic(random: Random, count: number, pause: number): Situation {
  const tokens = { "t-1": "asha", "t-2": "bilal", "t-3": "chitra", "t-4": "asha" };
  let time = 0;
  const requests = Array.from({ length: count }, (): Request => {
    time += random.between(0, pause);
    const token = random.pick([...Object.keys(tokens), ...Object.keys(tokens), "t-9", null]);
    const one = `/notes/${random.between(1, Math.max(2, Math.floor(count / 6)))}`;
    const [method, path] = random.pick([["POST", "/notes"], ["POST", "/notes"], ["GET", "/notes"], ["GET", one], ["GET", one], ["DELETE", one], ["PATCH", one], ["GET", "/users"]]);
    const body = method === "POST" ? { text: random.pick(["Call home", "Water the plants", " spaces ", "", "Read a book"]) } : null;
    return { time, token, method, path, body };
  });
  return { tokens, requests };
}

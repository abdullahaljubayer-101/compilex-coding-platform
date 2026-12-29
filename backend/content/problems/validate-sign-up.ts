import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem } from "./problem.ts";

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

const known = ["name", "email", "password", "acceptsTerms"];
const good = { name: "Asha Roy", email: "asha@example.com", password: "blue river 42", acceptsTerms: true };

export const validateSignUp = defineProblem<Json>({
  slug: "validate-a-sign-up-request",
  title: "Validate a Sign-up Request",
  category: "backend",
  difficulty: "medium",
  minutes: 35,
  tags: ["sign-in", "text", "checks"],
  summary: "Check everything that a stranger sends before you create an account.",
  statement: [
    "Everybody can send anything to a server, also things that the form on the page would never send. So a server checks each request itself.",
    "Write the function `checkSignUp`. It gets the body of a request, which can be any JSON value. It must be an object with these four fields:",
    "- `name`: a text. Remove the spaces at both ends. Then it must have 2 to 40 characters.",
    "- `email`: a text. Remove the spaces at both ends and make all letters small. Then it must have exactly one `@`, with at least one character before it. The part after the `@` must hold a dot, but neither start nor end with one. No space may be left.",
    "- `password`: a text with at least 10 characters, with at least one letter from a to z, small or big, and at least one digit. Never change a password, so spaces count too.",
    "- `acceptsTerms`: exactly `true`.",
    "Report a problem for each field that is wrong:",
    "- `missing`: the field is not there.",
    "- `invalid`: the field is there, but it breaks a rule. A value of another type, like `null` or a number, is invalid too.",
    "- `unknown`: the request has a field with another name. Otherwise somebody could try to send `isAdmin`.",
  ],
  given: ["`body`, for example `{ name: \"Asha\", email: \"asha@example.com\", password: \"blue river 42\", acceptsTerms: true }`."],
  wanted: [
    "If all is well, return `{ status: 201, user: { name: \"Asha\", email: \"asha@example.com\" } }` with the cleaned texts. The password never belongs into an answer.",
    "Otherwise return `{ status: 400, errors: { email: \"invalid\" } }` with one entry for each problem. If the body is not an object at all, for example a list, a text or `null`, the only entry is `body` with the value `invalid`.",
  ],
  limits: ["Each text has at most 200 characters.", "Spaces at the ends are normal spaces, so `trim()` removes them.", "The order of the entries in `errors` does not matter."],
  hints: [
    "Look at the body first. `typeof` says `\"object\"` for `null` and for lists too, so ask for both on their own.",
    "Write one small function for each field that says whether a value is good. Each of them begins with the type.",
    "`\"email\" in body` tells whether a field is there, also when its value is `null`.",
    "`email.split(\"@\")` must give exactly two parts. Then look at the second one: does it hold a dot, and what are its first and last characters?",
    "For unknown fields, go through `Object.keys(body)` and compare with the four names.",
  ],
  kind: { type: "function", name: "checkSignUp" },
  checker: "json",
  starters: {
    javascript: `function checkSignUp(body) {
  const errors = {};
  // Write your answer here
  return { status: 400, errors };
}
`,
  },
  examples: [
    {
      case: { name: " Asha Roy ", email: "Asha@Example.com", password: "blue river 42", acceptsTerms: true },
      explanation: "Everything is right. The name loses its spaces, and the address gets small letters.",
    },
    {
      case: { name: "A", email: "asha@example", password: "blue river 42", isAdmin: true },
      explanation: "The name is too short, there is no dot after the `@`, nobody accepted the terms, and `isAdmin` is not one of the four fields.",
    },
    { case: ["Asha"], explanation: "A list is not an object with fields." },
  ],
  hidden: (random) => [
    // Each test starts the program again. So most of them try something in several fields at once.
    null,
    "{}",
    {},
    { name: null, email: null, password: null, acceptsTerms: null },
    { name: ["Asha"], email: { a: "@b.c" }, password: 1_234_567_890, acceptsTerms: "true" },
    { name: ` ${"n".repeat(40)} `, email: " LONG.name+tag@mail.Example.org  ", password: "PASSWORD 1", acceptsTerms: true },
    { name: "Bo", email: "a@b.c", password: " a1       ", acceptsTerms: true },
    { name: "n".repeat(41), email: "@example.com", password: "passwordpassword", acceptsTerms: false },
    { name: " B  ", email: "asha@example.com@example.com", password: "123456789012", acceptsTerms: 1 },
    { ...good, email: "asha@.example.com", password: "short1", role: "admin", Name: "Asha" },
    { ...good, email: "asha@example.com.", password: "ßßßßßßßßß1" },
    { ...good, email: "as ha@example.com" },
    mixed(random),
    mixed(random),
  ],
  write: (body) => JSON.stringify([body]),
  solve: (body) => JSON.stringify(check(body)),
});

function check(body: Json) {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { status: 400, errors: { body: "invalid" } };
  const { name, email, password, acceptsTerms } = body;
  const [cleanName, cleanEmail] = [name, email].map((value) => (typeof value === "string" ? value.trim() : ""));
  const isGood: Record<string, boolean> = {
    name: cleanName!.length >= 2 && cleanName!.length <= 40,
    email: /^[^@ ]+@[^@ .]([^@ ]*[^@ .])?$/.test(cleanEmail!) && cleanEmail!.split("@")[1]!.includes("."),
    password: typeof password === "string" && password.length >= 10 && /[a-z]/i.test(password) && /\d/.test(password),
    acceptsTerms: acceptsTerms === true,
  };
  const problems = known.flatMap((field) => (isGood[field] ? [] : [[field, field in body ? "invalid" : "missing"]]));
  const errors = [...problems, ...Object.keys(body).filter((field) => !known.includes(field)).map((field) => [field, "unknown"])];
  if (errors.length > 0) return { status: 400, errors: Object.fromEntries(errors) as Record<string, string> };
  return { status: 201, user: { name: cleanName, email: cleanEmail!.toLowerCase() } };
}

/** Each field is right, wrong or not there. */
function mixed(random: Random): Json {
  const values: [string, Json[]][] = [
    ["name", ["Bilal", " Chitra Das", "", 5]],
    ["email", ["B@Mail.example.net ", "bilal@mail", "bilal", false]],
    ["password", ["green tea 77", "green tea", "7777777777", null]],
    ["acceptsTerms", [true, true, false, "yes"]],
    ["coupon", ["WELCOME"]],
  ];
  return Object.fromEntries(values.filter(() => random.between(1, 4) > 1).map(([field, choices]) => [field, random.pick(choices)]));
}

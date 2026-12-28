import type { Answer } from "../../../src/services/judge/judge.ts";
import type { Answers } from "./answers.ts";

const answer = (code: string): Answer => ({ language: "javascript", code });

const relativeTime = `function relativeTime(seconds) {
  const distance = Math.abs(seconds);
  if (distance < 60) return "just now";
  const phrase = (size, unit) => {
    const count = Math.floor(distance / size);
    const text = count + " " + unit + (count === 1 ? "" : "s");
    return seconds < 0 ? text + " ago" : "in " + text;
  };
  if (distance < 3600) return phrase(60, "minute");
  if (distance < 86400) return phrase(3600, "hour");
  if (distance < 172800) return seconds < 0 ? "yesterday" : "tomorrow";
  if (distance < 604800) return phrase(86400, "day");
  return phrase(604800, "week");
}`;

export const relativeTimeAnswers: Answers = {
  right: [answer(relativeTime)],
  wrong: [
    { mistake: "writes 1 minutes", ...answer(relativeTime.replace(`(count === 1 ? "" : "s")`, `"s"`)) },
    { mistake: "rounds up from the half", ...answer(relativeTime.replace("Math.floor", "Math.round")) },
    { mistake: "is wrong by one second at the borders", ...answer(relativeTime.replaceAll("distance <", "distance <=")) },
    { mistake: "forgets yesterday and tomorrow", ...answer(relativeTime.replace(/.*yesterday.*\n/, "")) },
    { mistake: "rounds the negative number", ...answer(relativeTime.replace("Math.floor(distance / size)", "Math.abs(Math.floor(seconds / size))")) },
  ],
};

const dashboard = `function layoutDashboard(width, cards) {
  const columns = width < 640 ? 1 : width < 1024 ? 2 : 4;
  const rows = [];
  let row = [];
  let free = columns;
  const finish = () => {
    if (row.length === 0) return;
    row[row.length - 1].columns += free;
    rows.push(row);
    row = [];
    free = columns;
  };
  for (const { id, size } of cards) {
    const wanted = Math.min(size, columns);
    if (wanted > free) finish();
    row.push({ id, columns: wanted });
    free -= wanted;
  }
  finish();
  return rows;
}`;

export const responsiveDashboardAnswers: Answers = {
  right: [answer(dashboard)],
  wrong: [
    { mistake: "forgets that the last row grows too", ...answer(dashboard.replace("  finish();\n  return rows;", "  if (row.length) rows.push(row);\n  return rows;")) },
    { mistake: "never makes a wide card smaller", ...answer(dashboard.replace("Math.min(size, columns)", "size").replace("+= free", "+= Math.max(free, 0)")) },
    { mistake: "is wrong by one pixel at the borders", ...answer(dashboard.replace("width < 640", "width <= 640").replace("width < 1024", "width <= 1024")) },
    {
      mistake: "puts small cards back into earlier rows",
      ...answer(`function layoutDashboard(width, cards) {
  const columns = width < 640 ? 1 : width < 1024 ? 2 : 4;
  const rows = [];
  const used = (row) => row.reduce((sum, card) => sum + card.columns, 0);
  for (const { id, size } of cards) {
    const wanted = Math.min(size, columns);
    let row = rows.find((row) => used(row) + wanted <= columns);
    if (!row) rows.push((row = []));
    row.push({ id, columns: wanted });
  }
  for (const row of rows) row.at(-1).columns += columns - used(row);
  return rows;
}`),
    },
  ],
};

const query = `function parseQuery(text) {
  const result = {};
  const decode = (part) => decodeURIComponent(part.replaceAll("+", " "));
  for (const pair of text.replace(/^\\?/, "").split("&")) {
    if (pair === "") continue;
    const cut = pair.indexOf("=");
    const name = decode(cut < 0 ? pair : pair.slice(0, cut));
    const value = cut < 0 ? "" : decode(pair.slice(cut + 1));
    if (!(name in result)) result[name] = value;
    else result[name] = [result[name], value].flat();
  }
  return result;
}`;

export const parseQueryAnswers: Answers = {
  right: [answer(query), answer(`const parseQuery = (text) => {
  const params = new URLSearchParams(text);
  return Object.fromEntries([...params.keys()].map((name) => {
    const all = params.getAll(name);
    return [name, all.length > 1 ? all : all[0]];
  }));
};`)],
  wrong: [
    { mistake: "decodes first and splits afterwards", ...answer(query.replace(`text.replace(/^\\?/, "")`, `decode(text.replace(/^\\?/, ""))`)) },
    { mistake: "keeps only the last value of a name", ...answer(query.replace("if (!(name in result)) result[name] = value;", "result[name] = value;").replace(/.*else result.*\n/, "")) },
    { mistake: "cuts the value at the second =", ...answer(query.replace("pair.slice(cut + 1)", `pair.split("=")[1]`)) },
    { mistake: "turns every real plus sign into a space", ...answer(query.replace(`decodeURIComponent(part.replaceAll("+", " "))`, `decodeURIComponent(part).replaceAll("+", " ")`)) },
    { mistake: "makes a list in a list from the third value on", ...answer(query.replace(".flat()", "")) },
  ],
};

const server = `function handleRequests(tokens, requests) {
  const notes = [];
  const times = {};
  let lastId = 0;
  const only = (status) => ({ status, body: null });
  const show = ({ id, text }) => ({ id, text });

  function answer({ time, token, method, path, body }) {
    const user = tokens[token];
    if (!user) return only(401);
    times[user] = (times[user] ?? []).filter((earlier) => time - earlier < 60);
    if (times[user].length >= 5) return only(429);
    times[user].push(time);

    if (path === "/notes") {
      if (method === "GET") return { status: 200, body: notes.filter((note) => note.user === user).map(show) };
      if (method !== "POST") return only(405);
      if (typeof body?.text !== "string" || !body.text.trim()) return only(400);
      const note = { id: ++lastId, text: body.text, user };
      notes.push(note);
      return { status: 201, body: show(note) };
    }

    const match = /^\\/notes\\/(\\d+)$/.exec(path);
    if (!match) return only(404);
    if (method !== "GET" && method !== "DELETE") return only(405);
    const index = notes.findIndex((note) => note.id === Number(match[1]) && note.user === user);
    if (index < 0) return only(404);
    if (method === "GET") return { status: 200, body: show(notes[index]) };
    notes.splice(index, 1);
    return only(204);
  }

  return requests.map(answer);
}`;

export const restfulApiAnswers: Answers = {
  right: [answer(server)],
  wrong: [
    { mistake: "shows the notes of others", ...answer(server.replace(" && note.user === user);", ");")) },
    { mistake: "counts refused requests too", ...answer(server.replace("if (times[user].length >= 5) return only(429);\n    times[user].push(time);", "times[user].push(time);\n    if (times[user].length > 5) return only(429);")) },
    { mistake: "counts for each token and not for each user", ...answer(server.replaceAll("times[user]", "times[token]")) },
    { mistake: "lets a request count that is exactly 60 seconds old", ...answer(server.replace("time - earlier < 60", "time - earlier <= 60")) },
    { mistake: "uses an id again after a note was deleted", ...answer(server.replace("++lastId", "(notes.at(-1)?.id ?? 0) + 1")) },
    { mistake: "answers 404 for a wrong method", ...answer(server.replaceAll("only(405)", "only(404)")) },
    { mistake: "saves notes that hold only spaces", ...answer(server.replace("!body.text.trim()", "!body.text")) },
  ],
};

const names = `function classNames(parts) {
  const names = new Set();
  function add(part) {
    if (typeof part === "string") part.split(" ").filter(Boolean).forEach((name) => names.add(name));
    else if (Array.isArray(part)) part.forEach(add);
    else if (typeof part === "object" && part !== null) Object.keys(part).filter((name) => part[name]).forEach((name) => names.add(name));
  }
  add(parts);
  return [...names].join(" ");
}`;

export const classNameBuilderAnswers: Answers = {
  right: [answer(names)],
  wrong: [
    { mistake: "uses a name more than once", ...answer(names.replace("new Set()", "[]").replaceAll("names.add(", "names.push(")) },
    { mistake: "keeps the spaces inside of a text", ...answer(names.replace(`part.split(" ").filter(Boolean).forEach((name) => names.add(name))`, "names.add(part.trim())")) },
    { mistake: "accepts only true as a condition", ...answer(names.replace("part[name])", "part[name] === true)")) },
    { mistake: "uses numbers and true as names", ...answer(names.replace(`else if (typeof part === "object" && part !== null)`, `else if (typeof part !== "object" && part) names.add(String(part));\n    else if (part)`)) },
    { mistake: "moves a name to its last place", ...answer(names.replaceAll("names.add(name)", "(names.delete(name), names.add(name))")) },
    { mistake: "looks only one level deep", ...answer(names.replace("part.forEach(add)", `part.flat().filter((inner) => !Array.isArray(inner)).forEach(add)`)) },
  ],
};

const health = `function healthReport(checks) {
  const failed = checks.filter((check) => check.ms === null || check.ms > 1000);
  const isDown = failed.some((check) => check.isNeeded);
  const state = isDown ? "down" : failed.length > 0 ? "limited" : "ok";
  return { status: isDown ? 503 : 200, body: { state, failed: failed.map((check) => check.name) } };
}`;

export const healthEndpointAnswers: Answers = {
  right: [answer(health)],
  wrong: [
    { mistake: "takes 0 milliseconds for a missing answer", ...answer(health.replace("check.ms === null", "!check.ms")) },
    { mistake: "forgets that a missing answer is null", ...answer(health.replace("check.ms === null || ", "")) },
    { mistake: "is too strict at exactly 1,000 milliseconds", ...answer(health.replace("> 1000", ">= 1000")) },
    { mistake: "answers 503 for things that are not needed", ...answer(health.replace("failed.some((check) => check.isNeeded)", "failed.length > 0")) },
    { mistake: "names only what is needed", ...answer(health.replace("failed.map(", "failed.filter((check) => !isDown || check.isNeeded).map(")) },
  ],
};

const editor = `function editorStates(actions, most) {
  let text = "";
  const older = [];
  let newer = [];
  return actions.map((action) => {
    if (action.type === "write" && action.text !== text) {
      older.push(text);
      if (older.length > most) older.shift();
      newer = [];
      text = action.text;
    }
    if (action.type === "undo" && older.length > 0) {
      newer.push(text);
      text = older.pop();
    }
    if (action.type === "redo" && newer.length > 0) {
      older.push(text);
      text = newer.pop();
    }
    return { text, canUndo: older.length > 0, canRedo: newer.length > 0 };
  });
}`;

export const undoAndRedoAnswers: Answers = {
  right: [answer(editor)],
  wrong: [
    { mistake: "keeps what can be redone after writing", ...answer(editor.replace("      newer = [];\n", "")) },
    { mistake: "counts the same text as a change", ...answer(editor.replace(" && action.text !== text", "")) },
    { mistake: "forgets what can be redone when the same text is written", ...answer(editor.replace(`if (action.type === "write" &&`, `if (action.type === "write") newer = [];\n    if (action.type === "write" &&`)) },
    { mistake: "never forgets the oldest step", ...answer(editor.replace("if (older.length > most) older.shift();", "")) },
    { mistake: "forgets the newest step instead of the oldest", ...answer(editor.replace("older.shift()", "older.pop()")) },
    { mistake: "goes back to nothing", ...answer(editor.replace(`"undo" && older.length > 0`, `"undo"`).replace("older.pop()", `older.pop() ?? ""`)) },
  ],
};

const signUp = `function checkSignUp(body) {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { status: 400, errors: { body: "invalid" } };
  const rules = {
    name: (value) => typeof value === "string" && value.trim().length >= 2 && value.trim().length <= 40,
    email(value) {
      if (typeof value !== "string" || value.trim().includes(" ")) return false;
      const parts = value.trim().split("@");
      if (parts.length !== 2 || parts[0] === "") return false;
      return parts[1].includes(".") && !parts[1].startsWith(".") && !parts[1].endsWith(".");
    },
    password: (value) => typeof value === "string" && value.length >= 10 && /[a-zA-Z]/.test(value) && /[0-9]/.test(value),
    acceptsTerms: (value) => value === true,
  };
  const errors = {};
  for (const field in rules) {
    if (!(field in body)) errors[field] = "missing";
    else if (!rules[field](body[field])) errors[field] = "invalid";
  }
  for (const field of Object.keys(body)) if (!(field in rules)) errors[field] = "unknown";
  if (Object.keys(errors).length > 0) return { status: 400, errors };
  return { status: 201, user: { name: body.name.trim(), email: body.email.trim().toLowerCase() } };
}`;

export const validateSignUpAnswers: Answers = {
  right: [answer(signUp)],
  wrong: [
    { mistake: "lets unknown fields through", ...answer(signUp.replace(/ {2}for \(const field of Object.keys.*\n/, "")) },
    { mistake: "takes null for a missing field", ...answer(signUp.replace("!(field in body)", "body[field] == null")) },
    { mistake: "accepts everything that is truthy as a yes", ...answer(signUp.replace("value === true", "Boolean(value)")) },
    { mistake: "does not clean the texts", ...answer(signUp.replace("body.name.trim()", "body.name").replace("body.email.trim()", "body.email")) },
    { mistake: "counts the spaces around the name", ...answer(signUp.replaceAll("value.trim().length", "value.length")) },
    { mistake: "only looks for an @", ...answer(signUp.replace(/return parts\[1\].*/, "return true;")) },
    { mistake: "takes a list for an object", ...answer(signUp.replace(" || Array.isArray(body)", "")) },
    { mistake: "stops at the first problem", ...answer(signUp.replace(`"invalid";\n  }`, `"invalid";\n    if (field in errors) return { status: 400, errors };\n  }`)) },
    { mistake: "removes the spaces around the password", ...answer(signUp.replace("value.length >= 10", "value.trim().length >= 10")) },
  ],
};

const pages = `function listPage(items, query) {
  const ids = [...items].sort((a, b) => b.day.localeCompare(a.day) || b.id - a.id).map((item) => item.id);
  let limit = 20;
  if ("limit" in query) {
    if (!/^\\d+$/.test(query.limit) || Number(query.limit) < 1) return { status: 400, error: "limit" };
    limit = Math.min(50, Number(query.limit));
  }
  let start = 0;
  if ("after" in query) {
    const index = ids.findIndex((id) => String(id) === query.after);
    if (index < 0) return { status: 400, error: "after" };
    start = index + 1;
  }
  const page = ids.slice(start, start + limit);
  return { status: 200, ids: page, next: start + limit < ids.length ? page[page.length - 1] : null };
}`;

export const paginateAListAnswers: Answers = {
  right: [answer(pages)],
  wrong: [
    { mistake: "takes every full page for one with more behind it", ...answer(pages.replace("start + limit < ids.length", "page.length === limit")) },
    { mistake: "shows the last message again", ...answer(pages.replace("start = index + 1", "start = index")) },
    { mistake: "refuses more than 50 instead of using 50", ...answer(pages.replace("Number(query.limit) < 1", "Number(query.limit) < 1 || Number(query.limit) > 50")) },
    { mistake: "reads the limit with parseInt", ...answer(pages.replace("!/^\\d+$/.test(query.limit) || Number(query.limit) < 1", "!(parseInt(query.limit) > 0)").replace("Math.min(50, Number(query.limit))", "Math.min(50, parseInt(query.limit))")) },
    { mistake: "leaves messages of the same day in any order", ...answer(pages.replace(" || b.id - a.id", "")) },
    { mistake: "goes on with the ids that are smaller", ...answer(pages.replace("start = index + 1;", "return listPage(items.filter((item) => item.id < Number(query.after)), { limit: String(limit) });")) },
    { mistake: "starts at the beginning when the id is unknown", ...answer(pages.replace(/ {4}if \(index < 0\).*\n/, "")) },
  ],
};

const drawn = `function drawList(heights, view) {
  const { top, height, extra, focus } = view;
  const total = heights.reduce((sum, next) => sum + next, 0);
  const from = Math.max(0, Math.min(top, total - height));
  const to = from + height;
  let first = -1;
  let last = -1;
  let start = 0;
  heights.forEach((size, row) => {
    if (start < to && start + size > from) {
      if (first < 0) first = row;
      last = row;
    }
    start += size;
  });
  first -= extra;
  last += extra;
  const result = [];
  heights.forEach((size, row) => {
    const before = result[result.length - 1];
    if ((row >= first && row <= last) || row === focus) result.push({ row });
    else if (before && "space" in before) before.space += size;
    else result.push({ space: size });
  });
  return result;
}`;

export const virtualListAnswers: Answers = {
  right: [answer(drawn)],
  wrong: [
    { mistake: "draws rows that only touch the edge", ...answer(drawn.replace("start < to && start + size > from", "start <= to && start + size >= from")) },
    { mistake: "forgets that a list can be pulled too far down", ...answer(drawn.replace("Math.max(0, Math.min(top, total - height))", "Math.max(0, top)")) },
    { mistake: "forgets that the window cannot begin above the list", ...answer(drawn.replace("Math.max(0, Math.min(top, total - height))", "Math.min(top, Math.max(0, total - height))")) },
    { mistake: "takes all rows for equally high", ...answer(drawn.replace("let start = 0;", "let start = 0;\n  const usual = heights[0];").replace("start + size > from", "start + usual > from").replace("start += size", "start += usual")) },
    { mistake: "forgets the row with the keyboard", ...answer(drawn.replace(" || row === focus", "")) },
    { mistake: "draws everything up to the row with the keyboard", ...answer(drawn.replace("last += extra;", "last += extra;\n  if (focus !== null) { first = Math.min(first, focus); last = Math.max(last, focus); }")) },
    { mistake: "makes one block for each row", ...answer(drawn.replace(/ {4}else if \(before.*\n/, "")) },
  ],
};

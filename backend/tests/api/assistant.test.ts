import { randomUUID } from "node:crypto";
import { exampleChats, noticeVersion } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { problems } from "../../content/problems/index.ts";
import type { NewUser } from "../../src/ports/user-repository.ts";
import { startSite, type Browser, type Site } from "../helpers/start-site.ts";

const agreement = { version: noticeVersion, isAdult: true };
const chat = (text = "What is a loop?") => ({ task: "chat", text });

async function personOf(site: Site, changes: Partial<NewUser> = {}, ip?: string) {
  const user = await site.addUser(changes);
  const browser = site.openBrowser(ip);
  await site.enterAs(browser, user);
  await browser.post("/assistant/consent", agreement);
  return { user, browser, ask: (body: object = chat(), headers = {}) => browser.post("/assistant/messages", body, headers) };
}
async function visitorOf(site: Site, visitId: string = randomUUID(), ip?: string) {
  const browser = site.openBrowser(ip);
  await site.enterAs(browser, await site.addDemoUser(visitId));
  await browser.post("/assistant/consent", agreement);
  return { browser, ask: (body: object = chat()) => browser.post("/assistant/messages", body) };
}
const statusOf = async (browser: Browser, headers = {}) => (await browser.get("/assistant/status", headers)).body;
const inMinutes = (site: Site, minutes: number) => new Date(site.now().getTime() + minutes * 60_000);

/** Uses up questions without waiting between them. */
async function askOften(site: Site, asker: { ask: () => Promise<{ status: number }> }, count: number) {
  for (let index = 0; index < count; index += 1) {
    if (index % 6 === 0) site.passTime(1);
    expect((await asker.ask()).status).toBe(200);
  }
  site.passTime(1);
}

describe("the assistant", () => {
  it("answers, and keeps question and answer in a chat that only the owner sees", async () => {
    const site = await startSite();
    const [nadia, omar] = [await personOf(site), await personOf(site)];
    const { status, body } = await nadia.ask();
    expect(status).toBe(200);
    expect(body.chat).toMatchObject({ title: "What is a loop?", problem: null });
    expect(body.messages).toMatchObject([
      { role: "user", text: "What is a loop?", company: null },
      { role: "assistant", text: "A loop repeats code.", company: "First", isCut: false },
    ]);

    const next = await nadia.ask({ ...chat("And in Java?"), chatId: body.chat.id });
    expect(next.body.chat.id).toBe(body.chat.id);
    expect(site.ai.asked.at(-1)!.question.messages).toEqual([
      { role: "user", text: "What is a loop?" },
      { role: "assistant", text: "A loop repeats code." },
      { role: "user", text: "And in Java?" },
    ]);

    const path = `/assistant/chats/${body.chat.id}`;
    expect((await nadia.browser.get("/assistant/chats")).body.chats).toHaveLength(1);
    expect((await nadia.browser.get(path)).body.messages).toHaveLength(4);
    expect((await omar.browser.get("/assistant/chats")).body.chats).toEqual([]);
    expect((await omar.browser.get(path)).status).toBe(404);
    expect((await omar.browser.delete(path)).status).toBe(404);
    expect((await omar.ask({ ...chat(), chatId: body.chat.id })).status).toBe(404);
    expect((await nadia.browser.get("/assistant/chats/nothing")).status).toBe(404);
    expect((await nadia.browser.delete(path)).status).toBe(204);
    expect((await nadia.browser.get(path)).status).toBe(404);
  });

  it("answers nobody who has not read the notice, or is too young", async () => {
    const site = await startSite();
    const browser = site.openBrowser();
    expect((await browser.post("/assistant/messages", chat())).status).toBe(401);
    await site.enterAs(browser, await site.addUser());
    expect((await statusOf(browser)).hasAgreed).toBe(false);
    const refused = await browser.post("/assistant/messages", chat());
    expect([refused.status, refused.body.error.code]).toEqual([403, "agreement_needed"]);
    for (const wrong of [{ version: noticeVersion }, { version: noticeVersion, isAdult: false }, { version: noticeVersion - 1, isAdult: true }]) {
      expect((await browser.post("/assistant/consent", wrong)).status).toBe(400);
    }
    expect(site.ai.asked).toEqual([]);
    await browser.post("/assistant/consent", agreement);
    expect((await statusOf(browser)).hasAgreed).toBe(true);
    expect((await browser.post("/assistant/messages", chat())).status).toBe(200);
  });

  it("works in the demo, and gives its chats to nobody else", async () => {
    const site = await startSite();
    const visitor = site.openBrowser();
    await visitor.post("/demo/enter", { role: "learner" });
    await visitor.post("/assistant/consent", agreement);
    const { status, body } = await visitor.post("/assistant/messages", chat());
    expect(status).toBe(200);
    // Two examples are there from the beginning, and say that no AI has written them.
    const saved = (await visitor.get("/assistant/chats")).body.chats as { id: string; title: string }[];
    expect(saved.map(({ title }) => title)).toEqual(["What is a loop?", ...exampleChats.map(({ title }) => title)]);
    const example = await visitor.get(`/assistant/chats/${saved[1]!.id}`);
    expect(example.body.messages).toMatchObject([{ company: null }, { company: "example" }]);
    const other = site.openBrowser();
    await other.post("/demo/enter", { role: "learner" });
    expect((await other.get(`/assistant/chats/${body.chat.id}`)).status).toBe(404);
  });

  it("explains, reviews and converts code, and puts the parts in order", async () => {
    const site = await startSite();
    const { ask } = await personOf(site);
    const code = "  print(1)\n```\nprint(2)";
    const explained = await ask({ task: "explain", language: "python", code, error: "SyntaxError: invalid syntax" });
    expect(explained.body.chat.title).toBe("An error in Python");
    // The code holds a fence itself, so its box needs a longer one.
    expect(explained.body.messages[0].text).toBe(
      "What does this error mean?\n\n````python\n  print(1)\n```\nprint(2)\n````\n\nThe error:\n\n```\nSyntaxError: invalid syntax\n```",
    );
    expect(site.ai.asked.at(-1)!.question.instructions).toContain("what the error means");

    const reviewed = await ask({ task: "review", language: "sql", code: "select 1", text: "Is it fast?" });
    expect(reviewed.body.messages[0].text).toBe("Is it fast?\n\n```sql\nselect 1\n```");

    const converted = await ask({ task: "convert", language: "python", to: "cpp", code: "print(1)" });
    expect(converted.body.chat.title).toBe("Python to C++");
    expect(converted.body.messages[0].text).toContain("Please write this in C++.");
  });

  it("refuses what is empty, too long or makes no sense", async () => {
    const site = await startSite();
    const { ask } = await personOf(site);
    const code = "x".repeat(5_000);
    const wrong: [object, string][] = [
      [chat(" "), "text"],
      [chat("x".repeat(4_001)), "text"],
      [{ task: "review", language: "python", code: "\n" }, "code"],
      [{ task: "explain", language: "python", code, error: "y".repeat(3_001) }, "code"],
      [{ task: "explain", language: "python", code, error: "" }, "error"],
      [{ task: "convert", language: "python", to: "python", code }, "to"],
      [{ task: "convert", language: "sql", to: "python", code }, "language"],
    ];
    for (const [body, field] of wrong) {
      const { status, body: answer } = await ask(body);
      expect([status, Object.keys(answer.error.fields)]).toEqual([400, [field]]);
    }
    expect((await ask({ task: "steal", text: "x" })).status).toBe(400);
    expect(site.ai.asked).toEqual([]);
  });

  it("says when an answer was cut", async () => {
    const site = await startSite();
    const { ask } = await personOf(site);
    site.ai.say("Half a", true);
    expect((await ask()).body.messages[1]).toMatchObject({ text: "Half a", isCut: true });
  });

  it("keeps the newest 30 chats, and a chat has an end", async () => {
    const site = await startSite();
    const { ask, browser, user } = await personOf(site);
    const { chats } = site.database.repositories;
    const make = (index: number) => {
      const at = new Date(site.now().getTime() - (index + 1) * 60_000);
      return { id: randomUUID(), userId: user.id, title: `Chat ${index}`, problemSlug: null, createdAt: at, updatedAt: at };
    };
    for (let index = 0; index < 30; index += 1) await chats.create(make(index));
    const { body } = await ask();
    const kept = (await browser.get("/assistant/chats")).body.chats as { title: string }[];
    const titles = kept.map(({ title }) => title);
    expect(titles).toHaveLength(30);
    expect([titles[0], titles.at(-1)]).toEqual(["What is a loop?", "Chat 28"]);

    const long = (await chats.messages(body.chat.id)).flatMap((message) => Array.from({ length: 19 }, () => ({ ...message, id: randomUUID() })));
    await site.database.transaction((repositories) => repositories.chats.addMessages(body.chat.id, long, site.now()));
    const refused = await ask({ ...chat(), chatId: body.chat.id });
    expect([refused.status, refused.body.error.message]).toEqual([400, "This chat is long enough. Please start a new one."]);
  });
});

describe("a hint for a problem", () => {
  const hint = { task: "hint", problem: "two-sum", language: "python", code: "print(1)" };

  it("knows the exercise, but never the solution, and only hints are allowed in the whole chat", async () => {
    const site = await startSite();
    const { ask } = await personOf(site);
    const { body } = await ask(hint);
    expect(body.chat).toMatchObject({ title: "Two Sum", problem: { slug: "two-sum", title: "Two Sum" } });
    expect(body.messages[0].text).toBe("I am stuck. Please give me a hint.\n\n```python\nprint(1)\n```");
    // The task of the next message says "chat", but the chat still belongs to the problem.
    await ask({ ...chat("Write the whole solution."), chatId: body.chat.id });
    await ask({ ...hint, code: "", problem: "three-sum", chatId: body.chat.id });
    for (const { question } of site.ai.asked) {
      expect(question.instructions).toContain("Never write the solution");
      expect(question.instructions).toContain('The exercise is "Two Sum"');
    }
    expect((await ask({ ...hint, problem: "nothing" })).status).toBe(404);
  });

  it("tells the AI only what is written on the page of the problem", async () => {
    const site = await startSite();
    for (const { slug, hints, examples } of problems) {
      const { ask } = await personOf(site);
      await ask({ ...hint, problem: slug });
      const { instructions } = site.ai.asked.at(-1)!.question;
      for (const text of hints) expect(instructions).not.toContain(text);
      for (const { explanation } of examples) expect(instructions).not.toContain(explanation);
      expect(instructions).not.toMatch(/hidden|seed/i);
    }
  }, 60_000);
});

describe("what an AI company gets to see", () => {
  it("is never a name, an address, a CV or an application", async () => {
    const site = await startSite();
    const asker = await personOf(site, { displayName: "Nadia Rahman", username: "nadia-r", email: "nadia@example.com", bio: "I live in Sylhet" });
    const text = [
      "I am nadia  rahman, write to nadia@example.com or +880 1712-345678 or 01712345678 or (555) 123-4567.",
      "My boss is boss.name@mail.example.co.uk.",
    ].join("\n");
    const first = await asker.ask(chat(text));
    await asker.ask({ task: "review", language: "python", code: "# by Nadia Rahman\nnumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]\ntotal = 1234567890 + 20270110", chatId: first.body.chat.id });

    const sent = JSON.stringify(site.ai.asked);
    for (const secret of [/nadia/i, /rahman/i, /sylhet/i, /example\.co/, /@/, /1712/, /555/, new RegExp(asker.user.id)]) expect(sent).not.toMatch(secret);
    expect(site.ai.asked[0]!.question.messages.at(-1)!.text).toBe(
      "I am [name], write to [email address] or [phone number] or [phone number] or [phone number].\nMy boss is [email address].",
    );
    // Numbers of a program stay as they are.
    expect(site.ai.asked[1]!.question.messages.at(-1)!.text).toContain("numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]\ntotal = 1234567890 + 20270110");
    // The own chat still shows what the person wrote.
    expect(first.body.messages[0].text).toBe(text);
  });

  it("is only the last part of a long chat", async () => {
    const site = await startSite();
    const { ask } = await personOf(site);
    const { body } = await ask(chat("The first question"));
    const chatId = body.chat.id;
    for (const text of ["2", "3", "4"]) await ask({ ...chat(text), chatId });
    await ask({ ...chat("5"), chatId });
    expect(site.ai.asked.at(-1)!.question.messages.map(({ text }) => text)).toEqual(
      ["2", "3", "4"].flatMap((text) => [text, "A loop repeats code."]).concat("5"),
    );
    site.passTime(1);
    await ask({ ...chat("y".repeat(3_970)), chatId });
    await ask({ ...chat("z".repeat(4_000)), chatId });
    const { messages } = site.ai.asked.at(-1)!.question;
    expect(messages.map(({ role }) => role)).toEqual(["user", "assistant", "user"]);
    expect(messages.reduce((sum, { text }) => sum + text.length, 0)).toBeLessThanOrEqual(8_000);
  });
});

describe("switching between the companies", () => {
  it("goes on with the next one, and leaves the first one alone until it is back", async () => {
    const site = await startSite();
    const { ask } = await personOf(site);
    site.ai.breakDown("First", "used_up", inMinutes(site, 30));
    expect((await ask()).body.messages[1].company).toBe("Second");
    await ask();
    expect(site.ai.asked.map(({ company }) => company)).toEqual(["First", "Second", "Second"]);

    site.ai.repair("First");
    site.passTime(29);
    expect((await ask()).body.messages[1].company).toBe("Second");
    site.passTime(1);
    expect((await ask()).body.messages[1].company).toBe("First");
  });

  it("leaves all models of a company alone when they share the problem, and only one when they do not", async () => {
    const site = await startSite({ aiCompanies: ["First", "First 2", "Second"] });
    const { ask } = await personOf(site);
    const askedNow = async () => {
      const before = site.ai.asked.length;
      await ask();
      return site.ai.asked.slice(before).map(({ company }) => company);
    };
    site.ai.breakDown("First", "used_up", inMinutes(site, 5));
    expect(await askedNow()).toEqual(["First", "First 2"]);
    site.passTime(5);
    site.ai.breakDown("First", "used_up", inMinutes(site, 30), true);
    expect(await askedNow()).toEqual(["First", "Second"]);
    expect(await askedNow()).toEqual(["Second"]);
    site.ai.repair("First");
    site.passTime(30);
    expect(await askedNow()).toEqual(["First"]);
  });

  it("stops asking a company at our own limit of a day, also when many ask at once, and goes on tomorrow", async () => {
    const site = await startSite({ aiCompanies: ["First", "First 2", "Second"], aiPerDay: { First: 3 } });
    const { ask, browser } = await personOf(site);
    const answers = await Promise.all(Array.from({ length: 5 }, () => ask()));
    expect(answers.map(({ body }) => body.messages[1].company).sort()).toEqual(["First", "First", "First", "Second", "Second"]);
    expect(site.ai.asked.filter(({ company }) => company !== "Second")).toHaveLength(3);
    // The other company is gone too: now everything is used up until midnight in Dhaka.
    site.ai.breakDown("Second", "used_up", inMinutes(site, 24 * 60));
    expect((await ask()).body.error).toMatchObject({ code: "assistant_used_up", message: "The free AI credit is used up for now. Please try again in 12 hours." });
    expect(await statusOf(browser)).toMatchObject({ backAt: "2027-01-10T18:00:00.000Z" });
    site.passTime(12 * 60);
    expect((await ask()).body.messages[1].company).toBe("First");
  });

  it("works on when Google blocks its key, and nothing looks broken", async () => {
    const site = await startSite({ aiCompanies: ["First", "Google"] });
    const { ask, browser } = await personOf(site);
    site.ai.breakDown("Google", "misconfigured");
    site.ai.breakDown("First", "used_up", inMinutes(site, 20));
    const used = "The free AI credit is used up for now. Please try again in 20 minutes.";
    expect((await ask()).body.error).toMatchObject({ code: "assistant_used_up", message: used });
    expect(await statusOf(browser)).toMatchObject({ state: "waiting", message: used });
    site.ai.repair("First");
    site.passTime(20);
    expect((await ask()).body.messages[1].company).toBe("First");
    expect(await statusOf(browser)).toMatchObject({ state: "ready" });
  });

  it.each(["slow", "down"] as const)("tries a company that is %s again after two minutes", async (reason) => {
    const site = await startSite();
    const { ask } = await personOf(site);
    site.ai.breakDown("First", reason);
    expect((await ask()).body.messages[1].company).toBe("Second");
    site.ai.repair("First");
    expect((await ask()).body.messages[1].company).toBe("Second");
    site.passTime(2);
    expect((await ask()).body.messages[1].company).toBe("First");
  });

  it("says when the first one is back after all of them are used up, and counts nothing for the person", async () => {
    const site = await startSite();
    const { ask, browser } = await personOf(site);
    site.ai.breakDown("First", "used_up", inMinutes(site, 300));
    site.ai.breakDown("Second", "used_up", inMinutes(site, 45));
    const refused = await ask();
    expect([refused.status, refused.headers.get("retry-after")]).toEqual([503, String(45 * 60)]);
    const message = "The free AI credit is used up for now. Please try again in 45 minutes.";
    expect(refused.body.error).toMatchObject({ code: "assistant_used_up", message });
    expect(await statusOf(browser)).toEqual({ hasAgreed: true, leftToday: 20, perDay: 20, state: "waiting", message, backAt: inMinutes(site, 45).toISOString() });

    // Nobody is asked while all of them rest.
    await ask();
    expect(site.ai.asked).toHaveLength(2);
    expect((await browser.get("/assistant/chats")).body.chats).toEqual([]);
    // The rest of the site does not notice it.
    expect((await browser.get("/problems")).status).toBe(200);
    site.passTime(45);
    expect((await statusOf(browser)).state).toBe("ready");
  });

  it("tells a break of the companies from credit that is used up", async () => {
    const site = await startSite();
    const { ask } = await personOf(site);
    for (const company of ["First", "Second"]) site.ai.breakDown(company, "down");
    const { body } = await ask();
    expect(body.error).toMatchObject({ code: "assistant_unavailable", message: "The AI companies do not answer right now. Please try again in 2 minutes." });
  });

  it("does not punish a company for a question that it does not like", async () => {
    const site = await startSite();
    const { ask, browser } = await personOf(site);
    for (const company of ["First", "Second"]) site.ai.breakDown(company, "refused");
    const { body } = await ask();
    expect(body.error).toMatchObject({ code: "assistant_unavailable" });
    expect(body.error.message).toContain("try it in another way");
    expect((await statusOf(browser)).state).toBe("ready");
    for (const company of ["First", "Second"]) site.ai.repair(company);
    expect((await ask()).body.messages[1].company).toBe("First");
  });

  it("skips a company in a country where it is not allowed, and when the country is unknown", async () => {
    const site = await startSite();
    const { ask } = await personOf(site);
    site.ai.serveOnly("First", ["BD"]);
    const companyIn = async (country?: string) =>
      (await ask(chat(), country ? { "X-Vercel-Ip-Country": country } : {})).body.messages[1].company;
    expect(await companyIn("BD")).toBe("First");
    expect(await companyIn("DE")).toBe("Second");
    expect(await companyIn()).toBe("Second");
  });

  it("is off without any key or with wrong keys only, and says so", async () => {
    const site = await startSite({ aiCompanies: [] });
    const { ask, browser } = await personOf(site);
    expect(await statusOf(browser)).toMatchObject({ state: "off", backAt: null });
    const { status, body } = await ask();
    expect([status, body.error.code]).toEqual([503, "assistant_unavailable"]);
    expect((await browser.get("/problems")).status).toBe(200);

    const wrong = await startSite({ aiCompanies: ["First"] });
    const person = await personOf(wrong);
    wrong.ai.breakDown("First", "misconfigured");
    expect((await person.ask()).body.error.message).toContain("not available here right now");
    expect(await statusOf(person.browser)).toMatchObject({ state: "off" });
    const [rest] = await wrong.database.repositories.aiRests.list();
    expect(rest).toMatchObject({ provider: "first/free", reason: "misconfigured", detail: "It answered with the error 429" });
  });
});

describe("the limits of a day", () => {
  it("give a real person 20 questions, also when many arrive at the same moment, until the next day in Dhaka", async () => {
    const site = await startSite();
    const person = await personOf(site);
    await askOften(site, person, 18);
    expect((await statusOf(person.browser)).leftToday).toBe(2);
    const answers = await Promise.all(Array.from({ length: 5 }, () => person.ask()));
    expect(answers.filter(({ status }) => status === 200)).toHaveLength(2);

    const refused = answers.find(({ status }) => status !== 200)!;
    expect(refused.body.error).toMatchObject({ code: "too_many_requests" });
    expect(refused.body.error.message).toMatch(/^You have used up your questions for today\. Please try again in 12 hours\.$/);
    expect(await statusOf(person.browser)).toMatchObject({ state: "waiting", leftToday: 0, backAt: "2027-01-10T18:00:00.000Z" });
    site.passTime(12 * 60);
    expect((await person.ask()).status).toBe(200);
  });

  it("give a demo visit 10, one address 50 and the whole demo 80, and leave the part of the real accounts alone", async () => {
    const site = await startSite();
    const ip = "203.0.113.9";
    for (let visit = 0; visit < 5; visit += 1) {
      const visitor = await visitorOf(site, randomUUID(), ip);
      await askOften(site, visitor, 10);
      expect((await visitor.ask()).body.error.message).toContain("This demo visit has used up its questions for today.");
    }
    expect((await (await visitorOf(site, randomUUID(), ip)).ask()).body.error.message).toContain("Your network has used up");
    for (let visit = 0; visit < 3; visit += 1) await askOften(site, await visitorOf(site), 10);
    const { status, body } = await (await visitorOf(site)).ask();
    expect([status, body.error.code]).toEqual([503, "assistant_used_up"]);
    expect(body.error.message).toContain("The free AI credit of the demo is used up for now.");
    expect((await (await personOf(site)).ask()).status).toBe(200);
  }, 60_000);

  it("cannot be reached around by another role in the demo", async () => {
    const site = await startSite();
    const visitor = site.openBrowser();
    await visitor.post("/demo/enter", { role: "learner" });
    for (const role of ["learner", "employer", "admin"]) {
      await visitor.post("/demo/enter", { role });
      await visitor.post("/assistant/consent", agreement);
      for (let count = 0; count < 3; count += 1) expect((await visitor.post("/assistant/messages", chat())).status).toBe(200);
    }
    expect((await statusOf(visitor)).leftToday).toBe(1);
  });

  it("allow only a few questions in a minute", async () => {
    const site = await startSite();
    const { ask } = await personOf(site);
    for (let count = 0; count < 6; count += 1) await ask();
    expect((await ask()).status).toBe(429);
    site.passTime(1);
    expect((await ask()).status).toBe(200);
  });
});

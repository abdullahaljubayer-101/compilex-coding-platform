import { noticeVersion } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { startJobSite, turnOnTwoStep } from "../helpers/job-site.ts";
import { aPdf } from "../helpers/jobs.ts";
import { testServerUrl, useDatabases } from "../helpers/real-postgres.ts";
import { rightBodies } from "../helpers/right-bodies.ts";
import { rightCode, submit } from "../helpers/solving.ts";
import type { Browser } from "../helpers/start-site.ts";
import { reportOf } from "../helpers/test-code-runner.ts";

/*
 * Two people and one demo visit write a secret word into everything that they can write. Then everybody else asks every
 * route for every id that they have, and nobody may find such a word or change anything. A new route is in this test
 * without anybody thinking of it.
 */

const aCompany = (name: string) => ({ name: `${name} company`, website: null, about: `${name} about the company, long enough.` });
const aPost = (name: string, isDraft = false) => ({
  ...{ title: `${name} job`, location: `${name} place`, isRemote: false, type: "full_time", level: "entry", salary: null, skills: ["SQL"] },
  ...{ description: `${name} text about the job, which has to be long enough for the form.`, closesOn: null, isDraft },
});

/** Does everything that leaves something private, and gives the ids and links that somebody could steal. */
async function writeEverything(learner: Browser, employer: Browser, name: string, jobId?: string) {
  const ids: string[] = [];
  const idOf = async (answer: Promise<Awaited<ReturnType<Browser["get"]>>>) => {
    const { status, body } = await answer;
    expect([status, body]).toEqual([200, body]);
    ids.push(body.id);
    return body.id as string;
  };
  const profile = { displayName: `${name} name`, bio: `${name} bio`, links: { website: null, github: null, linkedin: null }, isPublic: false };
  for (const [browser, role] of [[learner, "learner"], [employer, "employer"]] as const) {
    const username = `${name.toLowerCase()}-${role}`;
    expect((await browser.patch("/me/profile", { ...profile, username })).status).toBe(204);
    await browser.post("/assistant/consent", { version: noticeVersion, isAdult: true });
    ids.push((await browser.post("/assistant/messages", { task: "chat", text: `${name} question` })).body.chat.id);
  }

  await learner.put("/problems/two-sum/drafts/python", { code: `# ${name} draft` });
  ids.push((await submit(learner, "two-sum", { language: "python", code: `right # ${name} answer` })).submissionId);
  const cvId = await idOf(learner.upload(aPdf(), `${name}-cv.pdf`));

  const companyId = (await employer.get("/me/jobs")).body.companies[0]?.id ?? (await idOf(employer.post("/me/companies", aCompany(name))));
  for (const isDraft of [true, false]) await idOf(employer.post("/me/jobs", { ...aPost(name, isDraft), companyId }));

  const applicationId = await idOf(learner.post(`/jobs/${jobId ?? (await learner.get("/jobs?place=remote")).body.jobs[0].id}/applications`, { cvId, note: `${name} note` }));
  const link = async (browser: Browser, path: string) => ((await browser.post(path)).body.path as string).replace("/cv/", "");
  const links = [await link(learner, `/me/cvs/${cvId}/link`), await link(learner, `/applications/${applicationId}/cv-link`)];
  if (jobId) links.push(await link(employer, `/applications/${applicationId}/cv-link`));
  return { ids, links, usernames: [`${name.toLowerCase()}-learner`, `${name.toLowerCase()}-employer`], cvId, applicationId };
}

/** What somebody finds about the own things. If this stays the same, nobody has changed anything. */
async function lookAround(browser: Browser) {
  const pages = ["/me", "/me/sessions", "/me/applications", "/me/cvs", "/me/jobs", "/assistant/chats", "/problems", "/problems/two-sum/drafts", "/problems/two-sum/submissions", "/learning"];
  const answers = await Promise.all(pages.map(async (page) => [page, (await browser.get(page)).body]));
  return JSON.stringify(answers, (key, value: unknown) => {
    // Others really apply for the job that is online, and that changes the numbers.
    if (["lastUsedAt", "requestId", "newApplications"].includes(key) || (key === "applications" && typeof value === "number")) return undefined;
    // Sample jobs answer by themselves while time goes by.
    const isAutomatic = typeof value === "object" && value !== null && "isAutomatic" in value && value.isAutomatic === true;
    return isAutomatic ? { ...value, status: null, history: null, nextAt: null, canWithdraw: null } : value;
  });
}

describe.each(["memory", "Postgres"])("the walls between people, with the data in %s", (kind) => {
  const databases = useDatabases(kind);

  it.skipIf(kind === "Postgres" && !testServerUrl)("let nothing private through, whoever asks for it and wherever", { timeout: 120_000 }, async () => {
    const { site, signedIn, visitor, demo, addJob } = await startJobSite({ ...(await databases.open()), aiCompanies: ["Test"] });
    site.judge.answerWith(rightCode);
    const [learner, employer] = [await signedIn(), await signedIn({ role: "employer" })];
    const { job, company } = await addJob(employer.user, { company: { name: "Known Company", about: "Everybody may read this." }, job: { title: "Known Job" } });
    const real = await writeEverything(learner, employer, "QREAL", job.id);

    const visit = await demo("learner");
    // The same visit, as an employer in another tab.
    const visitEmployer = visitor();
    for (const [name, value] of visit.cookies) if (name.includes("visit")) visitEmployer.setCookie(name, value);
    await visitEmployer.post("/demo/enter", { role: "employer" });
    const made = await writeEverything(visit, visitEmployer, "QVISIT");

    site.judge.answerWith(({ inputs }) => reportOf(inputs.map(() => ({ output: "" }))));

    const admin = await signedIn({ role: "admin" });
    await turnOnTwoStep(site, admin.user);
    const pending = visitor();
    await site.enterAs(pending, await site.addUser(), "pending_second_step");
    const [otherLearner, otherEmployer] = [await signedIn(), await signedIn({ role: "employer" })];
    const demos = [await demo("learner"), await demo("employer"), await demo("admin")];
    const strangers = { "signed out": visitor(), "half signed in": pending, learner: otherLearner, employer: otherEmployer, admin };
    const visitors = { "demo learner": demos[0]!, "demo employer": demos[1]!, "demo admin": demos[2]! };

    const userIds = [learner.user.id, employer.user.id];
    const known: Record<string, string[]> = {
      ":id": [...real.ids, ...made.ids, ...userIds, job.id, company.id],
      ":token": [...real.links, ...made.links],
      ":username": [...real.usernames, ...made.usernames],
      ":slug": ["two-sum"],
      ":type": ["problem"],
      ":language": ["python"],
      ":lesson": ["lists"],
    };
    const addressesOf = (path: string): string[] => {
      const name = path.match(/:\w+/)?.[0];
      return name ? known[name]!.flatMap((value) => addressesOf(path.replace(name, value))) : [path];
    };
    /** An admin reads names, notes and jobs of real people. That is the work of an admin, but the rest is not. */
    const isFine = (who: string, text: string) => {
      if (who !== "admin") return !/QREAL|QVISIT/i.test(text);
      return !/QVISIT/i.test(text) && !/QREAL (bio|question|draft|answer)/i.test(text);
    };
    const before = await Promise.all([learner, employer, visit, visitEmployer].map(lookAround));
    for (const page of before) expect(page).toMatch(/QREAL|QVISIT/);

    // First the links, because they work for a minute only. For their owner they do work.
    const routes = site.routes.toSorted((a, b) => Number(b.path === "/cv/:token") - Number(a.path === "/cv/:token"));
    for (const [browser, link] of [[learner, real.links[0]], [visit, made.links[1]], [employer, real.links[2]]] as const) {
      expect((await browser.get(`/cv/${link}`)).status).toBe(200);
    }

    const leaks: string[] = [];
    const endsTheTest = ["/auth/sign-out", "/demo/leave", "/demo/switch", "/demo/enter", "/me/delete"];
    // An admin may really decide about these two, so it is another test that shows who may.
    const adminWork = /^\/admin\/(users|companies|jobs|content|applications)\//;
    let count = 0;
    for (const route of routes.filter(({ path }) => !endsTheTest.includes(path))) {
      const method = route.method.toUpperCase();
      const body = route.body && rightBodies[route.path];
      if (route.body) expect(body, `A body for ${route.path}`).toBeDefined();
      for (const address of addressesOf(route.path)) {
        for (const [who, browser] of Object.entries({ ...strangers, ...visitors })) {
          if (who === "admin" && method !== "GET" && adminWork.test(route.path)) continue;
          if ((count += 1) % 100 === 0) site.passTime(1);
          let answer = await browser.send(method, address, body);
          const link = (answer.body as { path?: string } | null)?.path;
          if (link?.startsWith("/cv/")) answer = await browser.get(link);
          const text = Buffer.isBuffer(answer.body) ? "QREAL file" : JSON.stringify(answer.body);
          if (!isFine(who, text)) leaks.push(`${who}: ${method} ${address} ${text.slice(0, 200)}`);
        }
      }
    }
    expect(leaks).toEqual([]);
    expect(count).toBeGreaterThan(1_000);
    const after = await Promise.all([learner, employer, visit, visitEmployer].map(lookAround));
    for (const [index, page] of after.entries()) expect(JSON.parse(page)).toEqual(JSON.parse(before[index]!));
  });
});

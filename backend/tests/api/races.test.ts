import { noticeVersion } from "@compilex/shared";
import { Secret, TOTP } from "otpauth";
import { describe, expect, it } from "vitest";
import { python } from "../helpers/learning.ts";
import { aPost, startJobSite, turnOnTwoStep } from "../helpers/job-site.ts";
import { aPdf } from "../helpers/jobs.ts";
import { onlyReal } from "../helpers/people.ts";
import { testServerUrl, useDatabases } from "../helpers/real-postgres.ts";
import { rightCode, submit } from "../helpers/solving.ts";
import type { Browser } from "../helpers/start-site.ts";

const [email, password] = ["nadia@example.com", "correct horse battery 9"];
type Answer = Awaited<ReturnType<Browser["get"]>>;

/** Many requests at the same moment, and how often each status came back. */
async function atOnce(count: number, request: (index: number) => Promise<Answer>): Promise<Record<number, number>> {
  const answers = await Promise.all(Array.from({ length: count }, (_, index) => request(index)));
  const statuses: Record<number, number> = {};
  for (const { status } of answers) statuses[status] = (statuses[status] ?? 0) + 1;
  return statuses;
}

/** In memory one step follows the other, so only the real server shows whether two of them can overtake each other. */
describe.each(["memory", "Postgres"])("many requests at the same moment, with the data in %s", (kind) => {
  const databases = useDatabases(kind);
  const isSkipped = kind === "Postgres" && !testServerUrl;
  const start = async () => startJobSite({ ...(await databases.open()), logins: [{ email, password, isConfirmed: true }], aiCompanies: ["Test"] });

  it.skipIf(isSkipped)("use a code once, and count every try", async () => {
    const { site, visitor } = await start();
    const askForCode = async () => ((await visitor().post("/auth/code", { email })).body as { challengeId: string }).challengeId;

    const challengeId = await askForCode();
    const code = await site.readCode(email);
    expect(await atOnce(10, () => visitor().post("/auth/code/confirm", { challengeId, code }))).toEqual({ 200: 1, 400: 9 });

    const next = { challengeId: await askForCode(), code: await site.readCode(email) };
    const wrong = (index: number) => String((Number(next.code) + 1 + index) % 1_000_000).padStart(6, "0");
    expect(await atOnce(20, (index) => visitor().post("/auth/code/confirm", { ...next, code: wrong(index) }))).toEqual({ 400: 20 });
    expect((await visitor().post("/auth/code/confirm", next)).status).toBe(400);
  });

  it.skipIf(isSkipped)("never get more tries than the limits allow", async () => {
    const { site, visitor } = await start();
    expect(await atOnce(30, (index) => visitor().post("/auth/sign-in", { email, password: `wrong password ${index}` }))).toEqual({ 401: 10, 429: 20 });
    const neighbor = () => site.openBrowser("203.0.113.9");
    expect(await atOnce(35, () => neighbor().post("/demo/enter", { role: "learner" }))).toEqual({ 204: 30, 503: 5 });
    expect((await neighbor().post("/demo/enter", { role: "admin" })).body.error.code).toBe("demo_full");
  });

  it.skipIf(isSkipped)("make one of what can be there only once", async () => {
    const { signedIn, addJob, repositories } = await start();
    const [learner, employer] = [await signedIn(), await signedIn({ role: "employer" })];
    const { job } = await addJob(employer.user);
    expect(await atOnce(10, () => learner.post(`/jobs/${job.id}/applications`, { cvId: "sample", note: "" }))).toEqual({ 200: 1, 400: 9 });
    expect(await atOnce(9, () => learner.upload(aPdf()))).toEqual({ 200: 5, 400: 4 });

    const newcomer = await signedIn({ role: "employer" });
    const company = { name: "Rain Department", website: null, about: "We tell people in time that it will rain." };
    expect(await atOnce(10, () => newcomer.post("/me/companies", company))).toEqual({ 200: 1, 400: 9 });

    const people = await Promise.all(Array.from({ length: 6 }, () => signedIn()));
    const profile = { displayName: "Same", username: "same-name", bio: "", links: { website: null, github: null, linkedin: null }, isPublic: true };
    expect(await atOnce(6, (index) => people[index]!.patch("/me/profile", profile))).toEqual({ 204: 1, 400: 5 });
    expect((await repositories.users.list(onlyReal, { search: "same-name", limit: 10, offset: 0 })).total).toBe(1);
  });

  it.skipIf(isSkipped)("keep the numbers for jobs, points and questions", async () => {
    const { site, signedIn, demo } = await start();
    const employer = await demo("employer");
    const companyId = (await employer.get("/me/jobs")).body.companies[0].id as string;
    expect(await atOnce(12, () => employer.post("/me/jobs", { ...aPost(), companyId }))).toEqual({ 200: 7, 400: 5 });

    site.judge.answerWith(rightCode);
    const learner = await signedIn();
    // The first one leaves a saved result, so the others do not wait for a machine.
    await submit(await signedIn(), "two-sum", { language: "python", code: "right" });
    const results = await Promise.all(Array.from({ length: 8 }, () => submit(learner, "two-sum", { language: "python", code: "right" })));
    expect(results.filter(({ xp }) => xp > 0)).toHaveLength(1);
    const [lesson] = python.lessons;
    const right = lesson!.quiz.map(({ options }) => options.findIndex(({ isRight }) => isRight));
    const quizzes = await Promise.all(Array.from({ length: 8 }, () => learner.post(`/courses/${python.slug}/lessons/${lesson!.slug}/quiz`, { answers: right })));
    expect(quizzes.filter(({ body }) => (body as { xp: number }).xp > 0)).toHaveLength(1);

    await learner.post("/assistant/consent", { version: noticeVersion, isAdult: true });
    expect(await atOnce(10, () => learner.post("/assistant/messages", { task: "chat", text: "What is a loop?" }))).toEqual({ 200: 6, 429: 4 });
  });

  it.skipIf(isSkipped)("leave one admin, and accept one recovery code once", async () => {
    const { site, signedIn, repositories, visitor } = await start();
    const [one, two] = [await signedIn({ role: "admin" }), await signedIn({ role: "admin" })];
    for (const { user } of [one, two]) await turnOnTwoStep(site, user);
    await Promise.all([one.patch(`/admin/users/${two.user.id}`, { role: "learner" }), two.patch(`/admin/users/${one.user.id}`, { role: "learner" })]);
    expect(await repositories.users.lockAdmins("live")).toHaveLength(1);

    const owner = visitor();
    await owner.post("/auth/sign-in", { email, password });
    const { secret } = (await owner.post("/me/two-factor/start", { password })).body;
    const code = new TOTP({ secret: Secret.fromBase32(secret as string) }).generate({ timestamp: site.now().getTime() });
    const { recoveryCodes } = (await owner.post("/me/two-factor/confirm", { code })).body as { recoveryCodes: string[] };
    const browsers = Array.from({ length: 5 }, visitor);
    for (const browser of browsers) await browser.post("/auth/sign-in", { email, password });
    expect(await atOnce(5, (index) => browsers[index]!.post("/auth/second-step", { code: recoveryCodes[0] }))).toEqual({ 200: 1, 400: 4 });
  });
});

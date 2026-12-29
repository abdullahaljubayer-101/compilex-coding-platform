const uuid = "0b7c1f0e-7d52-4a57-9c2f-3f6f6a0d1c11";
const now = "2027-01-10T06:00:00.000Z";

/** A right body for each route that takes one. */
export const rightBodies: Record<string, object> = {
  "/auth/sign-up": { email: "a@example.com", displayName: "Some Person", role: "learner" },
  "/auth/sign-up/confirm": { challengeId: uuid, code: "123456", password: "correct horse 9" },
  "/auth/sign-in": { email: "a@example.com", password: "correct horse 9" },
  "/auth/code": { email: "a@example.com" },
  "/auth/code/confirm": { challengeId: uuid, code: "123456" },
  "/auth/forgot": { email: "a@example.com" },
  "/auth/reset": { challengeId: uuid, code: "123456", password: "correct horse 9" },
  "/auth/second-step": { code: "123456" },
  "/me/two-factor/start": { password: "correct horse 9" },
  "/me/two-factor/confirm": { code: "123456" },
  "/me/two-factor/disable": { password: "correct horse 9", code: "123456" },
  "/me/password": { currentPassword: "correct horse 9", newPassword: "correct horse 10" },
  "/me/delete": { password: "correct horse 9", code: "123456" },
  "/me/profile": { displayName: "Some Person", username: "some-person", bio: "Hi", links: { website: null, github: null, linkedin: null }, isPublic: true },
  "/me/welcome": { displayName: "Some Person", role: "learner" },
  "/admin/users/:id": { role: "learner" },
  "/demo/enter": { role: "learner" },
  "/demo/switch": { role: "learner" },
  "/compiler/run": { language: "python", code: "print(1)", input: "1" },
  "/problems/:slug/run": { language: "python", code: "print(1)" },
  "/problems/:slug/submissions": { language: "python", code: "print(1)" },
  "/problems/:slug/drafts/:language": { code: "print(1)" },
  "/courses/:slug/lessons/:lesson/quiz": { answers: [0, 0, 0] },
  "/me/companies": { name: "Umbrella Maps", website: null, about: "We draw maps for people in the rain." },
  "/me/companies/:id": { name: "Umbrella Maps", website: null, about: "We draw maps for people in the rain." },
  "/me/jobs": aPosting({ companyId: uuid }),
  "/me/jobs/:id": aPosting(),
  "/applications/:id/status": { status: "in_review" },
  "/jobs/:id/applications": { cvId: "sample", note: "Hello" },
  "/admin/companies/:id/decision": { isApproved: false, note: "Not now, sorry", seen: now },
  "/admin/jobs/:id/decision": { isApproved: false, note: "Not now, sorry", seen: now },
  "/admin/content/:type/:slug": { texts: { title: "Another title" }, seen: null },
  "/admin/content/:type/:slug/visibility": { isHidden: true, seen: null },
  "/admin/content/:type/:slug/reset": { seen: now },
  "/assistant/consent": { version: 2, isAdult: true },
  "/assistant/messages": { task: "chat", text: "What is a loop?", chatId: uuid },
};

function aPosting(more: object = {}) {
  const about = { title: "Rain Map Developer", location: "Sylhet", isRemote: false, type: "full_time", level: "entry", salary: null, skills: ["SQL"] };
  return { ...about, description: "You draw maps that show where it rains, with a lot of tea.", closesOn: null, isDraft: false, ...more };
}

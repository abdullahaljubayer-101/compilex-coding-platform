import type { EmployerCompany } from "@compilex/shared";
import type { SignedInUser } from "@/app/SignedInPage";

export interface Thing {
  to: string;
  title: string;
  text: string;
}

export const learnerThings = ({ isDemo, username }: SignedInUser): Thing[] => [
  isDemo
    ? { to: "/practice/problem/three-sum", title: "Solve a problem", text: "A draft for Three Sum waits in the editor." }
    : { to: "/practice/problem/two-sum", title: "Solve your first problem", text: "Two Sum is an easy one, with hints." },
  { to: "/compiler", title: "Run your own code", text: "In five languages, with your own input." },
  isDemo
    ? { to: "/learn/course/introduction-to-python", title: "Go on with a course", text: "Two lessons of Introduction to Python are done." }
    : { to: "/learn/course/introduction-to-python", title: "Take a first lesson", text: "Introduction to Python starts from zero." },
  { to: "/visualizer", title: "Watch an algorithm", text: "Step by step, with numbers that you choose." },
  { to: "/assistant", title: "Ask the assistant", text: "Let it explain an error or look at your code." },
  { to: "/leaderboard", title: "Compare yourself", text: isDemo ? "You follow four people already." : "Follow people and see who moves up." },
  { to: "/jobs", title: "Apply for a job", text: "A sample CV is ready, so it takes a minute." },
  { to: `/people/${username}`, title: "See your profile", text: "With your points, your streak and your badges." },
];

/** A new employer has a sample company to practice with, and a demo visitor has one that is approved. */
export function employerThings(companies: EmployerCompany[], isDemo: boolean): Thing[] {
  const ready = companies.find(({ isPractice, status }) => isPractice || (isDemo && status === "approved"));
  const job = ready?.jobs.toSorted((a, b) => b.newApplications - a.newApplications)[0];
  return [
    ...(ready
      ? [{ to: `/employer/jobs/new?company=${ready.id}`, title: "Post a job", text: isDemo ? "It waits for the admin. You can play that role too." : "In your sample company it opens at once." }]
      : []),
    ...(job ? [{ to: `/employer/jobs/${job.id}`, title: "Answer an application", text: "Open a CV and invite the person to an interview." }] : []),
    companies.some(({ isSample }) => !isSample)
      ? { to: "/practice", title: "Read the problems", text: "So you know what learners practice here." }
      : { to: "#new-company", title: "Present your company", text: "An admin reads it, then you can post jobs for it." },
    { to: "/jobs", title: "Look at the job board", text: "The search and the filters that learners use." },
  ];
}

export const adminThings: Thing[] = [
  { to: "/admin/approvals", title: "Approve a company", text: "Say yes, or no with a reason. Then its jobs can go online." },
  { to: "/admin/users", title: "Look after people", text: "Change a role, or suspend somebody." },
  { to: "/admin/content/problem/two-sum", title: "Change a problem", text: "Edit the text, look at it first, or hide it." },
  { to: "/admin/audit", title: "Read the audit log", text: "Who changed what, and when." },
];

import { lazy, type ComponentType, type ReactNode } from "react";
import { Navigate } from "react-router";
import HomePage from "@/features/home/HomePage";
import { LazyPage } from "./LazyPage";

/** A page whose code is downloaded when somebody opens it. The title is there from the start. */
function page(title: string, load: () => Promise<{ default: ComponentType }>): ReactNode {
  const Content = lazy(load);
  return (
    <LazyPage title={title}>
      <Content />
    </LazyPage>
  );
}

/** Every address of the site. Only the home page is part of the first download, because most visits start there. */
export const routes: { path: string; element: ReactNode }[] = [
  { path: "/", element: <HomePage /> },

  { path: "/practice", element: page("Practice", () => import("@/features/practice/PracticePage")) },
  { path: "/practice/problem/:slug", element: page("Problem", () => import("@/features/practice/ProblemPage")) },
  { path: "/compiler", element: page("Compiler", () => import("@/features/compiler/CompilerPage")) },
  // Three small tasks had these addresses. One of them became a real problem, the others were the first steps.
  { path: "/compiler/customers-without-orders", element: <Navigate to="/practice/problem/customers-without-orders" replace /> },
  { path: "/compiler/sum-of-a-list", element: <Navigate to="/practice?difficulty=easy" replace /> },
  { path: "/compiler/remove-repeats", element: <Navigate to="/practice?difficulty=easy" replace /> },

  { path: "/learn", element: page("Learn", () => import("@/features/learn/LearnPage")) },
  { path: "/learn/course/:slug", element: page("Course", () => import("@/features/learn/CoursePage")) },
  { path: "/learn/course/:slug/:lesson", element: page("Lesson", () => import("@/features/learn/LessonPage")) },
  { path: "/learn/tutorial/:slug", element: page("Tutorial", () => import("@/features/learn/TutorialPage")) },
  { path: "/visualizer", element: page("Visualizer", () => import("@/features/visualizer/VisualizerPage")) },
  { path: "/assistant", element: page("Assistant", () => import("@/features/assistant/AssistantPage")) },

  { path: "/leaderboard", element: page("Leaderboard", () => import("@/features/ranking/LeaderboardPage")) },
  { path: "/people/:username", element: page("Profile", () => import("@/features/people/ProfilePage")) },

  { path: "/jobs", element: page("Jobs", () => import("@/features/jobs/JobsPage")) },
  { path: "/jobs/:id", element: page("Job", () => import("@/features/jobs/JobPage")) },
  { path: "/applications", element: page("Your applications", () => import("@/features/jobs/ApplicationsPage")) },
  { path: "/employer", element: page("Your jobs", () => import("@/features/employer/EmployerPage")) },
  { path: "/employer/jobs/new", element: page("Post a job", () => import("@/features/employer/NewJobPage")) },
  { path: "/employer/jobs/:id", element: page("Your job", () => import("@/features/employer/ManagedJobPage")) },
  { path: "/employer/jobs/:id/edit", element: page("Change a job", () => import("@/features/employer/EditJobPage")) },

  { path: "/admin", element: page("Numbers", () => import("@/features/admin/NumbersPage")) },
  { path: "/admin/users", element: page("People", () => import("@/features/people/AdminUsersPage")) },
  { path: "/admin/audit", element: page("Audit log", () => import("@/features/admin/AuditPage")) },
  { path: "/admin/content", element: page("Content", () => import("@/features/content/ContentPage")) },
  { path: "/admin/content/:type/:slug", element: page("Change a page", () => import("@/features/content/EditContentPage")) },
  { path: "/admin/approvals", element: page("Approvals", () => import("@/features/approvals/ApprovalsPage")) },
  { path: "/admin/jobs/:id", element: page("Look at a job", () => import("@/features/approvals/JobReviewPage")) },

  { path: "/demo", element: page("Try the demo", () => import("@/features/demo/DemoPage")) },
  { path: "/sign-in", element: page("Sign in", () => import("@/features/auth/SignInPage")) },
  { path: "/sign-up", element: page("Create an account", () => import("@/features/auth/SignUpPage")) },
  { path: "/forgot", element: page("Choose a new password", () => import("@/features/auth/ForgotPage")) },
  { path: "/second-step", element: page("Second step", () => import("@/features/auth/SecondStepPage")) },
  { path: "/welcome", element: page("Welcome", () => import("@/features/auth/WelcomePage")) },
  { path: "/settings", element: page("Settings", () => import("@/features/settings/SettingsPage")) },

  { path: "/about", element: page("About", () => import("@/features/info/AboutPage")) },
  { path: "/contact", element: page("Contact", () => import("@/features/info/ContactPage")) },
  { path: "/privacy", element: page("Privacy", () => import("@/features/info/PrivacyPage")) },
  { path: "/terms", element: page("Terms", () => import("@/features/info/TermsPage")) },

  { path: "*", element: page("Page not found", () => import("@/features/info/NotFoundPage")) },
];

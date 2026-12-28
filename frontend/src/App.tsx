import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { ApiError } from "@/api/client";
import { LazyPage } from "@/app/LazyPage";
import { ScrollToTop } from "@/app/ScrollToTop";
import { Toaster } from "@/components/ui/toaster";
import ForgotPage from "@/features/auth/ForgotPage";
import SecondStepPage from "@/features/auth/SecondStepPage";
import SignInPage from "@/features/auth/SignInPage";
import SignUpPage from "@/features/auth/SignUpPage";
import WelcomePage from "@/features/auth/WelcomePage";
import AdminUsersPage from "@/features/people/AdminUsersPage";
import ProfilePage from "@/features/people/ProfilePage";
import CompilerPage from "@/features/compiler/CompilerPage";
import PracticePage from "@/features/practice/PracticePage";
import ProblemPage from "@/features/practice/ProblemPage";
import LeaderboardPage from "@/features/ranking/LeaderboardPage";
import SettingsPage from "@/features/settings/SettingsPage";
import { DemoBar } from "@/features/demo/DemoBar";
import DemoPage from "@/features/demo/DemoPage";
import Index from "./pages/Index";
import Jobs from "./pages/Jobs";
import NotFound from "./pages/NotFound";

const LearnPage = lazy(() => import("@/features/learn/LearnPage"));
const CoursePage = lazy(() => import("@/features/learn/CoursePage"));
const LessonPage = lazy(() => import("@/features/learn/LessonPage"));
const TutorialPage = lazy(() => import("@/features/learn/TutorialPage"));
const VisualizerPage = lazy(() => import("@/features/visualizer/VisualizerPage"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // An answer like "not found" stays the same. Only a lost connection or a broken server is worth another try.
      retry: (count, error) => count < 2 && (!(error instanceof ApiError) || error.code === "offline"),
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <Toaster />
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/jobs" element={<Jobs />} />
        <Route path="/practice" element={<PracticePage />} />
        <Route path="/practice/problem/:slug" element={<ProblemPage />} />
        <Route path="/compiler" element={<CompilerPage />} />
        {/* Three small tasks had these addresses. One of them became a real problem, the others were the first steps. */}
        <Route path="/compiler/customers-without-orders" element={<Navigate to="/practice/problem/customers-without-orders" replace />} />
        <Route path="/compiler/sum-of-a-list" element={<Navigate to="/practice?difficulty=easy" replace />} />
        <Route path="/compiler/remove-repeats" element={<Navigate to="/practice?difficulty=easy" replace />} />
        <Route path="/learn" element={<LazyPage title="Learn"><LearnPage /></LazyPage>} />
        <Route path="/learn/course/:slug" element={<LazyPage title="Course"><CoursePage /></LazyPage>} />
        <Route path="/learn/course/:slug/:lesson" element={<LazyPage title="Lesson"><LessonPage /></LazyPage>} />
        <Route path="/learn/tutorial/:slug" element={<LazyPage title="Tutorial"><TutorialPage /></LazyPage>} />
        <Route path="/visualizer" element={<LazyPage title="Visualizer"><VisualizerPage /></LazyPage>} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/sign-in" element={<SignInPage />} />
        <Route path="/sign-up" element={<SignUpPage />} />
        <Route path="/forgot" element={<ForgotPage />} />
        <Route path="/second-step" element={<SecondStepPage />} />
        <Route path="/welcome" element={<WelcomePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/people/:username" element={<ProfilePage />} />
        <Route path="/admin/users" element={<AdminUsersPage />} />
        <Route path="/demo" element={<DemoPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <DemoBar />
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;

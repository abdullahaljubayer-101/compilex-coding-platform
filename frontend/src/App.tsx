import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router";
import { ApiError } from "@/api/client";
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
import TaskPage from "@/features/compiler/TaskPage";
import PracticePage from "@/features/practice/PracticePage";
import ProblemPage from "@/features/practice/ProblemPage";
import SettingsPage from "@/features/settings/SettingsPage";
import { DemoBar } from "@/features/demo/DemoBar";
import DemoPage from "@/features/demo/DemoPage";
import Index from "./pages/Index";
import Jobs from "./pages/Jobs";
import Leaderboard from "./pages/Leaderboard";
import Learn from "./pages/Learn";
import NotFound from "./pages/NotFound";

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
        <Route path="/compiler/:slug" element={<TaskPage />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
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

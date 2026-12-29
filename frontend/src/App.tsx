import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router";
import { ApiError } from "@/api/client";
import { routes } from "@/app/routes";
import { ScrollToTop } from "@/app/ScrollToTop";
import { Toasts } from "@/components/Toasts";
import { DemoBar } from "@/features/demo/DemoBar";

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
    <Toasts />
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        {routes.map((route) => (
          <Route key={route.path} {...route} />
        ))}
      </Routes>
      <DemoBar />
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;

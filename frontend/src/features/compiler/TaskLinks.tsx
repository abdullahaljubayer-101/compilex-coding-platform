import { languageNames, taskListSchema } from "@compilex/shared";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { api } from "@/api/client";
import { LoadFailed } from "@/components/LoadFailed";

export function TaskLinks() {
  const { data, error, refetch } = useQuery({ queryKey: ["tasks"], queryFn: () => api.get("/tasks", taskListSchema) });
  return (
    <section aria-labelledby="tasks" className="mt-12">
      <h2 id="tasks" className="text-2xl font-bold">
        Try the judge
      </h2>
      <p className="mt-2 mb-6 max-w-2xl text-muted-foreground">
        Three small tasks. Your answer runs on several tests, and some of them are hidden.
      </p>
      {error && <LoadFailed error={error} onRetry={() => void refetch()} />}
      <ul className="grid gap-4 md:grid-cols-3">
        {data?.tasks.map(({ slug, title, languages }) => (
          <li key={slug}>
            <Link
              to={`/compiler/${slug}`}
              className="group flex h-full items-center gap-4 rounded-xl border border-compilex-gray-dark bg-compilex-dark-lighter p-5 transition-colors hover:border-compilex-red-light focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-white">{title}</span>
                <span className="block text-sm text-muted-foreground">
                  {languages.map((language) => languageNames[language]).join(", ")}
                </span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground group-hover:text-white" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

import type { ComponentProps, ReactNode } from "react";
import { Page, PageHeading } from "@/components/Page";
import { cn } from "@/lib/utils";

interface InfoPageProps {
  title: string;
  about: ReactNode;
  /** The day of the last change, for texts that people agree to. */
  changedOn?: string;
  children: ReactNode;
}

/** A page to read, in lines that are not too long. */
export const InfoPage = ({ title, about, changedOn, children }: InfoPageProps) => (
  <Page title={title}>
    <article className="mx-auto max-w-3xl">
      <PageHeading title={title}>{about}</PageHeading>
      {changedOn && <p className="-mt-4 mb-10 text-sm text-muted-foreground">Last changed on {changedOn}</p>}
      <div className="space-y-10">{children}</div>
    </article>
  </Page>
);

export const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-4 leading-7 text-gray-200">
    <h2 className="text-xl text-white">{title}</h2>
    {children}
  </section>
);

export const List = ({ className, ...props }: ComponentProps<"ul">) => (
  <ul className={cn("list-disc space-y-2 pl-5 marker:text-compilex-red-light", className)} {...props} />
);

/** Names on the left and what belongs to them on the right, below each other on a phone. */
export const Facts = ({ facts }: { facts: [name: string, text: ReactNode][] }) => (
  <dl className="divide-y divide-compilex-gray-dark border-y border-compilex-gray-dark">
    {facts.map(([name, text]) => (
      <div key={name} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[11rem_1fr]">
        <dt className="font-medium text-white">{name}</dt>
        <dd>{text}</dd>
      </div>
    ))}
  </dl>
);

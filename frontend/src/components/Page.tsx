import { useEffect, type ReactNode } from "react";

/** The content of a page, between the header and the footer, and the title of the browser tab. */
export function Page({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} - CompileX`;
    return () => {
      document.title = "CompileX - Your All-in-One Coding Platform";
    };
  }, [title]);

  return <main className="flex-1 px-4 pt-28 pb-20">{children}</main>;
}

export function PageHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-8 space-y-2">
      <h1 className="text-3xl font-bold text-balance md:text-4xl">{title}</h1>
      {children && <p className="max-w-2xl text-muted-foreground">{children}</p>}
    </header>
  );
}

export function Loading({ what }: { what: string }) {
  return (
    <p role="status" className="animate-pulse py-16 text-center text-muted-foreground motion-reduce:animate-none">
      Loading {what}
    </p>
  );
}

import { Suspense, type ReactNode } from "react";
import { Fallback } from "@/components/Fallback";
import { Notice } from "@/components/Notice";
import { Loading, Page } from "@/components/Page";
import { TextButton } from "@/components/TextLink";

/** Holds a page that is downloaded when somebody opens it, so the other pages do not get slower by it. */
export const LazyPage = ({ title, children }: { title: string; children: ReactNode }) => (
  <Fallback instead={<NotLoaded title={title} />}>
    <Suspense
      fallback={
        <Page title={title}>
          <Loading what="the page" />
        </Page>
      }
    >
      {children}
    </Suspense>
  </Fallback>
);

/** Without a connection, or when a new version of the site has come out meanwhile. */
const NotLoaded = ({ title }: { title: string }) => (
  <Page title={title}>
    <div className="mx-auto max-w-2xl">
      <Notice kind="error">
        <p>This page could not be loaded. Please check your connection.</p>
        <TextButton onClick={() => window.location.reload()}>Try again</TextButton>
      </Notice>
    </div>
  </Page>
);

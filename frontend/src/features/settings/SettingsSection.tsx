import type { ReactNode } from "react";
import { Panel } from "@/components/ui/panel";

interface SettingsSectionProps {
  /** Other pages link to a section with it, like `/settings#two-step`. */
  id: string;
  title: string;
  about: string;
  children: ReactNode;
}

export function SettingsSection({ id, title, about, children }: SettingsSectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="grid scroll-mt-24 gap-4 lg:grid-cols-[17rem_1fr] lg:gap-10">
      <div className="lg:pt-2">
        <h2 id={`${id}-title`} className="text-xl font-semibold">
          {title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{about}</p>
      </div>
      <Panel>{children}</Panel>
    </section>
  );
}

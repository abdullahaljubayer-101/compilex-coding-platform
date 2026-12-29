import type { Role } from "@compilex/shared";
import { Link } from "react-router";
import { messageOf } from "@/api/client";
import { useEnterDemo, useMe } from "@/api/me";
import { Notice } from "@/components/Notice";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";

const steps: Record<Role, { title: string; text: string; to: string; label: string }> = {
  learner: {
    title: "Your applications",
    text: "See where your applications stand, and look after your CVs.",
    to: "/applications",
    label: "See your applications",
  },
  employer: { title: "Your jobs", text: "Post a job, and answer the people who have applied.", to: "/employer", label: "Go to your jobs" },
  admin: { title: "Approvals", text: "Companies and jobs wait for your yes before others see them.", to: "/admin/approvals", label: "Go to the approvals" },
};

/** What the reader can do next to searching. */
export function NextStep() {
  const { me, user } = useMe();
  // Nothing until we know who it is, so no box changes under the mouse.
  if (!me) return null;
  if (!user) return <ForEmployers />;
  const { title, text, to, label } = steps[user.role];
  return (
    <Panel className="space-y-3 sm:p-5">
      <h2 className="font-semibold">{title}</h2>
      <p className="text-sm text-muted-foreground">{text}</p>
      <Button asChild variant="outline" className="w-full">
        <Link to={to}>{label}</Link>
      </Button>
    </Panel>
  );
}

function ForEmployers() {
  const enterDemo = useEnterDemo();
  return (
    <Panel className="space-y-3 sm:p-5">
      <h2 className="font-semibold">Are you looking for people?</h2>
      <p className="text-sm text-muted-foreground">Try it in the demo: post a job, approve it, apply for it and answer. It takes a few minutes and needs no account.</p>
      <Button
        variant="outline"
        className="w-full"
        disabled={enterDemo.isPending}
        onClick={() => enterDemo.mutate({ role: "employer", goTo: "/employer" })}
      >
        Try it as an employer
      </Button>
      {enterDemo.error && <Notice kind="error">{messageOf(enterDemo.error)}</Notice>}
      <p className="text-sm">
        <TextLink to="/sign-up?next=%2Femployer">Create an account</TextLink>
      </p>
    </Panel>
  );
}

import type { Role } from "@compilex/shared";
import type { ReactNode } from "react";
import { SignedInPage, type SignedInUser } from "@/app/SignedInPage";
import { Notice } from "@/components/Notice";
import { PageHeading } from "@/components/Page";
import { TextLink } from "@/components/TextLink";

const names: Record<Role, string> = { learner: "learners", employer: "employers", admin: "admins" };

interface RolePageProps {
  title: string;
  role: Role;
  /** Shown to everyone with an account, also to those who cannot go on. */
  about?: ReactNode | ((user: SignedInUser) => ReactNode);
  children: (user: SignedInUser) => ReactNode;
}

/** A page for one role. Others learn why it stays closed. The API refuses them too. */
export const RolePage = ({ title, role, about, children }: RolePageProps) => (
  <SignedInPage title={title}>
    {(user) => (
      <>
        <PageHeading title={title}>{typeof about === "function" ? about(user) : about}</PageHeading>
        {user.role !== role && (
          <Notice>
            <p>This page is only for {names[role]}.</p>
            {user.isDemo && <p>You can change your role in the bar at the end of the screen.</p>}
          </Notice>
        )}
        {user.role === role && user.needsTwoStep && (
          <Notice>
            <p>This page shows personal data. Please turn on two-step sign-in first.</p>
            <TextLink to="/settings#two-step">Turn it on in the settings</TextLink>
          </Notice>
        )}
        {user.role === role && !user.needsTwoStep && children(user)}
      </>
    )}
  </SignedInPage>
);

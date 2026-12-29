import { SignedInPage } from "@/app/SignedInPage";
import { PageHeading } from "@/components/Page";
import { DeleteAccount } from "./DeleteAccount";
import { Devices } from "./Devices";
import { ChangePassword } from "./ChangePassword";
import { ProfileForm } from "./ProfileForm";
import { SettingsSection } from "./SettingsSection";
import { TwoStep } from "./TwoStep";

export default function SettingsPage() {
  return (
    <SignedInPage title="Settings">
      {(user) => (
        <>
          <PageHeading title="Settings">
            You are signed in as <span className="wrap-anywhere text-white">{user.email}</span>.
          </PageHeading>
          <div className="space-y-12">
            <SettingsSection id="profile" title="Profile" about="What other people see of you. Your email address is never part of it.">
              <ProfileForm user={user} />
            </SettingsSection>
            <SettingsSection id="password" title="Password" about="A new password signs you out on all other devices.">
              <ChangePassword user={user} />
            </SettingsSection>
            <SettingsSection
              id="two-step"
              title="Two-step sign-in"
              about="Besides your password, you enter a code from an app on your phone. A stolen password alone is then useless."
            >
              <TwoStep user={user} />
            </SettingsSection>
            <SettingsSection id="devices" title="Devices" about="Where your account is signed in right now.">
              <Devices />
            </SettingsSection>
            <SettingsSection id="delete" title="Delete account" about="Removes everything of you from CompileX.">
              <DeleteAccount user={user} />
            </SettingsSection>
          </div>
        </>
      )}
    </SignedInPage>
  );
}

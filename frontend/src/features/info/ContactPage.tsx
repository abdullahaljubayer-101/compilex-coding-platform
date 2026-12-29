import { TextLink } from "@/components/TextLink";
import { InfoPage, Section } from "./InfoPage";
import { owner, repository } from "./owner";
import { OutsideLink, OwnerLines } from "./OwnerLines";

export default function ContactPage() {
  return (
    <InfoPage title="Contact" about="Most things can be solved right here. For everything else, this is where to write.">
      <Section title="You cannot sign in">
        <p>
          <TextLink to="/forgot">Choose a new password</TextLink>, or sign in with a code that we send to your email address. The code can land in the
          spam folder. At most 3 codes go to one address in 15 minutes.
        </p>
      </Section>
      <Section title="You want to change or delete your data">
        <p>
          Your name, your profile and who can see it are in the <TextLink to="/settings">settings</TextLink>. "Delete my account" is there too, and it
          works at once. The <TextLink to="/privacy">privacy page</TextLink> says what goes and what stays.
        </p>
      </Section>
      <Section title="Something is broken, or a problem or lesson is wrong">
        <p>
          <OutsideLink to={`${repository}/issues`}>Write it down on GitHub</OutsideLink>. Say what you did, what you saw, and what you expected.
          Everybody can read what stands there, so leave out everything private.
        </p>
      </Section>
      {(owner.email ?? owner.links.length > 0) && (
        <Section title="Write to us">
          <OwnerLines />
        </Section>
      )}
    </InfoPage>
  );
}

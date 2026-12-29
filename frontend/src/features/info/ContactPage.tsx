import { TextLink } from "@/components/TextLink";
import { InfoPage, Section } from "./InfoPage";
import { owner, repository } from "./owner";
import { OutsideLink, OwnerEmail, OwnerLinks } from "./OwnerLines";

export default function ContactPage() {
  return (
    <InfoPage title="Contact" about="Most things can be solved right here. For everything else, write to me.">
      <Section title="Write to me">
        <p>
          I am {owner.name}, {owner.title}, and I run CompileX. My email address is <OwnerEmail />.
        </p>
        <OwnerLinks />
      </Section>
      <Section title="You cannot sign in">
        <p>
          <TextLink to="/forgot">Choose a new password</TextLink>, or sign in with a code that the site sends to your email address. The code can land in the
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
          Everybody can read what stands there, so send everything private by email.
        </p>
      </Section>
    </InfoPage>
  );
}

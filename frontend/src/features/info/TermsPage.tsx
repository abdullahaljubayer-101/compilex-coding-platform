import { TextLink } from "@/components/TextLink";
import { InfoPage, List, Section } from "./InfoPage";
import { owner, repository } from "./owner";
import { OutsideLink, OwnerEmail } from "./OwnerLines";

export default function TermsPage() {
  return (
    <InfoPage title="Terms" changedOn="29 December 2026" about="The rules for using CompileX, in plain words. Whoever uses the site agrees to them.">
      <Section title="What you get">
        <p>
          CompileX is a free portfolio project. I, {owner.name}, run it as a person, and there is no company behind it. It costs nothing, and nothing here
          asks for money. Its free computing time, emails and AI answers have limits for each day.
        </p>
        <p>
          I take care, but I cannot promise that the site always works, that nothing gets lost, or that everything on it is right. It can change or
          end. So keep a copy of code that matters to you.
        </p>
      </Section>
      <Section title="Your account">
        <List>
          <li>Use an email address that belongs to you, and keep your password and codes to yourself.</li>
          <li>Present only a company that you may speak for, and post only jobs that really exist.</li>
          <li>Upload only your own CV.</li>
          <li>
            You can delete your account at any time. The <TextLink to="/privacy">privacy page</TextLink> says what goes and what stays.
          </li>
        </List>
      </Section>
      <Section title="What is not allowed">
        <List>
          <li>attacking the site or others with it, or trying to get around its limits</li>
          <li>using the free machines for something other than learning to code, like mining coins</li>
          <li>texts or files that are against the law, hurt or threaten somebody, or hold harmful programs</li>
          <li>pretending to be somebody else, or sending advertising</li>
          <li>collecting data about the people here</li>
        </List>
        <p>
          Admins read a company and each of its jobs before others see them, and can say no. They can also suspend an account that breaks these rules.
        </p>
      </Section>
      <Section title="What you write">
        <p>
          Your code, your texts and your CV stay yours. The site stores them and shows them only where the site needs it, for example your note to the employer
          you apply to. The code of the site itself is open, with its own license: <OutsideLink to={repository}>see it on GitHub</OutsideLink>.
        </p>
      </Section>
      <Section title="The assistant">
        <p>
          <strong>The assistant is only for people who are 18 or older.</strong> The AI companies behind it ask for that. Before the first question,
          you confirm your age and agree to a notice about who gets your text.
        </p>
        <p>An AI makes mistakes. Check an answer before you use it, and do not rely on it for anything important.</p>
      </Section>
      <Section title="Samples">
        <p>
          People, companies and jobs with the label "Sample" are made up. Their answers are automatic, and nobody can get hired there. If a name is like
          a real one, that is by chance.
        </p>
      </Section>
      <Section title="Changes and questions">
        <p>
          When these rules change, the date at the top changes too. If you have a question, write to <OwnerEmail />.
        </p>
      </Section>
    </InfoPage>
  );
}

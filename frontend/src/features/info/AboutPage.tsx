import { TextLink } from "@/components/TextLink";
import { Facts, InfoPage, List, Section } from "./InfoPage";
import { owner, repository, team } from "./owner";
import { OutsideLink, OwnerLinks } from "./OwnerLines";

export default function AboutPage() {
  return (
    <InfoPage title="About" about="CompileX is one place to write code, let tests judge it, learn what was missing, and take the next step to a job.">
      <Section title="What the idea is">
        <p>
          Reading about code is easy, and writing it is where the questions start. So everything here leads to an editor: a problem has tests, a lesson
          has a quiz and a fitting problem, and a test that fails shows what came out and what should have come out, unless it is one of the hidden ones.
        </p>
        <p>
          CompileX is a free portfolio project. It costs nothing, it has no ads, and its code is open:{" "}
          <OutsideLink to={repository}>read it on GitHub</OutsideLink>. The pages use an API of their own, and{" "}
          <OutsideLink to="/api/docs">its reference</OutsideLink> lists everything that it can do.
        </p>
      </Section>
      <Section title="Who made it">
        <p>
          CompileX started as a university team project. Four of us built the first version, a frontend with mock data:
        </p>
        <Facts facts={team.map(({ name, part }) => [name, part])} />
        <p>
          Then I, {owner.name}, rebuilt it as the full-stack app that it is now. I am a {owner.title}, and I run this site.
        </p>
        <OwnerLinks />
      </Section>
      <Section title="What is real, and what is made up">
        <p>An empty site shows nothing. That is why a small sample world lives here, and everybody sees it. It always has the label "Sample".</p>
        <List>
          <li>
            <strong>Made up:</strong> 40 people with their points, the companies and jobs with the label, and the automatic answers to applications for
            these jobs. Nobody can get hired there.
          </li>
          <li>
            <strong>Real:</strong> your code runs for real, on real tests. The lessons, problems and tutorials are written for this site, and every
            example in them is tested. People and jobs without the label come from real accounts, or from your own demo visit.
          </li>
        </List>
      </Section>
      <Section title="How your code runs">
        <p>
          Code from strangers is dangerous for a server. Here each run gets a small closed machine of its own, without a way to the internet and with
          limits for time and memory. Afterwards the machine is thrown away. The computing time is free and has a limit for each day, so now and then
          the site asks you to come back later.
        </p>
      </Section>
      <Section title="Look around">
        <p>
          <TextLink to="/demo">The demo</TextLink> opens with one click, as a learner, an employer or an admin. If something is wrong or missing,{" "}
          <TextLink to="/contact">tell me</TextLink>.
        </p>
      </Section>
    </InfoPage>
  );
}

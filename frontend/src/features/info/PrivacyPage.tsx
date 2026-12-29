import { assistantCompanies, codeMinutes, maxChats } from "@compilex/shared";
import { TextLink } from "@/components/TextLink";
import { Facts, InfoPage, List, Section } from "./InfoPage";
import { owner } from "./owner";
import { OwnerEmail } from "./OwnerLines";

const aiCompanies = new Intl.ListFormat("en").format(assistantCompanies);

/** Every sentence here describes what the code does. Whoever changes that code changes the sentence too. */
export default function PrivacyPage() {
  return (
    <InfoPage title="Privacy" changedOn="30 December 2026" about="What CompileX stores about you, for how long, who gets it, and how you get rid of it.">
      <Section title="In short">
        <p>
          CompileX is a free portfolio project. I, {owner.name}, run it as a person, and there is no company behind it. So I am the one who answers for
          your data. The people, companies and jobs with the label "Sample" are made up.
        </p>
        <List>
          <li>There are no ads, no statistics about visitors and no cookies that follow you.</li>
          <li>You can look at everything without an account. The demo needs no name and no email address.</li>
          <li>What you save belongs to your account, and "Delete my account" removes it at once.</li>
          <li>The site uses some outside services, and they get some data. They are listed below.</li>
        </List>
      </Section>

      <Section title="When you only look around">
        <p>
          Every server needs the IP address of a visitor to send an answer. The site never stores the address itself. Some things have a limit, like "30 demo
          visits a day". To count them, it stores a scrambled form of the address, which nobody can make without a secret key. Most of these counters are
          deleted the next night, and those for running code and for questions to the assistant after about 30 days.
        </p>
        <p>
          When something breaks, the log of the site keeps a technical description of the error. Vercel, where the site runs,
          also keeps technical records of visits for a short time.
        </p>
      </Section>

      <Section title="In the demo">
        <p>
          The demo makes three users for you with made-up names. What you do as one of them, a CV that you upload included, is seen only in your own
          visit. The visit ends after 24 hours at the latest. Every night the site deletes the visits that are over, and those that nobody has used for 2 hours.
        </p>
      </Section>

      <Section title="With an account">
        <Facts
          facts={[
            ["Login", "Your email address and your password. The login service of Supabase keeps the password in a scrambled form, and I cannot read it."],
            ["Profile", "Your name, your user name, your role, and what you write about yourself with your links."],
            ["Sign-ins", "For each device a name like \"Chrome on Windows\", and when it signed in and was last used. It is deleted when you sign out, or 30 days after the last use."],
            ["Email codes", `A scrambled form of the code, and in encrypted form what belongs to it, like the name for a new account. A code works for ${codeMinutes} minutes and is deleted the next night.`],
            ["Two-step sign-in", "If you turn it on: the key of your app in encrypted form, and your recovery codes in a scrambled form."],
            ["Practice and lessons", "The code you submit with its result, drafts, bookmarks, started courses and passed lessons, points, active days, badges, and whom you follow."],
            ["Jobs", "As a learner your CVs, your notes and your applications with each step. As an employer your company, your jobs and your answers."],
            ["Assistant", `Your last ${maxChats} chats, and that you have agreed to the notice.`],
            ["Admins", "What an admin changes, and each CV that an admin opens, is written into a log with the name of the admin."],
          ]}
        />
        <p>What has no time here stays until you delete it or your account. Results of runs are kept for 30 days without a name, so the same code does not have to run twice.</p>
      </Section>

      <Section title="Who can see what">
        <List>
          <li>
            <strong>Everybody with an account</strong> can see your profile: name, user name, role, what you wrote about yourself, and since when you are
            here. For learners also points, badges, solved problems, courses, and how many people you follow. You can hide all of it in the{" "}
            <TextLink to="/settings">settings</TextLink>. A company and its jobs are open to everybody with an account after an admin has said yes.
            Signed-out and demo visitors see nothing of real people.
          </li>
          <li>
            <strong>An employer</strong> to whom you apply sees your name, your note and that CV, and your profile if it is not hidden. Not your email
            address.
          </li>
          <li>
            <strong>Admins</strong> see your email address and your role, and can open a CV that belongs to an application. No page shows them your code,
            your drafts or your chats.
          </li>
          <li>
            <strong>I</strong> look after the database, and could read there what is not scrambled or encrypted.
          </li>
        </List>
      </Section>

      <Section title="Outside services that get data">
        <Facts
          facts={[
            ["Vercel", "Runs the site, so all requests go through it. It also runs your code, in a closed machine that gets only the code, its input and the tests."],
            ["Supabase", "Keeps the database, the logins and the CV files."],
            ["Google Gmail", "Sends the emails of the site, so it gets your address and the text: codes, and short notes like \"Your password was changed\"."],
            [
              "AI companies",
              <>
                Only when you ask the assistant. One of {aiCompanies} gets your question, the chat before it and, next to a problem, the text of the
                problem. Your own name, email addresses and phone numbers are taken out first. Google can use the text to improve its products, and people
                there may read it. Vercel and OpenRouter pass it on to the company that runs the AI model, and one of those at OpenRouter may keep it and train its AI with it. Google is asked last, and only for visitors from countries where its free plan may be used. For that, the site looks at the
                country of your connection and does not store it. The <TextLink to="/assistant">assistant</TextLink> shows a notice with all details before
                the first question.
              </>,
            ],
          ]}
        />
        <p>
          These companies have rules of their own about what they keep, and some of them use other companies for their work, like the ones that run the AI
          models. I give your data to nobody else.
        </p>
      </Section>

      <Section title="Cookies and the memory of your browser">
        <Facts
          facts={[
            ["Cookie for the sign-in", "Remembers that you are signed in. It ends 30 days after you sign in, or when you sign out."],
            ["Cookie for the demo", "Brings you back to the same demo visit. It ends after 24 hours."],
            ["Texts in this tab", "Code and answers that you have not sent yet. They are gone when you close the tab, or when you sign out of an account."],
            ["The list on your first page", "Whether you have closed the list with first steps. It stays in this browser until you open the list again or delete your account."],
          ]}
        />
        <p>Nothing of this is there to follow you, so there is also no banner that asks.</p>
      </Section>

      <Section title={'What "Delete my account" does'}>
        <p>You find it in the settings. It asks for your password, and for a code if you use two-step sign-in. Then this is gone at once:</p>
        <List>
          <li>your profile, all sign-ins and two-step sign-in</li>
          <li>your code, drafts, bookmarks, lessons, points, badges and follows</li>
          <li>your chats with the assistant</li>
          <li>your CVs and applications, also for the employers who had them</li>
          <li>as an employer: your company, its jobs and your sample company</li>
        </List>
        <p>This stays:</p>
        <List>
          <li>
            <strong>Your login</strong>, which is your email address and your password. Some of my other demo apps use the same list of logins. If you sign in here
            again, you start with an empty account. If you want your login deleted too, write to me at <OwnerEmail />. That ends the login for my other
            demo apps that use the same list too.
          </li>
          <li>
            <strong>Entries in the log of the admins</strong>, but without your name.
          </li>
          <li>
            <strong>The history of people who have applied to one of your jobs.</strong> They keep the title of the job and the name of the company.
          </li>
          <li>
            <strong>Counters and results without a name</strong>, for about 30 days.
          </li>
          <li>
            <strong>What has left this site already:</strong> an email in your mailbox, a CV that an employer has saved, or a question that an AI company
            has received.
          </li>
        </List>
        <p>An email tells you that the account was deleted. A file of a CV can take until the next night when the storage does not answer.</p>
      </Section>

      <Section title="Questions">
        <p>
          Write to me at <OwnerEmail />.
        </p>
      </Section>
    </InfoPage>
  );
}

import { agreementSchema, assistantCompanies, noticeVersion } from "@compilex/shared";
import { useId } from "react";
import { useAgree } from "@/api/assistant";
import { Notes } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { useForm } from "@/lib/use-form";

const companies = new Intl.ListFormat("en", { type: "disjunction" }).format(assistantCompanies);

/** Everyone reads this before the first question, because the text leaves our site. */
export function Agreement({ isDemo, Heading = "h2" }: { isDemo: boolean; Heading?: "h2" | "h3" }) {
  const agree = useAgree();
  const id = useId();
  const { form, errors, message, isBusy } = useForm({
    schema: agreementSchema,
    read: (data) => ({ version: noticeVersion, isAdult: data.get("isAdult") === "on" }),
    submit: agree,
  });
  return (
    <Panel aria-labelledby={`${id}-title`} className="space-y-5 sm:p-6">
      <Heading id={`${id}-title`} className="text-xl font-semibold">
        Before your first question
      </Heading>
      <ul className="list-disc space-y-2 pl-5 leading-7 marker:text-compilex-red-light">
        <li>
          Your text goes to an AI company: {companies}. We take the first one that has a free answer right now. Vercel and OpenRouter pass it on to
          the company that runs the AI model.
        </li>
        <li>
          Before that, we take out email addresses, phone numbers in common forms (like +880 1712 345678, 01712345678 or 555-123-4567) and your
          name from your profile: the whole name, and each part of it with 3 letters or more, also with an "s" at the end. A part that is also a
          common word, like "Will", goes only when it has a capital letter. In blocks of code, only the whole name goes.
        </li>
        <li>
          <strong>Google can use it to improve its products, and people there may read it.</strong> We ask Google last.
        </li>
        <li>
          <strong>One of the free models at OpenRouter belongs to a company that may keep your text and train its AI with it.</strong> We ask it
          only when the ones before it have no free answer.
        </li>
        <li>
          Groq and Cloudflare say that they do not train an AI with it. Vercel says the same about texts for AI models, although its general terms
          for free accounts allow training with content.
        </li>
        <li>
          We never send your profile, a CV or an application. We cannot find the names of other people, so please write nothing private or
          secret, also not about others.
        </li>
        <li>An AI makes mistakes. Check an answer before you use it.</li>
        <li>
          {isDemo
            ? "Your chats are kept until this demo visit ends. Only you can read them, and you can delete them."
            : "Your chats are kept in your account. Only you can read them, and you can delete them."}
        </li>
      </ul>
      <form {...form} className="space-y-5">
        <div className="space-y-2">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              name="isAdult"
              aria-invalid={errors["isAdult"] ? true : undefined}
              aria-describedby={errors["isAdult"] && `${id}-error`}
              className="mt-0.5 size-5 shrink-0 accent-compilex-red-dark"
            />
            <span>I have read this, and I am 18 or older</span>
          </label>
          <Notes id={id} error={errors["isAdult"]} />
        </div>
        {message && <Notice kind="error">{message}</Notice>}
        <Button type="submit" disabled={isBusy}>
          Agree and go on
        </Button>
      </form>
    </Panel>
  );
}

import type { ContentField, ContentItem, ContentType } from "@compilex/shared";
import { useRef, useState } from "react";
import { useParams } from "react-router";
import { z } from "zod";
import { useContentItem, useResetContent, useSaveTexts, useSetHidden } from "@/api/content";
import { RolePage } from "@/app/RolePage";
import { Confirm } from "@/components/Confirm";
import { Field, TextField } from "@/components/Field";
import { LoadFailed } from "@/components/LoadFailed";
import { Notice } from "@/components/Notice";
import { Loading } from "@/components/Page";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { useForm } from "@/lib/use-form";
import { ContentBadges } from "./labels";

const typeNames: Record<ContentType, string> = { problem: "Problem", course: "Course", lesson: "Lesson", tutorial: "Tutorial" };

const pageOf = (type: ContentType, slug: string) =>
  type === "problem" ? `/practice/problem/${slug}` : type === "lesson" ? `/learn/course/${slug.replace(".", "/")}` : `/learn/${type}/${slug}`;

const EditContentPage = () => (
  <RolePage title="Change a page" role="admin">
    {({ isDemo }) => <Loaded isDemo={isDemo} />}
  </RolePage>
);

export default EditContentPage;

function Loaded({ isDemo }: { isDemo: boolean }) {
  const { type = "", slug = "" } = useParams();
  const { data, error, refetch } = useContentItem(type, slug);
  if (error) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading what="the texts" />;
  return <Editor key={`${type}/${slug}`} loaded={data} isDemo={isDemo} />;
}

function Editor({ loaded, isDemo }: { loaded: ContentItem; isDemo: boolean }) {
  // What the last answer of the API said. It never changes by itself, so nobody overwrites what somebody else has written.
  const [item, setItem] = useState(loaded);
  const [resets, setResets] = useState(0);
  const [news, setNews] = useState("");
  const { mutateAsync: setHidden } = useSetHidden(item);
  const { mutateAsync: reset } = useResetContent(item);
  const { type, slug, title, isHidden, canHide, mustStay, updatedAt } = item;

  async function toggle() {
    setNews("");
    setItem(await setHidden({ isHidden: !isHidden, seen: updatedAt }));
    setNews(isHidden ? "It is shown again." : "It is hidden.");
  }

  async function bringBack() {
    if (updatedAt === null) return;
    setNews("");
    setItem(await reset({ seen: updatedAt }));
    setResets(resets + 1);
    setNews("The original is back.");
  }

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <p>
          <TextLink to={`/admin/content?kind=${type === "problem" ? "problems" : type === "tutorial" ? "tutorials" : "courses"}`}>Back to the list</TextLink>
        </p>
        <h2 className="flex flex-wrap items-center gap-3 text-2xl font-semibold wrap-anywhere">
          {typeNames[type]}: {title} <ContentBadges {...item} />
        </h2>
        <p className="max-w-prose text-sm text-muted-foreground">
          {isDemo ? "Only you see what you change here, until this demo visit is over." : "Everyone sees what you change here, as soon as you save it."} Code,
          examples, tests and which answer is right stay as they are, because tests have checked them.
        </p>
        <div className="flex flex-wrap items-start gap-3">
          {isHidden ? (
            <p className="text-sm">Nobody can open its page while it is hidden.</p>
          ) : (
            <TextLink to={pageOf(type, slug)} className="py-1.5 text-sm">
              Open its page
            </TextLink>
          )}
          {canHide && mustStay && !isHidden && <p className="py-1.5 text-sm text-muted-foreground">{mustStay}</p>}
          {canHide && (isHidden || !mustStay) && (
            <Confirm
              label={isHidden ? "Show it again" : "Hide it"}
              question={
                isHidden
                  ? "It comes back to its list, with everything that people did in it."
                  : "It leaves its list, and nobody can open it. What people did in it stays, and their points too. You can show it again at any time."
              }
              yes={isHidden ? "Yes, show it" : "Yes, hide it"}
              no="Cancel"
              act={toggle}
            />
          )}
          {updatedAt !== null && (
            <Confirm
              label="Back to the original"
              question="All your changes of this page go away, also those that are not saved yet."
              yes="Yes, bring it back"
              no="Cancel"
              act={bringBack}
            />
          )}
        </div>
        <p role="status" aria-label="What has changed" className="text-sm text-green-300 empty:hidden">
          {news}
        </p>
      </div>
      <TextForm key={resets} item={item} onSaved={setItem} />
    </div>
  );
}

const textsSchema = z.record(z.string(), z.string());

function TextForm({ item, onSaved }: { item: ContentItem; onSaved: (item: ContentItem) => void }) {
  const { mutateAsync: save } = useSaveTexts(item);
  const { form, errors, message, isBusy, isDone, forgetError } = useForm({
    schema: textsSchema,
    submit: async (texts) => onSaved(await save({ texts, seen: item.updatedAt })),
  });
  const groups = [...new Set(item.fields.map(({ group }) => group))];
  return (
    <form {...form} className="space-y-6">
      <p className="max-w-prose text-sm text-muted-foreground">
        Words between `backticks` are shown as code, words between **two stars** are bold, and lines that start with "- " become a list.
      </p>
      {groups.map((group) => (
        <Panel key={group} className="space-y-5">
          <fieldset className="space-y-5">
            <legend className="mb-5 text-lg font-semibold">{group}</legend>
            {item.fields
              .filter((field) => field.group === group)
              .map((field) => (
                <EditField key={field.key} field={field} error={errors[field.key]} onReplaced={() => forgetError(field.key)} />
              ))}
          </fieldset>
        </Panel>
      ))}
      {message && <Notice kind="error">{message}</Notice>}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg" disabled={isBusy}>
          Save
        </Button>
        <p role="status" aria-label="Saving" className="text-sm text-green-300 empty:hidden">
          {isDone && "Saved."}
        </p>
      </div>
    </form>
  );
}

function EditField({ field, error, onReplaced }: { field: ContentField; error: string | undefined; onReplaced: () => void }) {
  const { key, label, kind, text, original, outdated } = field;
  const wrapper = useRef<HTMLDivElement>(null);
  const props = { name: key, label, defaultValue: text, error };

  function replaceBy(other: string) {
    const input = wrapper.current?.querySelector<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
    if (!input) return;
    input.value = other;
    onReplaced();
    input.focus();
  }

  return (
    <div ref={wrapper} className="space-y-2">
      {kind === "line" ? (
        <Field {...props} />
      ) : (
        <TextField
          {...props}
          rows={Math.min(14, Math.max(3, Math.ceil(text.length / 90) + text.split("\n").length))}
          {...(kind === "paragraphs" && { hint: "An empty line begins a new paragraph." })}
        />
      )}
      {text !== original && <Other summary="The original" about={label} text={original} onUse={() => replaceBy(original)} />}
      {outdated !== null && (
        <>
          <p className="text-sm text-amber-200">The original has changed after your change, so your text is no longer shown. When you save, it goes away.</p>
          <Other summary="Your older text" about={label} text={outdated} onUse={() => replaceBy(outdated)} />
        </>
      )}
    </div>
  );
}

const Other = ({ summary, about, text, onUse }: { summary: string; about: string; text: string; onUse: () => void }) => (
  <details className="rounded-md border border-compilex-gray-dark px-4 py-2 text-sm">
    <summary className="cursor-pointer rounded-sm text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden">
      {summary}
      <span className="sr-only">: {about}</span>
    </summary>
    <p className="py-3 wrap-anywhere whitespace-pre-line">{text}</p>
    <Button type="button" variant="outline" size="sm" className="mb-2" onClick={onUse} aria-label={`Use this text: ${about}`}>
      Use this text
    </Button>
  </details>
);

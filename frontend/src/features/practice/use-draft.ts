import { useEffect, useState } from "react";
import { useSaveServerDraft } from "@/api/practice";
import type { CodeLanguage } from "@/features/code/CodeEditor";
import { forgetDraft, readDraft, saveDraft } from "@/lib/drafts";
import { createDraftSaver, type DraftState } from "./draft-saver";

interface Options {
  slug: string;
  language: CodeLanguage;
  /** The code to begin with. */
  starter: string;
  /** What the account knows, or undefined when nobody is signed in. */
  saved: string | undefined;
  isSignedIn: boolean;
}

/**
 * The code of one problem in one language. Each change is kept in this tab at once and in the account a moment later.
 * As soon as the account has it, the tab forgets it. So whatever is in the tab is newer than what the account knows.
 */
export function useDraft({ slug, language, starter, saved, isSignedIn }: Options) {
  const name = `problem:${slug}:${language}`;
  const [code, setCode] = useState(() => readDraft(name) ?? saved ?? starter);
  const [state, setState] = useState<DraftState>({ status: "clean" });
  const saveInAccount = useSaveServerDraft(slug);

  const [saver] = useState(() =>
    createDraftSaver(async (text) => {
      await saveInAccount(language, text === starter ? null : text);
      if (readDraft(name) === text) forgetDraft(name);
    }, setState),
  );

  useEffect(() => {
    if (!isSignedIn) return;
    // Something that this tab kept from before the sign-in, or from before a reload.
    const kept = readDraft(name);
    if (kept !== null) saver.change(kept);
    const saveNow = () => void saver.flush();
    const onHide = () => document.visibilityState === "hidden" && saveNow();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      saveNow();
    };
  }, [isSignedIn, name, saver]);

  return {
    code,
    state,
    change: (next: string) => {
      setCode(next);
      saveDraft(name, next);
      if (isSignedIn) saver.change(next);
    },
  };
}

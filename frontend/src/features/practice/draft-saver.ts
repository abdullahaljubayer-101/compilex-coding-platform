/** What the person sees about the draft. */
export type DraftState = { status: "clean" | "changed" | "saved" } | { status: "failed"; error: unknown };

const pauseMs = 1_500;

/**
 * Saves a text a moment after the last change, one request after the other, so an old text never replaces a newer one.
 * What failed is tried again with the next change.
 */
export function createDraftSaver(save: (text: string) => Promise<void>, tell: (state: DraftState) => void) {
  let waiting: string | null = null;
  let isSaving = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function flush(): Promise<void> {
    clearTimeout(timer);
    if (isSaving || waiting === null) return;
    const text = waiting;
    waiting = null;
    isSaving = true;
    try {
      await save(text);
      if (waiting === null) tell({ status: "saved" });
    } catch (error) {
      waiting ??= text;
      tell({ status: "failed", error });
      return;
    } finally {
      isSaving = false;
    }
    await flush();
  }

  return {
    change(text: string) {
      waiting = text;
      tell({ status: "changed" });
      clearTimeout(timer);
      timer = setTimeout(() => void flush(), pauseMs);
    },
    /** At once, for example because the page closes. */
    flush,
  };
}

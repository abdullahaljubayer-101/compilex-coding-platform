const prefix = "compilex-draft:";

/** Text that a person has not saved yet. It stays in this tab, also through a sign-in, and is gone when the tab closes. */
export function readDraft(name: string): string | null {
  try {
    return sessionStorage.getItem(prefix + name);
  } catch {
    // Some browsers refuse it, for example in a private window. Then nothing is remembered.
    return null;
  }
}

export function saveDraft(name: string, text: string): void {
  try {
    sessionStorage.setItem(prefix + name, text);
  } catch {
    // The same.
  }
}

export function forgetDraft(name: string): void {
  try {
    sessionStorage.removeItem(prefix + name);
  } catch {
    // The same.
  }
}

export function clearDrafts(): void {
  try {
    for (const key of Object.keys(sessionStorage)) if (key.startsWith(prefix)) sessionStorage.removeItem(key);
  } catch {
    // The same.
  }
}

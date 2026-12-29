import { useState } from "react";
import type { SignedInUser } from "@/app/SignedInPage";

const keyOf = ({ username }: SignedInUser) => `compilex-closed-list:${username}`;

/** A real person closes the list for good on this device. In the demo it is there again in the next visit. */
const storageOf = ({ isDemo }: SignedInUser) => (isDemo ? sessionStorage : localStorage);

function isClosed(user: SignedInUser): boolean {
  try {
    return storageOf(user).getItem(keyOf(user)) !== null;
  } catch {
    // Some browsers refuse it, for example in a private window. Then nothing is remembered.
    return false;
  }
}

function remember(user: SignedInUser, isOpen: boolean): void {
  try {
    if (isOpen) storageOf(user).removeItem(keyOf(user));
    else storageOf(user).setItem(keyOf(user), "yes");
  } catch {
    // The same.
  }
}

/** When an account is deleted, its name should not stay on this device. */
export const forgetClosedList = (user: SignedInUser) => remember(user, true);

/** Whether a person wants to see the list of first steps. */
export function useOpenList(user: SignedInUser) {
  const [isOpen, setIsOpen] = useState(() => !isClosed(user));
  return {
    isOpen,
    toggle: () => {
      remember(user, !isOpen);
      setIsOpen(!isOpen);
    },
  };
}

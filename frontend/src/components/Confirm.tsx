import { useState, type ReactNode } from "react";
import { messageOf } from "@/api/client";
import { Notice } from "@/components/Notice";
import { Button } from "@/components/ui/button";
import { useInPlace } from "@/lib/use-in-place";

interface ConfirmProps {
  /** On the button that opens the question. */
  label: string;
  /** For screen readers, when several buttons have the same label. */
  about?: string;
  question: ReactNode;
  yes: string;
  no: string;
  act: () => Promise<unknown>;
}

/** A button that asks first, in the same place. For steps that cannot be taken back. */
export function Confirm({ label, about, question, yes, no, act }: ConfirmProps) {
  const { isOpen, close, button } = useInPlace();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  if (!isOpen) {
    return (
      <Button variant="outline" size="sm" aria-label={about && `${label}: ${about}`} {...button}>
        {label}
      </Button>
    );
  }

  async function go() {
    setIsBusy(true);
    setError(null);
    try {
      await act();
      close();
    } catch (problem) {
      setError(problem);
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="w-full space-y-3 rounded-lg border border-compilex-gray-light p-4 text-sm">
      <p>{question}</p>
      {error !== null && <Notice kind="error">{messageOf(error)}</Notice>}
      <div className="flex flex-wrap gap-3">
        <Button size="sm" autoFocus onClick={() => void go()} disabled={isBusy}>
          {yes}
        </Button>
        <Button size="sm" variant="outline" onClick={close} disabled={isBusy}>
          {no}
        </Button>
      </div>
    </div>
  );
}

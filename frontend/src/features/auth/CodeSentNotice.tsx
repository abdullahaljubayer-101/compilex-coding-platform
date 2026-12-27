import { codeMinutes } from "@compilex/shared";
import { Notice } from "@/components/Notice";
import { TextButton } from "@/components/TextLink";

interface CodeSentNoticeProps {
  email: string;
  /** True where an unknown address gets no email, so the page must not promise one. */
  isOnlyForAccounts?: boolean;
  onStartAgain: () => void;
}

export function CodeSentNotice({ email, isOnlyForAccounts = false, onStartAgain }: CodeSentNoticeProps) {
  return (
    <Notice>
      <p>
        {isOnlyForAccounts ? "If this address has an account, we sent a code to " : "We sent a code to "}
        <strong className="wrap-anywhere text-white">{email}</strong>. It works for {codeMinutes} minutes. Look in the spam
        folder too.
      </p>
      <TextButton onClick={onStartAgain}>Use another address or send a new code</TextButton>
    </Notice>
  );
}

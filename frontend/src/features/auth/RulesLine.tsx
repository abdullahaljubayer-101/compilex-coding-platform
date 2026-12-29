import { TextLink } from "@/components/TextLink";

/** Stands above the button that makes an account. */
export const RulesLine = () => (
  <p className="text-sm text-muted-foreground">
    With an account, you agree to the <TextLink to="/terms">terms</TextLink>. The <TextLink to="/privacy">privacy page</TextLink> says what we store.
  </p>
);

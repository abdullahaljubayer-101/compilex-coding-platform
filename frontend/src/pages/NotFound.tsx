import { Link } from "react-router";
import { Page } from "@/components/Page";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <Page title="Page not found">
      <div className="mx-auto max-w-lg py-16 text-center">
        <h1 className="text-3xl font-bold">404: this page does not exist</h1>
        <p className="mt-4 mb-8 text-muted-foreground">The address may be old or have a typing mistake.</p>
        <Button asChild>
          <Link to="/">Go to the home page</Link>
        </Button>
      </div>
    </Page>
  );
}

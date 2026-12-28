import { Link } from "react-router";
import { Button } from "@/components/ui/button";

export const NotFoundHere = ({ what }: { what: string }) => (
  <div className="space-y-4 py-16 text-center">
    <h1 className="text-3xl font-bold text-balance">This {what} does not exist</h1>
    <p className="text-muted-foreground">The address may have a mistake in it.</p>
    <Button asChild>
      <Link to="/learn?tab=courses">See all courses</Link>
    </Button>
  </div>
);

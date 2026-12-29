import { Hero } from "./Hero";
import { Inside } from "./Inside";
import { ThreeSides } from "./ThreeSides";

export default function HomePage() {
  return (
    <main className="flex-1">
      <Hero />
      <Inside />
      <ThreeSides />
    </main>
  );
}

/** A bar for a part of something, from 0 to 1. The words next to it have to say the same. */
export const Meter = ({ part }: { part: number }) => (
  // The width is an attribute, because the security headers forbid styles in the page.
  <svg aria-hidden viewBox="0 0 100 2" preserveAspectRatio="none" className="h-2 w-full overflow-hidden rounded-full bg-compilex-gray-dark">
    <rect width={100 * part} height="2" className="fill-emerald-400" />
  </svg>
);

/** A big number with its name. It belongs into a `dl`. */
export function Figure({ label, value, of }: { label: string; value: number | string; of?: number | undefined }) {
  return (
    <div className="flex flex-col-reverse justify-end">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={typeof value === "number" ? "text-3xl font-bold" : "text-xl leading-9 font-semibold text-gray-300"}>
        {value.toLocaleString("en")} {of !== undefined && <span className="text-lg font-medium text-muted-foreground">of {of}</span>}
      </dd>
    </div>
  );
}

/** Shows a share from 0 to 1. The words beside it must say the same, because screen readers skip it. */
export const Meter = ({ share }: { share: number }) => (
  <svg aria-hidden viewBox="0 0 100 2" preserveAspectRatio="none" className="h-2 w-full overflow-hidden rounded-full bg-compilex-gray-dark">
    {/* An attribute and not a style, because the security headers forbid styles in the page. */}
    <rect width={share * 100} height="2" className="fill-emerald-400" />
  </svg>
);

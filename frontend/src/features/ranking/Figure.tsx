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

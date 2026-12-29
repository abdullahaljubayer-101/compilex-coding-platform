import { cn } from "@/lib/utils";

interface TabsProps<Id extends string> {
  /** For screen readers. */
  label: string;
  tabs: readonly { id: Id; label: string }[];
  current: Id;
  onChoose: (id: Id) => void;
}

/** Buttons in a row, of which one is on. On a phone they are in two columns, and many of them can need two rows. */
export const Tabs = <Id extends string>({ label, tabs, current, onChoose }: TabsProps<Id>) => (
  <div role="group" aria-label={label} className="grid grid-cols-2 gap-1 rounded-lg border border-compilex-gray-light p-1 sm:inline-flex sm:flex-wrap">
    {tabs.map(({ id, label }) => (
      <button
        key={id}
        type="button"
        aria-pressed={id === current}
        onClick={() => onChoose(id)}
        className={cn(
          "rounded-md px-4 py-2 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
          id === current ? "bg-compilex-red-dark text-white" : "text-gray-300 hover:text-white",
        )}
      >
        {label}
      </button>
    ))}
  </div>
);

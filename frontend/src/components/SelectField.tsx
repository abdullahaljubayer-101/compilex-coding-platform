import { useId, type ComponentProps } from "react";
import { Notes } from "@/components/Field";
import { cn } from "@/lib/utils";

interface SelectFieldProps extends ComponentProps<"select"> {
  name: string;
  label: string;
  /** The names of all choices, in their order. */
  options: Record<string, string>;
  /** What is chosen as long as nobody chooses. */
  none?: string;
  error?: string | undefined;
}

export function SelectField({ label, options, none, error, className, ...props }: SelectFieldProps) {
  const id = useId();
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        className={cn(
          "h-11 w-full rounded-md border border-compilex-gray-light bg-compilex-dark px-3 text-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden md:text-sm",
          className,
        )}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      >
        {none !== undefined && <option value="">{none}</option>}
        {Object.entries(options).map(([value, name]) => (
          <option key={value} value={value}>
            {name}
          </option>
        ))}
      </select>
      <Notes id={id} error={error} />
    </div>
  );
}

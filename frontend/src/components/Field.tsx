import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface FieldProps extends ComponentProps<"input"> {
  name: string;
  label: string;
  hint?: ReactNode;
  error?: string | undefined;
}

/** An input with its label, a hint and what is wrong with it, connected for screen readers. */
export function Field({ label, hint, error, className, ...props }: FieldProps) {
  const id = useId();
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <Input id={id} className={cn("h-11 bg-compilex-dark", className)} {...describe(id, hint, error)} {...props} />
      <Notes id={id} hint={hint} error={error} />
    </div>
  );
}

interface TextFieldProps extends ComponentProps<"textarea"> {
  name: string;
  label: string;
  hint?: ReactNode;
  error?: string | undefined;
}

/** For more than one line. */
export function TextField({ label, hint, error, className, ...props }: TextFieldProps) {
  const id = useId();
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <Textarea
        id={id}
        className={cn("border-compilex-gray-light bg-compilex-dark text-base md:text-sm", className)}
        {...describe(id, hint, error)}
        {...props}
      />
      <Notes id={id} hint={hint} error={error} />
    </div>
  );
}

export function PasswordField({ label, hint, error, ...props }: FieldProps) {
  const id = useId();
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          type={isVisible ? "text" : "password"}
          className="h-11 bg-compilex-dark pr-12"
          {...describe(id, hint, error)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setIsVisible(!isVisible)}
          aria-label={isVisible ? `Hide: ${label}` : `Show: ${label}`}
          disabled={props.disabled}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
        >
          <Icon className="size-4" aria-hidden />
        </button>
      </div>
      <Notes id={id} hint={hint} error={error} />
    </div>
  );
}

/** Six digits from an email or an app. Phones offer the code from the message. */
export function CodeField(props: Omit<FieldProps, "name" | "label"> & { label?: string }) {
  return (
    <Field
      name="code"
      label="6-digit code"
      inputMode="numeric"
      autoComplete="one-time-code"
      placeholder="123456"
      maxLength={7}
      autoFocus
      className="font-mono text-lg tracking-[0.3em] placeholder:text-muted md:text-lg"
      {...props}
    />
  );
}

const describe = (id: string, hint: ReactNode, error: string | undefined) => ({
  "aria-invalid": error ? true : undefined,
  "aria-describedby": [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
});

export function Notes({ id, hint, error }: { id: string; hint?: ReactNode; error?: string | undefined }) {
  return (
    <>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-compilex-red-light">
          {error}
        </p>
      )}
    </>
  );
}

import { useRef, useState, type FormEvent } from "react";
import type { z } from "zod";
import { ApiError, messageOf } from "@/api/client";

interface FormOptions<Schema extends z.ZodType> {
  schema: Schema;
  /** Reads the inputs. Without it, every input counts under its own name. */
  read?: (data: FormData) => unknown;
  submit: (values: z.output<Schema>) => Promise<unknown>;
}

export interface FormState {
  isBusy: boolean;
  /** A problem of the whole form. Problems of one input are in `errors`. */
  message: string | null;
  errors: Record<string, string>;
}

/** Checks the inputs with the same rules as the API, sends them once, and shows what is wrong next to each input. */
export function useForm<Schema extends z.ZodType>({ schema, read = Object.fromEntries, submit }: FormOptions<Schema>) {
  const [state, setState] = useState<FormState>({ isBusy: false, message: null, errors: {} });
  const isSending = useRef(false);

  async function send(form: HTMLFormElement) {
    const result = schema.safeParse(read(new FormData(form)));
    if (!result.success) {
      const errors: Record<string, string> = {};
      for (const issue of result.error.issues) errors[issue.path.join(".")] ??= issue.message;
      showErrors(form, errors, null);
      return;
    }

    isSending.current = true;
    setState({ isBusy: true, message: null, errors: {} });
    try {
      await submit(result.data);
      setState({ isBusy: false, message: null, errors: {} });
    } catch (error) {
      const errors = error instanceof ApiError ? error.fields : {};
      const isShownAtInputs = Object.keys(errors).some((name) => form.elements.namedItem(name));
      showErrors(form, errors, isShownAtInputs ? null : messageOf(error));
    } finally {
      isSending.current = false;
    }
  }

  function showErrors(form: HTMLFormElement, errors: Record<string, string>, message: string | null) {
    setState({ isBusy: false, message, errors });
    // In the order of the page, whatever the order of the rules is.
    const first = [...form.elements].find((element) => (element.getAttribute("name") ?? "") in errors);
    if (first instanceof HTMLElement) first.focus();
  }

  return {
    ...state,
    onSubmit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!isSending.current) void send(event.currentTarget);
    },
  };
}

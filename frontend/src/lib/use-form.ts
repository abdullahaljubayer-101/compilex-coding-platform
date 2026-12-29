import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { z } from "zod";
import { ApiError, messageOf } from "@/api/client";

interface FormOptions<Schema extends z.ZodType> {
  schema: Schema;
  /** Reads the inputs, and the button that was pressed when it has a name. Without it, every input counts under its own name. */
  read?: (data: FormData) => unknown;
  submit: (values: z.output<Schema>) => Promise<unknown>;
  /** For passwords and codes, which nobody wants to find in the form afterwards. */
  clearAfter?: boolean;
}

export interface FormState {
  isBusy: boolean;
  /** True after it worked, until something changes. */
  isDone: boolean;
  /** A problem of the whole form. Problems of one input are in `errors`. */
  message: string | null;
  errors: Record<string, string>;
}

const untouched: FormState = { isBusy: false, isDone: false, message: null, errors: {} };

/**
 * Checks the inputs with the same rules as the API, sends them once, and shows what is wrong next to each input.
 * What was wrong with an input goes away as soon as it changes, because it was said about the old content.
 */
export function useForm<Schema extends z.ZodType>({ schema, read = Object.fromEntries, submit, clearAfter }: FormOptions<Schema>) {
  const [state, setState] = useState<FormState>(untouched);
  const isSending = useRef(false);

  async function send(form: HTMLFormElement, button: HTMLElement | null) {
    const result = schema.safeParse(read(new FormData(form, button)));
    if (!result.success) {
      const errors: Record<string, string> = {};
      for (const issue of result.error.issues) errors[nameOf(issue.path)] ??= issue.message;
      showErrors(form, errors, null);
      return;
    }

    isSending.current = true;
    setState({ ...untouched, isBusy: true });
    try {
      await submit(result.data);
      if (clearAfter) form.reset();
      setState({ ...untouched, isDone: true });
    } catch (error) {
      const errors = error instanceof ApiError ? error.fields : {};
      const isShownAtInputs = Object.keys(errors).some((name) => form.elements.namedItem(name));
      showErrors(form, errors, isShownAtInputs ? null : messageOf(error));
    } finally {
      isSending.current = false;
    }
  }

  function showErrors(form: HTMLFormElement, errors: Record<string, string>, message: string | null) {
    setState({ ...untouched, message, errors });
    // In the order of the page, whatever the order of the rules is.
    const first = [...form.elements].find((element) => (element.getAttribute("name") ?? "") in errors);
    if (first instanceof HTMLElement) first.focus();
  }

  /** For an input that changes without the hands of the reader, or that goes away. */
  const forgetError = (name: string) =>
    setState((state) => (name in state.errors || state.isDone ? { ...state, isDone: false, errors: without(state.errors, name) } : state));

  return {
    ...state,
    forgetError,
    /** For the form element. The changes of all its inputs arrive there. */
    form: {
      noValidate: true,
      onChange: ({ target }: ChangeEvent<HTMLFormElement>) => forgetError((target as Element).getAttribute("name") ?? ""),
      onSubmit: (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!isSending.current) void send(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
      },
    },
  };
}

const without = (errors: Record<string, string>, name: string) => Object.fromEntries(Object.entries(errors).filter(([other]) => other !== name));

/** The input that a problem belongs to. One input can hold a whole list, so the place in the list says nothing. */
const nameOf = (path: PropertyKey[]) => path.filter((part) => typeof part === "string").join(".");

/** Runs work after the answer was sent, so nobody waits for it and nobody can measure it. Failures are logged. */
export type RunInBackground = (name: string, work: () => Promise<unknown>) => void;

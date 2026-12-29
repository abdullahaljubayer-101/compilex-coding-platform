import type { EmailContent } from "./render.ts";

const codeLine = "Enter this code on the page where you asked for it. It works once, for 10 minutes.";
const ignoreNote = "If this was not you, you can ignore this email. Nobody can use the code without your mailbox. Never share it.";
const wasItYou = "If this was not you, reset your password now with \"Forgot password\" on the sign-in page.";

export const emails = {
  /** Without the name, because anybody can write anything there and any address next to it. */
  signUp: (code: string): EmailContent => ({
    subject: `${code} is your CompileX code`,
    title: "Welcome to CompileX",
    lines: ["One more step to create your account.", codeLine],
    code,
    note: ignoreNote,
  }),

  /** For a sign-up with an address that already has a login, here or in another app that shares the logins. */
  signUpWithKnownEmail: (code: string): EmailContent => ({
    subject: `${code} is your CompileX code`,
    title: "You already have a login",
    lines: [
      "Someone, probably you, tried to create a CompileX account with this email address. It already has a login, maybe from another app by the same team.",
      `You can sign in with this code, and your password stays the same. ${codeLine}`,
    ],
    code,
    note: ignoreNote,
  }),

  signIn: (code: string): EmailContent => ({
    subject: `${code} is your CompileX code`,
    title: "Sign in to CompileX",
    lines: [codeLine],
    code,
    note: ignoreNote,
  }),

  reset: (code: string): EmailContent => ({
    subject: `${code} is your code for a new password`,
    title: "Choose a new password",
    lines: [codeLine],
    code,
    note: ignoreNote,
  }),

  passwordChanged: (): EmailContent => ({
    subject: "Your CompileX password was changed",
    title: "Your password was changed",
    lines: ["You were signed out everywhere else. If you use the same login in another app by the same developer, its password changed too."],
    note: wasItYou,
  }),

  twoStepOn: (): EmailContent => ({
    subject: "Two-step sign-in is on",
    title: "Two-step sign-in is on",
    lines: ["From now on, CompileX asks for a code from your authenticator app when you sign in. Keep your recovery codes in a safe place."],
    note: wasItYou,
  }),

  twoStepOff: (): EmailContent => ({
    subject: "Two-step sign-in is off",
    title: "Two-step sign-in is off",
    lines: ["CompileX no longer asks for a code from your authenticator app."],
    note: wasItYou,
  }),

  accountDeleted: (): EmailContent => ({
    subject: "Your CompileX account was deleted",
    title: "Your account was deleted",
    lines: ["Everything that belonged to it on CompileX is gone. Your login itself stays, because other apps by the same developer may use it."],
    note: "If this was not you, please change the password of your login.",
  }),
};

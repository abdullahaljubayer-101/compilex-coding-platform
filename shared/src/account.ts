import { z } from "zod";
import { displayNameSchema, profileLinksSchema, roleSchema, signUpRoleSchema } from "./people.ts";

export const codeMinutes = 10;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "This is too long")
  .pipe(z.email("Enter an email address like name@example.com"));

export const newPasswordRule = "At least 10 characters, with a letter from a to z and a number.";

/**
 * The login service asks for a letter and a digit too, and knows only the plain ones. Checking it here means that
 * nobody uses up a code from an email with a password that is refused later.
 * 72 bytes is the most that the service can check. Everything after them would be ignored.
 */
export const newPasswordSchema = z
  .string()
  .min(10, "Use at least 10 characters")
  .regex(/[a-z]/i, "Use at least one letter from a to z")
  .regex(/[0-9]/, "Use at least one number")
  .refine((text) => new TextEncoder().encode(text).length <= 72, "This is too long");

const passwordSchema = z.string().min(1, "Enter your password").max(200, "This is too long");
export const codeSchema = z
  .string()
  .transform((text) => text.replaceAll(/\s/g, ""))
  .pipe(z.string().regex(/^\d{6}$/, "Enter the 6 digits"));

const challengeIdSchema = z.uuid();

export const signUpSchema = z.object({ email: emailSchema, displayName: displayNameSchema, role: signUpRoleSchema });
export const confirmSignUpSchema = z.object({
  challengeId: challengeIdSchema,
  code: codeSchema,
  /** Only sent after the answer "choose_password". */
  password: newPasswordSchema.optional(),
});

export const passwordSignInSchema = z.object({ email: emailSchema, password: passwordSchema });
export const requestCodeSchema = z.object({ email: emailSchema });
export const confirmCodeSchema = z.object({ challengeId: challengeIdSchema, code: codeSchema });
export const resetPasswordSchema = z.object({
  challengeId: challengeIdSchema,
  code: codeSchema,
  password: newPasswordSchema,
});

/** A code of the authenticator app, or one of the recovery codes like "7KQ2M-X4TPD". */
export const secondStepSchema = z.object({
  code: z
    .string()
    .transform((text) => text.replaceAll(/[\s-]/g, "").toUpperCase())
    .pipe(z.string().regex(/^(\d{6}|[A-Z0-9]{10})$/, "Enter the 6 digits of your app or a recovery code")),
});

/** Someone at an open browser could otherwise connect an app of their own and lock the owner out. */
export const requestTwoStepSchema = z.object({ password: passwordSchema });
export const startTwoStepSchema = z.object({ secret: z.string(), uri: z.string() });
export type StartTwoStep = z.infer<typeof startTwoStepSchema>;
export const confirmTwoStepSchema = z.object({ code: codeSchema });
/** Shown once. Each of them replaces the authenticator app one time. */
export const recoveryCodesSchema = z.object({ recoveryCodes: z.array(z.string()) });
export type RecoveryCodes = z.infer<typeof recoveryCodesSchema>;
export const twoStepStatusSchema = z.object({ isOn: z.boolean(), recoveryCodesLeft: z.number() });
export type TwoStepStatus = z.infer<typeof twoStepStatusSchema>;
export const stopTwoStepSchema = z.object({ password: passwordSchema, code: secondStepSchema.shape.code });

export const changePasswordSchema = z.object({ currentPassword: passwordSchema, newPassword: newPasswordSchema });

export const deviceSchema = z.object({
  label: z.string(),
  signedInAt: z.iso.datetime(),
  lastUsedAt: z.iso.datetime(),
  isThisOne: z.boolean(),
});
export const devicesSchema = z.object({ devices: z.array(deviceSchema) });
export type Devices = z.infer<typeof devicesSchema>;

export const deleteAccountSchema = z.object({
  password: passwordSchema,
  /** Only with two-step sign-in. */
  code: secondStepSchema.shape.code.optional(),
});

/** The same answer for every address, so nobody learns whether it is known. */
export const codeSentSchema = z.object({ challengeId: challengeIdSchema });
export type CodeSent = z.infer<typeof codeSentSchema>;

export const signInResultSchema = z.object({ next: z.enum(["done", "second_step", "choose_password"]) });
export type SignInResult = z.infer<typeof signInResultSchema>;

/** Who is looking at the site. Everyone may ask, so it says "signed_out" instead of failing. */
export const meSchema = z.object({
  state: z.enum(["signed_out", "second_step", "signed_in"]),
  user: z
    .object({
      email: z.string(),
      role: roleSchema,
      username: z.string(),
      displayName: z.string(),
      bio: z.string(),
      links: profileLinksSchema,
      isPublic: z.boolean(),
      createdAt: z.iso.datetime(),
      /** True until a person who already had a login chose a name and a role here. */
      needsWelcome: z.boolean(),
      hasTwoStep: z.boolean(),
      /** Real admins cannot open the admin area without it. */
      needsTwoStep: z.boolean(),
      isDemo: z.boolean(),
    })
    .nullable(),
});
export type Me = z.infer<typeof meSchema>;

export const demoRoleSchema = z.object({ role: roleSchema });

/** The demo sends no emails, so it shows them. */
export const emailPreviewSchema = z.object({
  subject: z.string(),
  title: z.string(),
  lines: z.array(z.string()),
  code: z.string().optional(),
  note: z.string(),
});
export const emailPreviewsSchema = z.object({
  signUp: emailPreviewSchema,
  signIn: emailPreviewSchema,
  reset: emailPreviewSchema,
});
export type EmailPreviews = z.infer<typeof emailPreviewsSchema>;

import { randomUUID } from "node:crypto";
import type { AuthProvider, Proof } from "../../ports/auth-provider.ts";

interface Login {
  subject: string;
  email: string;
  confirmed: boolean;
  /** Not hashed, because it lives only in the memory of a test or of a computer without a database. */
  password: string | null;
}

export function createMemoryAuthProvider(): AuthProvider {
  const logins = new Map<string, Login>();
  const subjectsByProof = new Map<string, string>();

  const findByEmail = (email: string) => [...logins.values()].find((login) => login.email === normalize(email));

  function createProof(subject: string, purpose: Proof["purpose"]): Proof {
    const proof = { purpose, token: randomUUID() };
    subjectsByProof.set(proofKey(proof), subject);
    return proof;
  }

  return {
    createUnconfirmedUser(email) {
      if (findByEmail(email)) return Promise.resolve({ kind: "exists" });

      const subject = randomUUID();
      logins.set(subject, { subject, email: normalize(email), confirmed: false, password: null });
      return Promise.resolve({ kind: "created", subject, proof: createProof(subject, "sign-up") });
    },

    createEmailProof(email, purpose) {
      const login = findByEmail(email);
      return Promise.resolve(login ? { subject: login.subject, proof: createProof(login.subject, purpose) } : null);
    },

    redeemProof(proof) {
      const login = logins.get(subjectsByProof.get(proofKey(proof)) ?? "");
      if (!login) return Promise.resolve(null);

      subjectsByProof.delete(proofKey(proof));
      login.confirmed = true;
      return Promise.resolve({ subject: login.subject });
    },

    checkPassword(email, password) {
      const login = findByEmail(email);
      const isRight = login?.confirmed === true && login.password !== null && login.password === password;
      return Promise.resolve(isRight ? { subject: login.subject } : null);
    },

    setPassword(subject, newPassword) {
      const login = logins.get(subject);
      if (!login) return Promise.reject(new Error("There is no login with this subject"));
      login.password = newPassword;
      return Promise.resolve();
    },
  };
}

const normalize = (email: string) => email.trim().toLowerCase();
const proofKey = (proof: Proof) => `${proof.purpose}:${proof.token}`;

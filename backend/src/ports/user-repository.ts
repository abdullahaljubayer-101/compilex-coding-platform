import type { ProfileLinks, Role } from "@compilex/shared";
import type { Scope, WorkspaceId } from "./scope.ts";

export interface User {
  id: string;
  workspaceId: WorkspaceId;
  /** The id at the login service. Null for people without a login: sample people and demo visitors. */
  authSubject: string | null;
  email: string;
  role: Role;
  status: "active" | "suspended";
  isSample: boolean;
  username: string;
  displayName: string;
  bio: string;
  links: ProfileLinks;
  isPublic: boolean;
  /** When the person chose a name and a role. Null right after the first sign-in with a login of another app. */
  welcomedAt: Date | null;
  createdAt: Date;
}

export type NewUser = Omit<User, "workspaceId">;
export type UserChanges = Partial<Omit<User, "id" | "workspaceId" | "authSubject" | "isSample" | "createdAt">>;

export interface UserQuery {
  /** Part of a name, a username or an email address. */
  search?: string | undefined;
  role?: Role | undefined;
  status?: User["status"] | undefined;
  limit: number;
  offset: number;
}

export interface UserRepository {
  /** Without a scope, because it is asked before there is a session. Only the sign-in may use it. */
  findBySubject(authSubject: string): Promise<User | null>;

  create(scope: Scope, user: NewUser): Promise<"created" | "username_taken" | "login_taken">;
  find(scope: Scope, id: string): Promise<User | null>;
  findByUsername(scope: Scope, username: string): Promise<User | null>;

  /** Newest first, and the sample world after everyone else. `total` counts everyone who matches, inside the scope only. */
  list(scope: Scope, query: UserQuery): Promise<{ users: User[]; total: number }>;

  /** Until this transaction ends, others that lock the same person wait. So what one person does happens in order. */
  lock(id: string): Promise<void>;

  /**
   * The ids of all active admins of this workspace. Until this transaction ends, others who ask for them wait. So two
   * admins who take each other's role at the same moment do it one after the other.
   */
  lockAdmins(workspaceId: WorkspaceId): Promise<string[]>;

  /** Changes only rows of the workspace that the scope writes to. */
  update(scope: Scope, id: string, changes: UserChanges): Promise<"saved" | "username_taken" | "not_found">;

  /** Also removes everything that belongs to this user, like sessions and the practice copy. Call it in a transaction. */
  remove(scope: Scope, id: string): Promise<boolean>;

  /** The made-up people of a private copy, all in one step. They are new, so nobody has their names there yet. */
  addCopies(scope: Scope, users: NewUser[]): Promise<void>;

  /** Creates the sample people or brings them up to date. Running it again changes nothing. */
  saveSamples(users: NewUser[]): Promise<void>;
}

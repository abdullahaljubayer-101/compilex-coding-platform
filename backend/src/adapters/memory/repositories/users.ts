import { sampleWorkspace, workspaceToWrite, type Scope } from "../../../ports/scope.ts";
import type { User, UserRepository } from "../../../ports/user-repository.ts";
import { removeUser, removeWorkspace, type RunStep, type Store } from "../store.ts";

export function createMemoryUserRepository(run: RunStep): UserRepository {
  return {
    findBySubject: (authSubject) =>
      run(({ users }) => copy([...users.values()].find((user) => user.authSubject === authSubject))),

    create: (scope, user) =>
      run((store) => {
        const workspaceId = workspaceToWrite(scope);
        const everyone = [...store.users.values()];
        if (user.authSubject && everyone.some(({ authSubject }) => authSubject === user.authSubject)) return "login_taken";
        if (isTaken(store, workspaceId, user.username)) return "username_taken";
        store.users.set(user.id, structuredClone({ ...user, workspaceId }));
        return "created";
      }),

    find: (scope, id) => run((store) => copy(visible(store, scope).find((user) => user.id === id))),

    findByUsername: (scope, username) =>
      run((store) => copy(visible(store, scope).find((user) => user.username === username))),

    list: (scope, { search = "", role, status, limit, offset }) =>
      run((store) => {
        const words = search.toLowerCase();
        const matching = visible(store, scope)
          .filter((user) => (!role || user.role === role) && (!status || user.status === status))
          .filter(({ displayName, username, email }) =>
            [displayName, username, email].some((text) => text.toLowerCase().includes(words)),
          )
          .sort(
            (a, b) =>
              Number(a.workspaceId === sampleWorkspace) - Number(b.workspaceId === sampleWorkspace) ||
              b.createdAt.getTime() - a.createdAt.getTime() ||
              (a.id < b.id ? -1 : 1),
          );
        return { users: structuredClone(matching.slice(offset, offset + limit)), total: matching.length };
      }),

    // Transactions here always wait for each other.
    lock: () => Promise.resolve(),

    lockAdmins: (workspaceId) =>
      run(({ users }) =>
        [...users.values()]
          .filter((user) => user.workspaceId === workspaceId && user.role === "admin" && user.status === "active")
          .map(({ id }) => id)
          .sort(),
      ),

    update: (scope, id, changes) =>
      run((store) => {
        const user = store.users.get(id);
        if (!user || user.workspaceId !== scope.writes) return "not_found";
        const { username } = changes;
        if (username && username !== user.username && isTaken(store, user.workspaceId, username)) return "username_taken";
        Object.assign(user, structuredClone(changes));
        return "saved";
      }),

    remove: (scope, id) =>
      run((store) => {
        if (scope.writes === null || store.users.get(id)?.workspaceId !== scope.writes) return false;
        removeUser(store, id);
        for (const user of [...store.users.values()]) if (user.workspaceId === id) removeUser(store, user.id);
        removeWorkspace(store, id);
        return true;
      }),

    addCopies: (scope, users) =>
      run((store) => {
        const workspaceId = workspaceToWrite(scope);
        for (const user of users) store.users.set(user.id, structuredClone({ ...user, workspaceId }));
      }),

    saveSamples: (users) =>
      run((store) => {
        for (const user of users) store.users.set(user.id, structuredClone({ ...user, workspaceId: sampleWorkspace }));
      }),
  };
}

const visible = (store: Store, scope: Scope) =>
  [...store.users.values()].filter((user) => scope.reads.includes(user.workspaceId));

const isTaken = (store: Store, workspaceId: string, username: string) =>
  [...store.users.values()].some((user) => user.workspaceId === workspaceId && user.username === username);

const copy = (user: User | undefined) => (user ? structuredClone(user) : null);

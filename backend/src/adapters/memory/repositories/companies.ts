import type { Company, CompanyRepository } from "../../../ports/company-repository.ts";
import { sampleWorkspace, workspaceToWrite, type Scope } from "../../../ports/scope.ts";
import { requireUser, type RunStep, type Store } from "../store.ts";

export function createMemoryCompanyRepository(run: RunStep): CompanyRepository {
  return {
    create: (scope, company) =>
      run((store) => {
        const workspaceId = workspaceToWrite(scope);
        requireUser(store, company.ownerId);
        store.companies.set(company.id, { ...company, workspaceId });
      }),

    owned: (scope, ownerId) =>
      run((store) =>
        structuredClone(
          visible(store, scope)
            .filter((company) => company.ownerId === ownerId)
            .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime() || (a.id < b.id ? -1 : 1)),
        ),
      ),

    find: (scope, id) => run((store) => structuredClone(visible(store, scope).find((company) => company.id === id) ?? null)),

    list: (scope, { status, limit, offset }) =>
      run((store) => {
        const matching = visible(store, scope)
          .filter((company) => company.status === status)
          .sort((a, b) => a.updatedAt.getTime() - b.updatedAt.getTime() || (a.id < b.id ? -1 : 1));
        const companies = matching.slice(offset, offset + limit).map((company) => ({
          ...structuredClone(company),
          ownerName: store.users.get(company.ownerId)!.displayName,
          jobs: [...store.jobs.values()].filter(({ companyId }) => companyId === company.id).length,
        }));
        return { companies, total: matching.length };
      }),

    update: (scope, id, changes, seen) =>
      run(({ companies }) => {
        const company = companies.get(id);
        if (!company || company.workspaceId !== scope.writes) return false;
        if (seen && company.updatedAt.getTime() !== seen.getTime()) return false;
        Object.assign(company, withoutMissing(changes));
        return true;
      }),

    saveSamples: (samples) =>
      run(({ companies }) => {
        for (const company of samples) companies.set(company.id, { ...company, workspaceId: sampleWorkspace });
      }),
  };
}

const visible = (store: Store, scope: Scope): Company[] =>
  [...store.companies.values()].filter(({ workspaceId }) => scope.reads.includes(workspaceId));

/** What is undefined stays as it is, like in Postgres. */
export const withoutMissing = <T extends object>(changes: T): Partial<T> =>
  Object.fromEntries(Object.entries(changes).filter(([, value]) => value !== undefined)) as Partial<T>;

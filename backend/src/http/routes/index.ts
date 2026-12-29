import type { Services } from "../../services/index.ts";
import type { Route } from "../route.ts";
import { accountRoutes } from "./account.ts";
import { adminRoutes } from "./admin.ts";
import { applicationRoutes } from "./applications.ts";
import { assistantRoutes } from "./assistant.ts";
import { codeRoutes } from "./code.ts";
import { contentRoutes } from "./content.ts";
import { cvRoutes } from "./cvs.ts";
import { demoRoutes } from "./demo.ts";
import { employerRoutes } from "./employer.ts";
import { healthRoutes } from "./health.ts";
import { jobRoutes } from "./jobs.ts";
import { learningRoutes } from "./learning.ts";
import { meRoutes } from "./me.ts";
import { nightlyRoutes } from "./nightly.ts";
import { peopleRoutes } from "./people.ts";
import { practiceRoutes } from "./practice.ts";
import { rankingRoutes } from "./ranking.ts";
import { referenceRoutes } from "./reference.ts";
import { reviewRoutes } from "./reviews.ts";
import { signInRoutes } from "./sign-in.ts";
import { twoStepRoutes } from "./two-step.ts";

/** Every route of the API. */
export function createRoutes(services: Services): Route[] {
  const routes: Route[] = [
    ...healthRoutes(services.health),
    ...signInRoutes(services),
    ...twoStepRoutes(services),
    ...meRoutes(),
    ...accountRoutes(services),
    ...peopleRoutes(services),
    ...demoRoutes(services),
    ...codeRoutes(services),
    ...practiceRoutes(services),
    ...rankingRoutes(services),
    ...learningRoutes(services),
    ...jobRoutes(services),
    ...employerRoutes(services),
    ...cvRoutes(services),
    ...applicationRoutes(services),
    ...reviewRoutes(services),
    ...contentRoutes(services),
    ...adminRoutes(services),
    ...assistantRoutes(services),
    ...nightlyRoutes(services),
  ];
  // The reference describes itself too.
  routes.push(...referenceRoutes(routes));
  return routes;
}

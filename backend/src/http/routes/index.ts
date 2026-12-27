import type { Services } from "../../services/index.ts";
import type { Route } from "../route.ts";
import { healthRoutes } from "./health.ts";
import { meRoutes } from "./me.ts";

/** Every route of the API. */
export function createRoutes(services: Services): Route[] {
  return [...healthRoutes(services.health), ...meRoutes()];
}

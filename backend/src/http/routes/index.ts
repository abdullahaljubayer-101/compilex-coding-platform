import type { Router } from "express";
import type { Container } from "../../container.ts";
import { healthRoutes } from "./health.ts";

export function createRoutes(container: Container): Router[] {
  return [healthRoutes(container.health)];
}

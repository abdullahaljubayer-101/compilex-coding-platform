import type { AddressInfo } from "node:net";
import express, { type Router } from "express";
import { onTestFinished } from "vitest";
import { setUpApp } from "../../src/http/app.ts";
import type { Logger } from "../../src/http/logger.ts";

export interface LogEntry {
  message: string;
  details: Record<string, unknown>;
}

/** Starts the real app on a free port and stops it when the test ends. */
export async function startApp(routes: Router[] = []) {
  const log: LogEntry[] = [];
  const logger: Logger = { error: (message, details) => log.push({ message, details }) };

  const server = setUpApp(express(), { logger, routes }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  onTestFinished(() => {
    server.close();
  });

  const { port } = server.address() as AddressInfo;
  const call = (path: string, init?: RequestInit) => fetch(`http://localhost:${port}/api${path}`, init);
  return { call, log };
}

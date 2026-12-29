import { createMemoryDatabase } from "../../src/adapters/memory/database.ts";
import { describeDatabase } from "./database.contract.ts";

describeDatabase("the in-memory database", () => Promise.resolve(createMemoryDatabase()));

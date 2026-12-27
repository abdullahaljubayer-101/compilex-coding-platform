import { quietCustomers } from "./quiet-customers.ts";
import { sum } from "./sum.ts";
import type { Task } from "./task.ts";
import { unique } from "./unique.ts";

export const tasks: Task[] = [sum, unique, quietCustomers];

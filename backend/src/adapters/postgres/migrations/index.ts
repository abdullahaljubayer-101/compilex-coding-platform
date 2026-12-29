import type { Migration } from "kysely/migration";
import * as foundation from "./0001-foundation.ts";
import * as people from "./0002-people.ts";
import * as judge from "./0003-judge.ts";
import * as practice from "./0004-practice.ts";
import * as streaks from "./0005-streaks.ts";
import * as badges from "./0006-badges.ts";
import * as follows from "./0007-follows.ts";
import * as learning from "./0008-learning.ts";
import * as jobs from "./0009-jobs.ts";
import * as turnedDown from "./0010-turned-down.ts";
import * as assistant from "./0011-assistant.ts";
import * as auditDetails from "./0012-audit-details.ts";
import * as contentEdits from "./0013-content-edits.ts";

/** Runs in this order. Add new ones at the end and never change one that has run on the live database. */
export const migrations: Record<string, Migration> = {
  "0001-foundation": foundation,
  "0002-people": people,
  "0003-judge": judge,
  "0004-practice": practice,
  "0005-streaks": streaks,
  "0006-badges": badges,
  "0007-follows": follows,
  "0008-learning": learning,
  "0009-jobs": jobs,
  "0010-turned-down": turnedDown,
  "0011-assistant": assistant,
  "0012-audit-details": auditDetails,
  "0013-content-edits": contentEdits,
};

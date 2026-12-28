import { balancedBrackets } from "./balanced-brackets.ts";
import { binarySearchTree } from "./binary-search-tree.ts";
import { classNameBuilder } from "./class-name-builder.ts";
import { employeesByDepartment } from "./employees-by-department.ts";
import { healthEndpoint } from "./health-endpoint.ts";
import { linkedList } from "./linked-list.ts";
import { parseQuery } from "./parse-query.ts";
import type { Problem } from "./problem.ts";
import { queueFromTwoStacks } from "./queue-from-two-stacks.ts";
import { relativeTime } from "./relative-time.ts";
import { responsiveDashboard } from "./responsive-dashboard.ts";
import { restfulApi } from "./restful-api.ts";
import { sqlOptimization } from "./sql-optimization.ts";
import { threeSum } from "./three-sum.ts";
import { twoSum } from "./two-sum.ts";

/** Every problem, in the order of the practice page: the easy ones first, and the categories mixed. */
export const problems: Problem[] = [
  twoSum,
  linkedList,
  relativeTime,
  parseQuery,
  employeesByDepartment,
  balancedBrackets,
  queueFromTwoStacks,
  classNameBuilder,
  healthEndpoint,
  threeSum,
  binarySearchTree,
  responsiveDashboard,
  restfulApi,
  sqlOptimization,
];

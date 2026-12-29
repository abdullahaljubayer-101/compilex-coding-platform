import { balancedBrackets } from "./balanced-brackets.ts";
import { binarySearchTree } from "./binary-search-tree.ts";
import { classNameBuilder } from "./class-name-builder.ts";
import { coinChange } from "./coin-change.ts";
import { customersWithoutOrders } from "./customers-without-orders.ts";
import { editDistance } from "./edit-distance.ts";
import { employeesByDepartment } from "./employees-by-department.ts";
import { healthEndpoint } from "./health-endpoint.ts";
import { linkedList } from "./linked-list.ts";
import { longestCommonStart } from "./longest-common-start.ts";
import { meetingRooms } from "./meeting-rooms.ts";
import { monthlySales } from "./monthly-sales.ts";
import { paginateAList } from "./paginate-a-list.ts";
import { parseQuery } from "./parse-query.ts";
import type { Problem } from "./problem.ts";
import { queueFromTwoStacks } from "./queue-from-two-stacks.ts";
import { rangeSum } from "./range-sum.ts";
import { recentItemsCache } from "./recent-items-cache.ts";
import { relativeTime } from "./relative-time.ts";
import { responsiveDashboard } from "./responsive-dashboard.ts";
import { restfulApi } from "./restful-api.ts";
import { secondHighestSalary } from "./second-highest-salary.ts";
import { shortestPath } from "./shortest-path.ts";
import { sqlOptimization } from "./sql-optimization.ts";
import { threeSum } from "./three-sum.ts";
import { topKNumbers } from "./top-k-numbers.ts";
import { twoSum } from "./two-sum.ts";
import { undoAndRedo } from "./undo-and-redo.ts";
import { validateSignUp } from "./validate-sign-up.ts";
import { virtualList } from "./virtual-list.ts";
import { wordSearchTree } from "./word-search-tree.ts";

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
  customersWithoutOrders,
  longestCommonStart,
  threeSum,
  binarySearchTree,
  responsiveDashboard,
  paginateAList,
  monthlySales,
  meetingRooms,
  recentItemsCache,
  undoAndRedo,
  validateSignUp,
  secondHighestSalary,
  coinChange,
  topKNumbers,
  shortestPath,
  rangeSum,
  virtualList,
  restfulApi,
  sqlOptimization,
  editDistance,
  wordSearchTree,
];

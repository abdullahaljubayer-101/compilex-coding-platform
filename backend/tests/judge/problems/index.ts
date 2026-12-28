import type { Answers } from "./answers.ts";
import { balancedBracketsAnswers } from "./balanced-brackets.ts";
import { binarySearchTreeAnswers } from "./binary-search-tree.ts";
import { coinChangeAnswers } from "./coin-change.ts";
import { editDistanceAnswers } from "./edit-distance.ts";
import { classNameBuilderAnswers, healthEndpointAnswers, paginateAListAnswers, parseQueryAnswers, relativeTimeAnswers, responsiveDashboardAnswers, restfulApiAnswers, undoAndRedoAnswers, validateSignUpAnswers, virtualListAnswers } from "./functions.ts";
import { linkedListAnswers } from "./linked-list.ts";
import { longestCommonStartAnswers } from "./longest-common-start.ts";
import { meetingRoomsAnswers } from "./meeting-rooms.ts";
import { customersWithoutOrdersAnswers, employeesByDepartmentAnswers, monthlySalesAnswers, secondHighestSalaryAnswers, sqlOptimizationAnswers } from "./queries.ts";
import { queueFromTwoStacksAnswers } from "./queue-from-two-stacks.ts";
import { rangeSumAnswers } from "./range-sum.ts";
import { recentItemsCacheAnswers } from "./recent-items-cache.ts";
import { shortestPathAnswers } from "./shortest-path.ts";
import { threeSumAnswers } from "./three-sum.ts";
import { topKNumbersAnswers } from "./top-k-numbers.ts";
import { twoSumAnswers } from "./two-sum.ts";
import { wordSearchTreeAnswers } from "./word-search-tree.ts";

/** For each problem, by its slug. */
export const answersFor: Record<string, Answers> = {
  "two-sum": twoSumAnswers,
  "linked-list": linkedListAnswers,
  "format-a-relative-time": relativeTimeAnswers,
  "parse-a-query-string": parseQueryAnswers,
  "employees-by-department": employeesByDepartmentAnswers,
  "balanced-brackets": balancedBracketsAnswers,
  "queue-from-two-stacks": queueFromTwoStacksAnswers,
  "class-name-builder": classNameBuilderAnswers,
  "health-endpoint": healthEndpointAnswers,
  "customers-without-orders": customersWithoutOrdersAnswers,
  "longest-common-start": longestCommonStartAnswers,
  "three-sum": threeSumAnswers,
  "binary-search-tree": binarySearchTreeAnswers,
  "responsive-dashboard": responsiveDashboardAnswers,
  "paginate-a-list": paginateAListAnswers,
  "monthly-sales": monthlySalesAnswers,
  "meeting-rooms": meetingRoomsAnswers,
  "recent-items-cache": recentItemsCacheAnswers,
  "undo-and-redo-state": undoAndRedoAnswers,
  "validate-a-sign-up-request": validateSignUpAnswers,
  "second-highest-salary-per-team": secondHighestSalaryAnswers,
  "coin-change": coinChangeAnswers,
  "top-k-numbers": topKNumbersAnswers,
  "shortest-path-in-a-grid": shortestPathAnswers,
  "range-sum-with-updates": rangeSumAnswers,
  "virtual-list-window": virtualListAnswers,
  "restful-api": restfulApiAnswers,
  "sql-optimization": sqlOptimizationAnswers,
  "text-edit-distance": editDistanceAnswers,
  "word-search-tree": wordSearchTreeAnswers,
};

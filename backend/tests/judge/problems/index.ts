import type { Answers } from "./answers.ts";
import { balancedBracketsAnswers } from "./balanced-brackets.ts";
import { binarySearchTreeAnswers } from "./binary-search-tree.ts";
import { classNameBuilderAnswers, healthEndpointAnswers, parseQueryAnswers, relativeTimeAnswers, responsiveDashboardAnswers, restfulApiAnswers } from "./functions.ts";
import { linkedListAnswers } from "./linked-list.ts";
import { employeesByDepartmentAnswers, sqlOptimizationAnswers } from "./queries.ts";
import { queueFromTwoStacksAnswers } from "./queue-from-two-stacks.ts";
import { threeSumAnswers } from "./three-sum.ts";
import { twoSumAnswers } from "./two-sum.ts";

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
  "three-sum": threeSumAnswers,
  "binary-search-tree": binarySearchTreeAnswers,
  "responsive-dashboard": responsiveDashboardAnswers,
  "restful-api": restfulApiAnswers,
  "sql-optimization": sqlOptimizationAnswers,
};

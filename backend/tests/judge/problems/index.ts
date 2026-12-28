import type { Answers } from "./answers.ts";
import { balancedBracketsAnswers } from "./balanced-brackets.ts";
import { binarySearchTreeAnswers } from "./binary-search-tree.ts";
import { classNameBuilderAnswers, healthEndpointAnswers, parseQueryAnswers, relativeTimeAnswers, responsiveDashboardAnswers, restfulApiAnswers } from "./functions.ts";
import { linkedListAnswers } from "./linked-list.ts";
import { customersWithoutOrdersAnswers, employeesByDepartmentAnswers, monthlySalesAnswers, secondHighestSalaryAnswers, sqlOptimizationAnswers } from "./queries.ts";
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
  "customers-without-orders": customersWithoutOrdersAnswers,
  "three-sum": threeSumAnswers,
  "binary-search-tree": binarySearchTreeAnswers,
  "responsive-dashboard": responsiveDashboardAnswers,
  "monthly-sales": monthlySalesAnswers,
  "second-highest-salary-per-team": secondHighestSalaryAnswers,
  "restful-api": restfulApiAnswers,
  "sql-optimization": sqlOptimizationAnswers,
};

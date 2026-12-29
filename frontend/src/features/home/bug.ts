interface Fix {
  id: string;
  /** What stands in the code. */
  condition: string;
  delivery: (total: number) => number;
}

/** The small puzzle of the home page: delivery costs 4, and it is free from 50 on. */
export const fixes: Fix[] = [
  { id: "above-50", condition: "total > 50", delivery: (total) => (total > 50 ? 0 : 4) },
  { id: "above-49", condition: "total > 49", delivery: (total) => (total > 49 ? 0 : 4) },
  { id: "from-50", condition: "total >= 50", delivery: (total) => (total >= 50 ? 0 : 4) },
];

export const cases = [
  { total: 20, expected: 4 },
  { total: 49.5, expected: 4 },
  { total: 50, expected: 0 },
  { total: 80, expected: 0 },
];

/** Really runs the chosen code on every case. */
export function runTests({ delivery }: Fix) {
  const results = cases.map(({ total, expected }) => ({ total, expected, actual: delivery(total) }));
  const passed = results.filter(({ expected, actual }) => expected === actual).length;
  return { results, passed, isFixed: passed === results.length };
}

/** One picture of the binary search. All places count from 0. */
export interface SearchStep {
  values: number[];
  /** The part in which the number can still be. The first place is behind the last one when nothing is left. */
  first: number;
  last: number;
  middle: number | null;
  found: number | null;
  text: string;
}

/** `values` have to be in order. */
export function binarySearch(values: number[], wanted: number): SearchStep[] {
  const steps: SearchStep[] = [];
  let [first, last] = [0, values.length - 1];
  const show = (text: string, marks: Partial<Pick<SearchStep, "middle" | "found">> = {}) =>
    void steps.push({ values, first, last, middle: null, found: null, ...marks, text });

  show(`We look for ${wanted}. It can be anywhere between place ${first + 1} and place ${last + 1}.`);
  while (first <= last) {
    const middle = Math.floor((first + last) / 2);
    const value = values[middle]!;
    show(`We look at the number in the middle, at place ${middle + 1}: ${value}.`, { middle });
    if (value === wanted) {
      show(`${value} is the number that we want. We have found it at place ${middle + 1}.`, { middle, found: middle });
      return steps;
    }
    if (value < wanted) first = middle + 1;
    else last = middle - 1;
    const side = value < wanted ? "smaller than" : "bigger than";
    const rest = value < wanted ? "right" : "left";
    if (first <= last) show(`${value} is ${side} ${wanted}, so only the numbers on the ${rest} are left.`);
    else show(`${value} is ${side} ${wanted}, and no numbers are left. ${wanted} is not in the list.`);
  }
  return steps;
}

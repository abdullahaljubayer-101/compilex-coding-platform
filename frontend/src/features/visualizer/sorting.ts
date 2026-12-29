/** A number with a name of its own, so the page can show where it moves. */
export interface Item {
  id: number;
  value: number;
}

/** One picture of a sorting algorithm. The lists hold places, from 0. */
export interface SortStep {
  items: Item[];
  /** Numbers that are compared right now. */
  compared: number[];
  /** Numbers that have just moved. */
  moved: number[];
  /** Numbers that have found their last place. */
  done: number[];
  /** The part that the algorithm works on, as first and last place. */
  range: [number, number];
  /** Only for quick sort. */
  pivot: number | null;
  text: string;
}

export type Sort = (values: number[]) => SortStep[];

/** Collects the pictures while an algorithm changes the numbers. */
function record(values: number[]) {
  const items = values.map((value, id) => ({ id, value }));
  const steps: SortStep[] = [];
  const done = new Set<number>();
  const all: [number, number] = [0, items.length - 1];
  const show = (text: string, marks: Partial<Omit<SortStep, "items" | "done" | "text">> = {}) =>
    void steps.push({ compared: [], moved: [], range: all, pivot: null, ...marks, items: [...items], done: [...done].sort((a, b) => a - b), text });
  const at = (place: number) => items[place]!.value;
  const swap = (a: number, b: number) => ([items[a], items[b]] = [items[b]!, items[a]!]);
  const finish = () => {
    for (const place of items.keys()) done.add(place);
    show("All numbers are in order.");
    return steps;
  };
  return { items, done, show, at, swap, finish };
}

export const bubbleSort: Sort = (values) => {
  const { items, done, show, at, swap, finish } = record(values);
  show("We go through the numbers again and again, and compare neighbors.");
  for (let last = items.length - 1; last > 0; last--) {
    let hasSwapped = false;
    for (let place = 0; place < last; place++) {
      const [left, right] = [at(place), at(place + 1)];
      const pair = [place, place + 1];
      if (left <= right) {
        show(`${left} and ${right} are in the right order, so they stay.`, { compared: pair });
        continue;
      }
      show(`${left} is bigger than ${right}, so they have to change places.`, { compared: pair });
      swap(place, place + 1);
      hasSwapped = true;
      show(`${left} and ${right} have changed places.`, { moved: pair });
    }
    if (!hasSwapped) {
      show("Nothing changed places in this round, so everything is in order already.");
      break;
    }
    done.add(last);
    show(`The biggest number of this round, ${at(last)}, has reached its last place.`);
  }
  return finish();
};

export const mergeSort: Sort = (values) => {
  const { items, show, at, finish } = record(values);
  show("We cut the numbers into halves until each part has one number. Then we put the parts together in the right order.");

  function sort(first: number, last: number): void {
    if (first === last) return;
    const middle = Math.floor((first + last) / 2);
    const range: [number, number] = [first, last];
    sort(first, middle);
    sort(middle + 1, last);

    show(`Now we put two parts together: ${list(first, middle)} and ${list(middle + 1, last)}. Both are in order already.`, { range });
    let [left, right] = [first, middle + 1];
    while (left < right && right <= last) {
      const [a, b] = [at(left), at(right)];
      show(`We compare the first number of each part: ${a} and ${b}.`, { range, compared: [left, right] });
      if (a <= b) {
        show(`${a} comes first, and it stands in the right place.`, { range, moved: [left] });
      } else {
        // The number of the right part goes in front of what is left of the left part.
        items.splice(left, 0, ...items.splice(right, 1));
        show(`${b} is smaller, so it moves in front of the left part.`, { range, moved: [left] });
        right++;
      }
      left++;
    }
    show(`This part is in order: ${list(first, last)}.`, { range });
  }
  const list = (first: number, last: number) =>
    items
      .slice(first, last + 1)
      .map(({ value }) => value)
      .join(", ");

  sort(0, items.length - 1);
  return finish();
};

export const quickSort: Sort = (values) => {
  const { items, done, show, at, swap, finish } = record(values);
  show("We choose one number, the pivot. Smaller numbers go to its left, and all others stay on its right. Then we do the same with both sides.");

  function sort(first: number, last: number): void {
    if (first > last) return;
    if (first === last) {
      done.add(first);
      show(`${at(first)} is alone in its part, so it is in its last place.`, { range: [first, last] });
      return;
    }
    const range: [number, number] = [first, last];
    const pivot = at(last);
    show(`The last number of this part is the pivot: ${pivot}.`, { range, pivot: last });
    let border = first;
    for (let place = first; place < last; place++) {
      const value = at(place);
      if (value >= pivot) {
        show(`${value} is not smaller than ${pivot}, so it stays where it is.`, { range, pivot: last, compared: [place] });
      } else if (place === border) {
        show(`${value} is smaller than ${pivot}, and it is on the left already.`, { range, pivot: last, compared: [place] });
        border++;
      } else {
        const other = at(border);
        show(`${value} is smaller than ${pivot}, so it has to go to the left.`, { range, pivot: last, compared: [place] });
        swap(place, border);
        show(`${value} and ${other} have changed places.`, { range, pivot: last, moved: [border, place] });
        border++;
      }
    }
    if (border !== last) swap(border, last);
    done.add(border);
    show(`The pivot ${pivot} goes between the two sides. This is its last place.`, { range, moved: [border] });
    sort(first, border - 1);
    sort(border + 1, last);
  }
  sort(0, items.length - 1);
  return finish();
};

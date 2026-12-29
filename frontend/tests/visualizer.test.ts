import { describe, expect, it } from "vitest";
import { breadthFirst, depthFirst, type Graph } from "../src/features/visualizer/graphs";
import { limits, parseGraph, parseNumbers, parseSortedNumbers, parseStart, parseWanted } from "../src/features/visualizer/input";
import { binarySearch } from "../src/features/visualizer/searching";
import { bubbleSort, mergeSort, quickSort, type SortStep } from "../src/features/visualizer/sorting";

const lists = [
  [5, 2, 9, 1, 7, 4],
  [1, 2],
  [2, 1],
  [3, 3, 3],
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
  [4, 1, 4, 2, 1, 4, 3, 2, 99, 1, 50, 4],
];
const valuesOf = ({ items }: SortStep) => items.map(({ value }) => value);

describe.each([["bubble sort", bubbleSort], ["merge sort", mergeSort], ["quick sort", quickSort]] as const)("%s", (_name, sort) => {
  it.each(lists.map((list) => [list.join(" "), list] as const))("puts %s in order, and shows a true picture at every step", (_text, list) => {
    const before = [...list];
    const steps = sort(list);
    const wanted = list.toSorted((a, b) => a - b);
    // It never changes what somebody gave to it.
    expect(list).toEqual(before);
    expect(valuesOf(steps[0]!)).toEqual(list);
    expect(valuesOf(steps.at(-1)!)).toEqual(wanted);
    expect(steps.at(-1)!.done).toEqual([...list.keys()]);

    for (const [index, step] of steps.entries()) {
      expect(step.text).toMatch(/\.$/);
      // The same numbers are there all the time, and each one stays itself.
      expect(step.items.map(({ id }) => id).toSorted((a, b) => a - b)).toEqual([...list.keys()]);
      for (const { id, value } of step.items) expect(value).toBe(list[id]);
      // What is called finished never moves again.
      for (const place of step.done) expect(valuesOf(step)[place]).toBe(wanted[place]);
      for (const place of [...step.compared, ...step.moved, ...(step.pivot === null ? [] : [step.pivot])]) {
        expect(place).toBeGreaterThanOrEqual(step.range[0]);
        expect(place).toBeLessThanOrEqual(step.range[1]);
      }
      // Whatever changes its place between two pictures is marked, or stands behind something that is.
      const moved = index > 0 && valuesOf(step).join() !== valuesOf(steps[index - 1]!).join();
      if (moved) expect(step.moved.length).toBeGreaterThan(0);
    }
  });
});

describe("binary search", () => {
  const values = [3, 8, 12, 19, 27, 34, 41, 56];

  it("finds every number that is there, in a few steps", () => {
    for (const [place, wanted] of values.entries()) {
      const steps = binarySearch(values, wanted);
      expect(steps.at(-1)).toMatchObject({ found: place, middle: place });
      expect(steps.filter(({ middle, found }) => middle !== null && found === null).length).toBeLessThanOrEqual(4);
      // The number is always inside the part that is left.
      for (const { first, last } of steps) expect(first <= place && place <= last).toBe(true);
    }
  });

  it("says when a number is not there", () => {
    for (const wanted of [1, 9, 99]) {
      const last = binarySearch(values, wanted).at(-1)!;
      expect(last.found).toBeNull();
      expect(last.first).toBeGreaterThan(last.last);
      expect(last.text).toContain(`${wanted} is not in the list`);
    }
  });
});

describe("the ways through a graph", () => {
  const graph = parseGraph("A-B, A-C, B-D, B-E, C-F, E-F").value!;

  it("visit near points first, or go deep first", () => {
    expect(breadthFirst(graph, "A").at(-1)!.visited).toEqual(["A", "B", "C", "D", "E", "F"]);
    expect(depthFirst(graph, "A").at(-1)!.visited).toEqual(["A", "B", "D", "E", "F", "C"]);
    expect(breadthFirst(graph, "F").at(-1)!.visited).toEqual(["F", "C", "E", "A", "B", "D"]);
  });

  it.each([["breadth first", breadthFirst], ["depth first", depthFirst]] as const)("show true pictures and leave nothing out: %s", (_name, search) => {
    const complete = parseGraph("1-2 1-3 1-4 1-5 2-3 2-4 2-5 3-4 3-5 4-5").value!;
    for (const [some, start] of [[graph, "A"], [graph, "D"], [complete, "3"]] as [Graph, string][]) {
      const steps = search(some, start);
      expect(steps.at(-1)!.visited.toSorted()).toEqual(some.nodes);
      expect(steps.at(-1)!.waiting).toEqual([]);
      for (const { visited, edge, current } of steps) {
        expect(new Set(visited).size).toBe(visited.length);
        if (edge) expect(some.edges.some((known) => known.toSorted().join() === edge.toSorted().join())).toBe(true);
        if (current) expect(visited).toContain(current);
      }
    }
  });

  it("say which points cannot be reached", () => {
    const parts = parseGraph("A-B, C-D").value!;
    for (const search of [breadthFirst, depthFirst]) expect(search(parts, "A").at(-1)!.text).toContain("There is no way from A to C, D.");
  });
});

describe("the own input", () => {
  it("can be written in several ways", () => {
    expect(parseNumbers(" 5,2  9;1\n7 ")).toEqual({ value: [5, 2, 9, 1, 7] });
    expect(parseGraph("a-b, B - c  c-A, b-a").value).toEqual({ nodes: ["A", "B", "C"], edges: [["A", "B"], ["B", "C"], ["A", "C"]] });
    expect(parseGraph("10-9, 9-1").value!.nodes).toEqual(["1", "9", "10"]);
    expect(parseWanted(" 7 ")).toEqual({ value: 7 });
    expect(parseStart(" a ", { nodes: ["A", "B"], edges: [["A", "B"]] })).toEqual({ value: "A" });
  });

  it.each([
    ["nothing", "  ", /Write some numbers first/],
    ["only commas", ",,,", /Write some numbers first/],
    ["a word", "5, two, 9", /"two" is not one of them/],
    ["a decimal number", "1.5 2", /"1.5"/],
    ["a negative number", "-3 2", /"-3"/],
    ["zero", "0 1", /from 1 to 99/],
    ["a number that is too big", "5, 100", /"100"/],
    ["code", "<img src=x onerror=alert(1)>", /"<img" is not/],
    ["a very long word", "9".repeat(50), /"9{12}\.\.\."/],
    ["one number", "5", /at least 2/],
    ["too many numbers", Array.from({ length: 13 }, () => 5).join(" "), /These are 13 numbers. Use at most 12/],
    ["far too much", "5 ".repeat(5000), /too long/],
  ])("gets a clear message for %s", (_what, text, message) => {
    expect(parseNumbers(text).problem).toMatch(message);
  });

  it("must be in order for binary search, and needs a number to look for", () => {
    expect(parseSortedNumbers("1 2 2 9").value).toEqual([1, 2, 2, 9]);
    expect(parseSortedNumbers("2 1").problem).toMatch(/in order/);
    expect(parseSortedNumbers("2 x").problem).toMatch(/"x"/);
    for (const text of ["", "x", "1 2", "100", "-1"]) expect(parseWanted(text).problem).toBeTruthy();
  });

  it.each([
    ["nothing", "", /Write some connections first/],
    ["a point alone", "A", /like A-B/],
    ["a connection without an end", "A-", /like A-B/],
    ["a long name", "ANNA-BO", /like A-B/],
    ["three points together", "A-B-C", /like A-B/],
    ["a connection with itself", "A-A", /itself/],
    ["too many points", "A-B C-D E-F G-H I-J K-L", /These are 12 points. Use at most 10/],
    ["too many connections", ["A", "B", "C", "D", "E", "F", "G"].flatMap((a, i, all) => all.slice(i + 1).map((b) => `${a}-${b}`)).join(" "), /These are 21 connections/],
    ["far too much", "A-B ".repeat(1000), /too long/],
  ])("gets a clear message for a graph with %s", (_what, text, message) => {
    expect(parseGraph(text).problem).toMatch(message);
  });

  it("needs a point to begin at", () => {
    const graph = parseGraph("A-B").value;
    expect(parseStart("", graph).problem).toMatch(/begin/);
    expect(parseStart("Z", graph).problem).toBe('There is no point "Z". Use one of A, B.');
  });

  it("keeps the number of steps small enough to step through", () => {
    const worst = Array.from({ length: limits.most }, (_, index) => limits.most - index);
    for (const sort of [bubbleSort, mergeSort, quickSort]) expect(sort(worst).length).toBeLessThan(160);
  });
});

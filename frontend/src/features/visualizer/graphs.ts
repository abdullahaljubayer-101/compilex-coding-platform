export interface Graph {
  /** In the order of their names. */
  nodes: string[];
  edges: [string, string][];
}

/** One picture of a way through a graph. */
export interface GraphStep {
  current: string | null;
  /** In the order in which they were visited. */
  visited: string[];
  /** The queue of the breadth-first search, or the way back of the depth-first search. */
  waiting: string[];
  /** The edge that we look at. */
  edge: [string, string] | null;
  text: string;
}

export const byName = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true });

const neighborsOf = ({ edges }: Graph, node: string) =>
  edges.flatMap(([a, b]) => (a === node ? [b] : b === node ? [a] : [])).toSorted(byName);

function record() {
  const visited: string[] = [];
  const waiting: string[] = [];
  const steps: GraphStep[] = [];
  const show = (text: string, marks: Partial<Pick<GraphStep, "current" | "edge">> = {}) =>
    void steps.push({ current: null, edge: null, ...marks, visited: [...visited], waiting: [...waiting], text });
  return { visited, waiting, steps, show };
}

/** What it says at the end, also when a part of the graph has no way to it. */
function describeEnd({ nodes }: Graph, start: string, visited: string[]): string {
  const missing = nodes.filter((node) => !visited.includes(node));
  const order = `We have visited ${visited.join(", ")}, in this order.`;
  return missing.length === 0 ? order : `${order} There is no way from ${start} to ${missing.join(", ")}.`;
}

/** Breadth first: everything that is near comes before everything that is far. */
export function breadthFirst(graph: Graph, start: string): GraphStep[] {
  const { visited, waiting, steps, show } = record();
  waiting.push(start);
  show(`We begin at ${start} and put it into the queue. Whoever stands first in the queue is next.`);
  for (let node = waiting.shift(); node !== undefined; node = waiting.shift()) {
    visited.push(node);
    show(`We take ${node} from the front of the queue and visit it.`, { current: node });
    for (const neighbor of neighborsOf(graph, node)) {
      const edge: [string, string] = [node, neighbor];
      if (visited.includes(neighbor)) show(`${neighbor} was visited before, so we leave it out.`, { current: node, edge });
      else if (waiting.includes(neighbor)) show(`${neighbor} stands in the queue already.`, { current: node, edge });
      else {
        waiting.push(neighbor);
        show(`${neighbor} is new, so it goes to the end of the queue.`, { current: node, edge });
      }
    }
  }
  show(`The queue is empty. ${describeEnd(graph, start, visited)}`);
  return steps;
}

/** Depth first: one way as far as it goes, and then back to the last place with another way. */
export function depthFirst(graph: Graph, start: string): GraphStep[] {
  const { visited, waiting, steps, show } = record();
  show(`We begin at ${start} and always go on to a new neighbor, as far as we can. Then we go back.`);

  function visit(node: string): void {
    visited.push(node);
    waiting.push(node);
    show(`We visit ${node}.`, { current: node });
    for (const neighbor of neighborsOf(graph, node)) {
      const edge: [string, string] = [node, neighbor];
      if (visited.includes(neighbor)) {
        show(`${neighbor} was visited before, so we do not go there again.`, { current: node, edge });
        continue;
      }
      show(`${neighbor} is new, so we go there at once.`, { current: node, edge });
      visit(neighbor);
    }
    waiting.pop();
    const before = waiting.at(-1);
    if (before) show(`${node} has no new neighbors. We go back to ${before}.`, { current: before, edge: [node, before] });
  }
  visit(start);
  show(describeEnd(graph, start, visited));
  return steps;
}

import { cn } from "@/lib/utils";
import type { Graph, GraphStep } from "./graphs";
import type { SearchStep } from "./searching";
import type { SortStep } from "./sorting";

/** Whoever does not want things to move gets each picture at once. */
const calm = "duration-300 motion-reduce:transition-none";
const picture = "h-auto w-full";

const barWidth = 28;
const highest = 110;

export function Bars({ step }: { step: SortStep }) {
  const { items, compared, moved, done, range, pivot } = step;
  // A few numbers should not become giants.
  const width = Math.max(items.length, 8) * barWidth;
  const start = (width - items.length * barWidth) / 2;
  const tallest = Math.max(...items.map(({ value }) => value));

  const colorOf = (place: number) => {
    if (moved.includes(place)) return "fill-compilex-red-light";
    if (compared.includes(place)) return "fill-amber-300";
    if (place === pivot) return "fill-purple-300";
    return done.includes(place) ? "fill-emerald-400" : "fill-gray-500";
  };
  return (
    <svg role="img" aria-label={`The numbers now: ${items.map(({ value }) => value).join(", ")}`} viewBox={`0 0 ${width} ${highest + 24}`} className={cn(picture, "max-w-2xl")}>
      {items.map(({ id, value }, place) => {
        const height = 6 + (value / tallest) * (highest - 6);
        const isOutside = place < range[0] || place > range[1];
        return { id, value, place, height, isOutside };
      })
        // Always drawn in the same order, so that each bar can slide to its new place.
        .toSorted((a, b) => a.id - b.id)
        .map(({ id, value, place, height, isOutside }) => (
          <g key={id} transform={`translate(${start + place * barWidth} 0)`} className={cn("transition-[transform,opacity]", calm, isOutside && "opacity-40")}>
            <rect x="3" y={highest - height} width={barWidth - 6} height={height} rx="3" className={cn("transition-colors", calm, colorOf(place))} />
            <text x={barWidth / 2} y={highest + 17} textAnchor="middle" fontSize="13" className="fill-gray-100 font-mono">
              {value}
            </text>
          </g>
        ))}
    </svg>
  );
}

export function Row({ step: { values, first, last, middle, found } }: { step: SearchStep }) {
  const size = 30;
  const width = Math.max(values.length, 8) * size;
  const start = (width - values.length * size) / 2;
  const isIn = (place: number) => place >= first && place <= last;
  const left = values.filter((_, place) => isIn(place));
  const label = left.length > 0 ? `The numbers that are left: ${left.join(", ")}` : "No numbers are left";
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${width} 62`} className={cn(picture, "max-w-2xl")}>
      {values.map((value, place) => {
        const isMarked = place === middle || place === found;
        return (
          <g key={place} transform={`translate(${start + place * size} 0)`} className={cn("transition-opacity", calm, !isIn(place) && "opacity-50")}>
            <text x={size / 2} y="10" textAnchor="middle" fontSize="9" className="fill-gray-300">
              {place + 1}
            </text>
            <rect
              x="2"
              y="16"
              width={size - 4}
              height={size - 4}
              rx="4"
              className={cn(
                "transition-colors",
                calm,
                place === found ? "fill-emerald-400" : place === middle ? "fill-amber-300" : isIn(place) ? "fill-compilex-gray-light" : "fill-compilex-gray-dark",
              )}
            />
            <text x={size / 2} y="33.5" textAnchor="middle" fontSize="13" className={cn("font-mono", isMarked ? "fill-gray-900" : "fill-gray-100")}>
              {value}
            </text>
            {isMarked && (
              <text x={size / 2} y="56" textAnchor="middle" fontSize="10" className="fill-gray-100">
                {place === found ? "found" : "middle"}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** The points stand in a circle, so any graph can be drawn without a point on a line of others. */
export function GraphPicture({ graph: { nodes, edges }, step, waitingLabel }: { graph: Graph; step: GraphStep; waitingLabel: string }) {
  const { current, visited, waiting, edge } = step;
  const [width, height, radius] = [280, 220, 16];
  const places = new Map(
    nodes.map((node, index) => {
      const angle = (index / nodes.length) * 2 * Math.PI - Math.PI / 2;
      return [node, { x: width / 2 + Math.cos(angle) * 112, y: height / 2 + Math.sin(angle) * 88 }];
    }),
  );
  const isMarked = ([a, b]: [string, string]) => edge !== null && edge.includes(a) && edge.includes(b);
  const colorOf = (node: string) => {
    if (node === current) return "fill-amber-300";
    if (waiting.includes(node)) return "fill-blue-300";
    return visited.includes(node) ? "fill-emerald-400" : "fill-compilex-gray-light";
  };
  return (
    <div className="w-full space-y-4">
      <svg
        role="img"
        aria-label={`Points ${nodes.join(", ")} with the connections ${edges.map((pair) => pair.join(" to ")).join(", ")}`}
        viewBox={`0 0 ${width} ${height}`}
        className={cn(picture, "mx-auto max-w-md")}
      >
        {edges.map((pair) => {
          const [from, to] = pair.map((node) => places.get(node)!) as [{ x: number; y: number }, { x: number; y: number }];
          return (
            <line
              key={pair.join("-")}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              strokeWidth={isMarked(pair) ? 5 : 2}
              className={cn("transition-colors", calm, isMarked(pair) ? "stroke-amber-300" : "stroke-gray-500")}
            />
          );
        })}
        {nodes.map((node) => {
          const { x, y } = places.get(node)!;
          const color = colorOf(node);
          return (
            <g key={node}>
              <circle cx={x} cy={y} r={radius} className={cn("transition-colors", calm, color)} />
              <text x={x} y={y + 5} textAnchor="middle" fontSize="14" className={cn("font-mono font-semibold", color === "fill-compilex-gray-light" ? "fill-white" : "fill-gray-900")}>
                {node}
              </text>
            </g>
          );
        })}
      </svg>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-muted-foreground">Visited</dt>
        <dd className="font-mono break-words">{visited.join(" ") || "nothing yet"}</dd>
        <dt className="text-muted-foreground">{waitingLabel}</dt>
        <dd className="font-mono break-words">{waiting.join(" ") || "empty"}</dd>
      </dl>
    </div>
  );
}

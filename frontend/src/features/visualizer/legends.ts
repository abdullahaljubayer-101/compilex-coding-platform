/** What the colors of the pictures mean. */
export const sortLegend = [
  { color: "fill-gray-500", label: "Waiting" },
  { color: "fill-amber-300", label: "Compared" },
  { color: "fill-compilex-red-light", label: "Moved" },
  { color: "fill-emerald-400", label: "In its last place" },
];
export const pivotLegend = { color: "fill-purple-300", label: "Pivot" };

export const searchLegend = [
  { color: "fill-compilex-gray-light", label: "Still possible" },
  { color: "fill-amber-300", label: "In the middle" },
  { color: "fill-emerald-400", label: "Found" },
  { color: "fill-compilex-gray-dark", label: "Out" },
];

export const graphLegend = (waiting: string) => [
  { color: "fill-compilex-gray-light", label: "New" },
  { color: "fill-blue-300", label: waiting },
  { color: "fill-amber-300", label: "Here now" },
  { color: "fill-emerald-400", label: "Visited" },
];

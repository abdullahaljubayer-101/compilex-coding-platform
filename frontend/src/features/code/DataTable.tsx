import { tableSchema, type ExampleTable } from "@compilex/shared";
import { Printed } from "./RunBox";

/** Rows of a database. It scrolls inside itself when it is wider than the screen. */
export function DataTable({ title, columns, rows }: { title: string } & Pick<ExampleTable, "columns" | "rows">) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-gray-300">{title}</p>
      <div role="group" aria-label={title} tabIndex={0} className="overflow-x-auto rounded-md bg-black/25 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden">
        <table className="w-full text-left font-mono text-sm">
          <thead className="border-b border-compilex-gray-light text-gray-300">
            <tr>
              {columns.map((column, index) => (
                <th key={index} className="px-3 py-2 font-medium">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-3 py-1.5 text-muted-foreground">
                  No rows
                </td>
              </tr>
            )}
            {rows.map((row, index) => (
              <tr key={index} className="border-b border-compilex-gray-dark last:border-0">
                {row.map((cell, column) => (
                  <td key={column} className="px-3 py-1.5 whitespace-nowrap text-gray-100">
                    {cell ?? <span className="text-muted-foreground">null</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** The rows that a query gives. The judge writes the names of the columns first, and then one list for each row. */
export function QueryResult({ title, text }: { title: string; text: string }) {
  const table = readRows(text);
  return table ? <DataTable title={title} {...table} /> : <Printed title={title} text={text || "Nothing"} />;
}

/** Null when it is not complete, for example because it was too long. */
function readRows(text: string) {
  try {
    const [columns, ...rows] = text.trim().split("\n").map((line) => JSON.parse(line) as unknown);
    return tableSchema.pick({ columns: true, rows: true }).parse({ columns, rows });
  } catch {
    return null;
  }
}

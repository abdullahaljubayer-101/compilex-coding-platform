/** Helpers for problems with a database. */
type Value = string | number | null;

const quote = (value: Value) => (value === null ? "null" : typeof value === "number" ? String(value) : `'${value.replaceAll("'", "''")}'`);

/** The statement that fills a table. SQLite reads it before the query of the learner starts. */
export const insertInto = (table: string, rows: Value[][]) =>
  rows.length > 0 ? `insert into ${table} values ${rows.map((row) => `(${row.map(quote).join(", ")})`).join(", ")};\n` : "";

/** Rows in the form in which the judge reports them: the names of the columns, then one list for each row. */
export const describeRows = (names: string[], rows: Value[][]) => [names, ...rows].map((row) => JSON.stringify(row)).join("\n");

/** Like "order by" of SQLite, which compares texts by their characters and not by the rules of a language. */
export const compare = (a: string | number, b: string | number) => (a < b ? -1 : a > b ? 1 : 0);

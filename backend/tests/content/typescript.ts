import { execFile } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import ts from "typescript";

const options: ts.CompilerOptions = {
  strict: true,
  noEmit: true,
  target: ts.ScriptTarget.ES2024,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  // Every example is a program of its own, so two of them may use the same names.
  moduleDetection: ts.ModuleDetectionKind.Force,
  lib: ["lib.es2024.d.ts", "lib.dom.d.ts"],
  types: [],
  jsx: ts.JsxEmit.ReactJSX,
};

/** What the compiler says about each program. Checking all of them together is much faster than one by one. */
export function compile(programs: string[], ending: "ts" | "tsx" = "ts"): string[][] {
  const files = new Map(programs.map((code, index) => [join(import.meta.dirname, `example-${index}.${ending}`), code]));
  const host = ts.createCompilerHost(options);
  const libraries = dirname(fileURLToPath(import.meta.resolve("typescript")));
  const compiler = ts.createProgram([...files.keys()], options, {
    ...host,
    getDefaultLibLocation: () => libraries,
    fileExists: (name) => files.has(name) || host.fileExists(name),
    readFile: (name) => files.get(name) ?? host.readFile(name),
    getSourceFile: (name, version) => {
      const code = files.get(name);
      return code === undefined ? host.getSourceFile(name, version) : ts.createSourceFile(name, code, version);
    },
  });
  return [...files.keys()].map((name) =>
    ts
      .getPreEmitDiagnostics(compiler, compiler.getSourceFile(name))
      .map(({ messageText }) => (typeof messageText === "string" ? messageText : messageText.messageText)),
  );
}

/** Node.js removes the types itself and runs the rest. */
export async function run(code: string): Promise<string> {
  const { stdout } = await promisify(execFile)(process.execPath, ["--input-type=module-typescript", "--eval", code]);
  return stdout.trimEnd();
}

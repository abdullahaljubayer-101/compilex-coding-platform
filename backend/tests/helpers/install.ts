import { existsSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Takes the place of `npm install` when a test follows a tutorial, so that the tests need no network. The packages come
 * from this repo, and it stops when a tutorial names another version than the one that is tested here.
 */
const modules = join(import.meta.dirname, "../../../node_modules");
const [command, ...parameters] = process.argv.slice(2);
const isForWork = parameters.includes("--save-dev");
const packages = parameters.filter((parameter) => !parameter.startsWith("--"));

const project = JSON.parse(readFileSync("package.json", "utf8")) as Record<string, Record<string, string>>;
const wanted = { ...project["dependencies"], ...project["devDependencies"] };
for (const entry of packages) {
  const at = entry.lastIndexOf("@");
  if (at < 1) throw new Error(`${entry} has no version.`);
  const [name, version] = [entry.slice(0, at), entry.slice(at + 1)];
  (project[isForWork ? "devDependencies" : "dependencies"] ??= {})[name] = `^${version}`;
  wanted[name] = version;
}
for (const [name, version] of Object.entries(wanted)) {
  const found = (JSON.parse(readFileSync(join(modules, name, "package.json"), "utf8")) as { version: string }).version;
  if (found !== version.replace("^", "")) throw new Error(`The tutorial names ${name} ${version}, but ${found} is tested here.`);
}
if (command === "install") {
  writeFileSync("package.json", `${JSON.stringify(project, null, 2)}\n`);
  writeFileSync("package-lock.json", "{}\n");
} else if (!existsSync("package-lock.json")) throw new Error("npm ci needs the file package-lock.json.");
if (!existsSync("node_modules")) symlinkSync(modules, "node_modules");

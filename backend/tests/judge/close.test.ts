import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { judgeImage } from "../../src/adapters/runner/docker.ts";
import { judgeFolder } from "../../src/adapters/runner/judge-files.ts";

const image = judgeImage();
const hasImage = spawnSync("docker", ["image", "inspect", image], { stdio: "ignore" }).status === 0;
const closing = readFileSync(join(judgeFolder, "close.sh"), "utf8");

/** Changes a new container as root, closes it like the recipe does, and tells the rights of some files. */
function rightsAfterClosing(before: string, files: string[]): string[] {
  const script = `${before}\n${closing}\nstat --dereference --format '%a' ${files.join(" ")}\n`;
  const { stdout, stderr, status } = spawnSync(
    "docker",
    ["run", "--rm", "--interactive", "--network", "none", "--entrypoint", "sh", image, "-s"],
    { input: script, encoding: "utf8" },
  );
  expect([status, stderr]).toEqual([0, ""]);
  return stdout.trim().split("\n");
}

const aFile = (path: string, rights: string) => `cp /usr/bin/true ${path} && chmod ${rights} ${path}`;

describe.skipIf(!hasImage)("closing the machine", () => {
  it("leaves sudo as it is when it is a link to another file, like in the sandbox of Vercel", () => {
    const before = [aFile("/usr/bin/sudo.ws", "4755"), "ln -s sudo.ws /usr/bin/sudo", aFile("/usr/bin/other", "6755")];
    expect(rightsAfterClosing(before.join("\n"), ["/usr/bin/sudo", "/usr/bin/sudo.ws", "/usr/bin/other"])).toEqual(["4755", "4755", "755"]);
  });

  it("also works with a plain sudo and without any", () => {
    expect(rightsAfterClosing(aFile("/usr/bin/sudo", "4755"), ["/usr/bin/sudo"])).toEqual(["4755"]);
    expect(rightsAfterClosing(aFile("/usr/bin/sudo-like", "4755"), ["/usr/bin/sudo-like"])).toEqual(["755"]);
  });

  it("takes away the right to write from places that everyone could write to", () => {
    expect(rightsAfterClosing("mkdir -m 1777 /opt/open && touch /opt/note && chmod 666 /opt/note", ["/opt/open", "/opt/note"])).toEqual(["1775", "664"]);
  });
});

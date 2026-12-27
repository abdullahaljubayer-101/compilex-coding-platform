import { spawnSync } from "node:child_process";
import { judgeImage } from "../src/adapters/runner/docker.ts";
import { judgeFolder } from "../src/adapters/runner/judge-files.ts";

// Builds the image that runs code on this computer. It takes a minute or two and needs about 1.5 GB.
const image = judgeImage();
if (spawnSync("docker", ["image", "inspect", image], { stdio: "ignore" }).status === 0) {
  console.log(`${image} is ready.`);
} else {
  const { status } = spawnSync("docker", ["build", "--tag", image, judgeFolder], { stdio: "inherit" });
  if (status !== 0) throw new Error("Docker could not build the image of the judge. Is Docker running?");
  console.log(`${image} is ready.`);
}

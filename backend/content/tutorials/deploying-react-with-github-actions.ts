import type { Tutorial } from "./tutorial.ts";

export const deployingReactWithGithubActions: Tutorial = {
  slug: "deploying-react-with-github-actions",
  title: "Deploying React Apps with GitHub Actions",
  summary: "Test and publish an app automatically after every push.",
  tags: ["React", "CI/CD"],
  result:
    "A small React app on the internet, with an address that you can send to friends. Every push to `main` tests it and publishes it again, and a broken version never gets there.",
  writtenIn: "December 2026",
  versions: [
    { name: "Node.js", version: "26" },
    { name: "React", version: "19.3.1" },
    { name: "Vite", version: "8.4.6" },
    { name: "Vitest", version: "5.1.2" },
    { name: "actions/checkout", version: "v7" },
    { name: "actions/setup-node", version: "v7" },
    { name: "actions/upload-pages-artifact", version: "v5" },
    { name: "actions/deploy-pages", version: "v5" },
  ],
  needs: [
    "Node.js 26. Version 24 works too.",
    "Git, and an account on GitHub. The free one is enough, because this app will be public.",
    "A terminal. On Windows, use Git Bash.",
    "You have seen a React component before.",
  ],
  sections: [
    {
      title: "1. Make the project",
      content: [
        "The app splits a bill between friends. **Vite** starts it on your computer and builds the files for the internet. **Vitest** runs the tests.",
        {
          language: "shell",
          code: `mkdir split-the-bill
cd split-the-bill
npm init --yes
npm pkg set type=module scripts.dev=vite "scripts.build=vite build" "scripts.test=vitest run"
npm install react@19.3.1 react-dom@19.3.1
npm install --save-dev vite@8.4.6 @vitejs/plugin-react@6.4.0 vitest@5.1.2`,
        },
        "Some folders are made by programs, so they do not belong in Git:",
        { file: ".gitignore", language: "text", code: "node_modules\ndist" },
        "And Vite needs to know two things:",
        {
          file: "vite.config.js",
          language: "javascript",
          code: `import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  base: "./",
});`,
        },
        "`base` is important for GitHub. Your page will not live at the top of its address, but in a folder with the name of the project. With `./`, the page looks for its files next to itself, so it works in any folder. An app with several addresses of its own, for example with a router, needs the name of the folder here instead, like `/split-the-bill/`.",
      ],
    },
    {
      title: "2. Write the app",
      content: [
        "The browser opens this page first:",
        {
          file: "index.html",
          language: "html",
          code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width">
    <title>Split the bill</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>`,
        },
        {
          file: "src/main.jsx",
          language: "tsx",
          code: `import { createRoot } from "react-dom/client";
import { App } from "./App.jsx";

createRoot(document.getElementById("root")).render(<App />);`,
        },
        "The calculation gets a file of its own, because then it is easy to test. It counts in cents. 100 cannot be split into three equal parts, so somebody has to pay one cent more:",
        {
          file: "src/split.js",
          language: "javascript",
          code: `/** The parts in cents. Together they are exactly the bill. */
export function split(cents, people) {
  const part = Math.floor(cents / people);
  const rest = cents % people;
  return Array.from({ length: people }, (_, index) => (index < rest ? part + 1 : part));
}`,
        },
        {
          file: "src/App.jsx",
          language: "tsx",
          code: `import { useState } from "react";
import { split } from "./split.js";

export function App() {
  const [bill, setBill] = useState("100");
  const [people, setPeople] = useState("3");
  const cents = Math.round(Number(bill) * 100);
  const count = Number(people);
  const isReady = cents > 0 && Number.isInteger(count) && count >= 1 && count <= 50;

  return (
    <main>
      <h1>Split the bill</h1>
      <p>
        <label htmlFor="bill">Bill</label>{" "}
        <input id="bill" type="number" min="0" step="0.01" value={bill} onChange={(event) => setBill(event.target.value)} />
      </p>
      <p>
        <label htmlFor="people">People, up to 50</label>{" "}
        <input id="people" type="number" min="1" max="50" value={people} onChange={(event) => setPeople(event.target.value)} />
      </p>
      {isReady ? (
        <ol>
          {split(cents, count).map((part, index) => (
            <li key={index}>{(part / 100).toFixed(2)}</li>
          ))}
        </ol>
      ) : (
        <p>Please enter a bill and the number of people.</p>
      )}
    </main>
  );
}`,
        },
        { language: "shell", code: "npm run dev", prints: "http://localhost:5173/", keepsRunning: true },
        "Open this address in your browser. You see 33.34, 33.33 and 33.33. Stop the program with Ctrl+C when you have played enough.",
      ],
    },
    {
      title: "3. Test it",
      content: [
        "A robot will publish your app while you sleep. So it needs a way to find out if the app is right:",
        {
          file: "src/split.test.js",
          language: "javascript",
          code: `import { expect, test } from "vitest";
import { split } from "./split.js";

test("shares a bill fairly", () => {
  expect(split(9000, 3)).toEqual([3000, 3000, 3000]);
  expect(split(10000, 3)).toEqual([3334, 3333, 3333]);
});

test("never loses a cent", () => {
  for (let people = 1; people <= 50; people += 1) {
    const sum = split(9999, people).reduce((total, part) => total + part, 0);
    expect(sum).toBe(9999);
  }
});`,
        },
        { language: "shell", code: "npm test", prints: "Tests  2 passed (2)" },
        "Then build the files for the internet, to see that this works too. They land in the folder `dist`:",
        { language: "shell", code: "npm run build\nls dist", prints: "assets\nindex.html" },
      ],
    },
    {
      title: "4. Put it on GitHub",
      content: [
        "Make a new repository on the website of GitHub. Call it `split-the-bill`, make it public, and add no files to it. Then send your project there, with your own name in the address:",
        {
          language: "shell",
          code: `git init --initial-branch=main
git add .
git commit -m "Add an app that splits a bill"
git remote add origin https://github.com/YOUR-NAME/split-the-bill.git
git push -u origin main`,
          prints: "main -> main",
        },
        "The first push asks you to sign in. The password of your GitHub account does not work there. Choose one of these ways:",
        "- **In the browser:** Git for Windows opens a window of your browser, where you sign in as usual. On a Mac or on Linux, you get the same when you install Git Credential Manager.",
        "- **With the GitHub CLI:** install it and run `gh auth login`. Choose GitHub.com and HTTPS, and answer yes when it asks whether Git should use this sign-in too. Then push again.",
        "Some people paste a **personal access token** in place of the password. It needs the permission to change workflows too, or GitHub rejects the push in part 5. In a classic token, this is the scope `workflow`. In a fine-grained token, it is write access to Contents and to Workflows. A token is as secret as a password, so never write it into a file of the project.",
        "**GitHub Pages** is the part of GitHub that shows websites. Tell it that a workflow will bring the files: open **Settings** in your repository, then **Pages**, and choose **GitHub Actions** as the source.",
        "GitHub Pages is free for public repositories. Anybody can see the page and the code.",
      ],
    },
    {
      title: "5. Write the workflow",
      content: [
        "A **workflow** is a file that tells GitHub what to do, and when. It must be in this folder:",
        {
          file: ".github/workflows/deploy.yml",
          language: "yaml",
          code: `name: Deploy

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 26
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run build
      - uses: actions/upload-pages-artifact@v5
        with:
          path: dist

  deploy:
    needs: build
    if: github.event_name == 'push'
    runs-on: ubuntu-latest
    permissions:
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    concurrency: pages
    steps:
      - uses: actions/deploy-pages@v5
        id: deployment`,
        },
        "Read it from the top:",
        "- `on` says when it runs: after a push to `main`, and for every pull request.",
        "- `build` gets your code, installs the packages, tests and builds. `npm ci` installs exactly the versions from `package-lock.json`, so GitHub tests the same thing as you. If one step fails, the rest does not run.",
        "- `needs: build` is the lock on the door. Without a green build there is no `deploy`, and the old version stays online.",
        "- `if` keeps pull requests out. They are tested, but not published.",
        "- `permissions` gives each part only what it needs. The build runs code from many packages, so it can read your files, but it cannot publish anything.",
        "- `concurrency` lets only one deployment run at a time.",
        "Send it to GitHub:",
        {
          language: "shell",
          code: `git add .github
git commit -m "Test and publish the app after every push"
git push`,
          prints: "main -> main",
        },
        "Open the tab **Actions** in your repository and watch. When both jobs are green, the address of your page stands in the job `deploy`. It looks like `https://YOUR-NAME.github.io/split-the-bill/`.",
      ],
    },
    {
      title: "6. See it say no",
      content: [
        "You only know that a lock works when you have tried the door. Make a branch, and break the calculation on purpose:",
        { language: "shell", code: "git switch -c try-to-break-it" },
        {
          file: "src/split.js",
          language: "javascript",
          code: `/** The parts in cents. Together they are exactly the bill. */
export function split(cents, people) {
  return Array.from({ length: people }, () => Math.round(cents / people));
}`,
        },
        { language: "shell", code: "npm test", prints: "Tests  2 failed (2)" },
        "This is what the robot will see too. Push the branch and open a pull request for it:",
        { language: "shell", code: 'git commit -a -m "Split in a simpler way"\ngit push -u origin try-to-break-it', prints: "try-to-break-it -> try-to-break-it" },
        "The pull request shows a red cross, and `deploy` does not run. Your page still has the right version. Close the pull request, and go back:",
        { language: "shell", code: "git switch main\nnpm test", prints: "Tests  2 passed (2)" },
      ],
    },
    {
      title: "7. Before you publish something of your own",
      content: [
        "- Everything in `dist` is public. A variable whose name starts with `VITE_` is written into these files, so it must never hold a password or a secret key. A page in the browser cannot keep a secret. For that, you need a server.",
        "- This workflow needs no key at all. GitHub gives each run a permission of its own, which ends with the run.",
        "- When a workflow really needs a secret, store it in the settings of the repository, under the secrets for Actions. Never write it into the file.",
        "- Look at the versions now and then. An action like `actions/checkout@v7` gets small updates by itself, but not the next large version.",
        "Now change something, for example the title, and push it to `main`. A few minutes later, the whole world can see it.",
      ],
    },
  ],
};

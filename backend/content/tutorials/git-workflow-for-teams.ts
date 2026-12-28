import type { Commands, File, Tutorial } from "./tutorial.ts";

const menu = (...lines: string[]): File => ({ file: "menu.txt", language: "text", code: lines.join("\n") });
const run = (code: string, prints?: string): Commands => ({ language: "shell", code, ...(prints && { prints }) });

export const gitWorkflowForTeams: Tutorial = {
  slug: "git-workflow-for-teams",
  title: "Git Workflow for Teams",
  summary: "Work on the same code with others without losing anything: branches, reviews and conflicts.",
  tags: ["Git", "Teamwork"],
  result:
    "A small project with the work of two people in it. On the way, you have solved a conflict, a rejected push and a mistake that was already published.",
  writtenIn: "December 2026",
  versions: [{ name: "Git", version: "2.56" }],
  needs: [
    "Git. Any version from 2.31 on works. `git --version` tells you which one you have.",
    "A terminal. On Windows, use Git Bash.",
    "You know what a commit is. An account on GitHub is only needed for part 7.",
  ],
  sections: [
    {
      title: "1. Two people and a shared place",
      content: [
        "You will play both people of a small team, **Mina** and **Omar**. They write the menu of a tea house. Everything happens in one folder on your computer, so nothing can go wrong for real.",
        "`shared.git` takes the place of GitHub. It is a **bare** repository: it only stores the work, and nobody edits files in it. Mina and Omar each get an own copy of it:",
        run(`mkdir tea-house
cd tea-house
git init --bare --initial-branch=main shared.git
git clone shared.git mina
git clone shared.git omar`),
        "Git warns that you have cloned an empty repository. That is right. Now tell each copy who works in it:",
        run(`git -C mina config user.name "Mina"
git -C mina config user.email "mina@example.com"
git -C omar config user.name "Omar"
git -C omar config user.email "omar@example.com"`),
        "Mina begins. Go into her folder:",
        run("cd mina"),
        "Write the first menu there:",
        menu("Tea 20", "Coffee 35", "Cake 50"),
        "Then store it and share it:",
        run(`git add menu.txt
git commit -m "Add the menu"
git push -u origin main`, "main -> main"),
        "`main` is the branch that counts. Whatever is on it should always work. `-u` makes Git remember where this branch belongs, so from now on `git push` is enough.",
      ],
    },
    {
      title: "2. One branch for each task",
      content: [
        "Mina wants new prices. She does not change `main`. She makes a **branch**, a line of work of her own, and gives it a name that says what it is for:",
        run("git switch -c new-prices", "Switched to a new branch 'new-prices'"),
        menu("Tea 25", "Coffee 35", "Cake 50", "Juice 40"),
        "Look at what you have changed before every commit. It is the cheapest way to find a mistake. If the text fills the whole window, press Q to leave it:",
        run("git diff", ` Coffee 35
 Cake 50
+Juice 40`),
        run(`git add menu.txt
git commit -m "Raise the price of tea, and add juice"
git push -u origin new-prices`, "new-prices -> new-prices"),
        "At the same time, Omar works on something else. He gets the newest `main` first, and then makes a branch too:",
        run(`cd ../omar
git pull
git switch -c mint-tea`, "Switched to a new branch 'mint-tea'"),
        "Omar does not know about the new prices. In his folder, he writes:",
        menu("Mint tea 30", "Coffee 35", "Cake 50"),
        run(`git add menu.txt
git commit -m "Offer mint tea"
git push -u origin mint-tea`, "mint-tea -> mint-tea"),
      ],
    },
    {
      title: "3. Read the work of others",
      content: [
        "Before something goes into `main`, another person reads it. This is a **review**. It finds mistakes, and afterwards two people know the change and not only one. Omar looks at the work of Mina:",
        run(`git fetch
git log --format="%an: %s" main..origin/new-prices`, "Mina: Raise the price of tea, and add juice"),
        run("git diff main origin/new-prices", `-Tea 20
+Tea 25
 Coffee 35
 Cake 50
+Juice 40`),
        "`git fetch` gets the news from the shared place, but changes none of your files. `origin/new-prices` is the branch as it is there. A line with a minus is gone, and a line with a plus is new.",
        "Say what you would change, and why. Ask when you do not understand something. And speak about the code, never about the person.",
      ],
    },
    {
      title: "4. Bring it into main",
      content: [
        "Omar likes the change. So Mina merges it, shares the new `main`, and removes the branch, which nobody needs any more:",
        run(`cd ../mina
git switch main
git merge new-prices`, `Fast-forward
 menu.txt | 3 ++-
 1 file changed, 2 insertions(+), 1 deletion(-)`),
        run(`git push
git branch -d new-prices
git push origin --delete new-prices`, "[deleted]         new-prices"),
        "**Fast-forward** means that nothing else has happened on `main` since Mina started. Git only had to move it forward to her commit.",
      ],
    },
    {
      title: "5. Solve a conflict",
      content: [
        "Now Omar wants to finish. But `main` has changed since he started. So he brings the new `main` into his branch first, where he can test everything in peace:",
        run(`cd ../omar
git fetch
git merge origin/main`, `CONFLICT (content): Merge conflict in menu.txt
Automatic merge failed; fix conflicts and then commit the result.`),
        "Do not be afraid of this message. Nothing is lost. Both have changed the same line, and Git cannot know what you want. It asks you. Look into the file:",
        run("cat menu.txt", `<<<<<<< HEAD
Mint tea 30
=======
Tea 25
>>>>>>> origin/main
Coffee 35
Cake 50
Juice 40`),
        "Above the line of equal signs is your own version, and below it the one from `main`. The juice came along without any question, because Omar has not touched that place.",
        "Now decide what is right. Often it is neither of the two versions, but both ideas together. When you are not sure, ask the other person. Write the file as it should be, without the three lines with signs:",
        menu("Tea 25", "Mint tea 30", "Coffee 35", "Cake 50", "Juice 40"),
        run(`git add menu.txt
git commit -m "Keep both teas"
git push`, "mint-tea -> mint-tea"),
        "If a conflict is ever too much for you, `git merge --abort` brings everything back to how it was before the merge.",
        "Mina reads the change, and Omar brings it into `main`:",
        run(`git switch main
git pull
git merge mint-tea
git push`, "main -> main"),
        run("cat menu.txt", "Tea 25\nMint tea 30\nCoffee 35\nCake 50\nJuice 40"),
      ],
    },
    {
      title: "6. When something goes wrong",
      content: [
        "Mina is in a hurry. She writes directly into `main`, and she makes a mistake with the price of the cake:",
        run("cd ../mina"),
        menu("Tea 25", "Coffee 35", "Cake 5", "Juice 40"),
        run(`git commit -a -m "Change the price of cake"
git push`, "! [rejected]        main -> main (fetch first)"),
        "Git says no, because the shared `main` has work from Omar that Mina does not have yet. Pushing it anyway would throw that away. **Never answer this message with `--force`** on a branch that others use. Get their work first, and put your own commit on top of it:",
        run(`git pull --rebase
git push`, "main -> main"),
        "Now the wrong price is public. Do not delete the commit, because others may have it already. Make a new commit that does the opposite:",
        run(`git revert --no-edit HEAD
git push`, "main -> main"),
        "The history tells the whole story, and the menu is right again:",
        run('git log --reverse --format="%an: %s"', `Mina: Add the menu
Mina: Raise the price of tea, and add juice
Omar: Offer mint tea
Omar: Keep both teas
Mina: Change the price of cake
Mina: Revert "Change the price of cake"`),
        run("cat menu.txt", "Tea 25\nMint tea 30\nCoffee 35\nCake 50\nJuice 40"),
      ],
    },
    {
      title: "7. The same on GitHub",
      content: [
        "In a real team, GitHub takes the place of `shared.git`. The commands stay the same. Only the review and the merge happen on the website, in a **pull request**:",
        "- **Ask:** push your branch, open the repository on GitHub and press the button for a new pull request. Write what you have changed and why.",
        "- **Read:** the other person opens the tab with the changed files, leaves comments next to the lines, and approves the change or asks for another one. Nobody can approve an own pull request.",
        "- **Improve:** new commits on the same branch show up in the pull request by themselves.",
        "- **Merge:** press the button for it, and then the one that deletes the branch. At home, `git switch main` and `git pull` get the result.",
        "GitHub can also protect `main` for you. In the settings of the repository, under the rules, you can demand a pull request before every merge. Then a hurry like the one of Mina cannot happen. This is free for public repositories. For private ones, GitHub asks for a paid plan.",
      ],
    },
    {
      title: "8. Agree on a few rules",
      content: [
        "A workflow only helps when everybody follows it. These rules are a good start for a small team:",
        "- `main` always works. Everything else happens on branches.",
        "- A branch has one task and lives for a few days, not for weeks. Small changes are easy to read, and they rarely end in a conflict.",
        "- Everybody gets the newest `main` before starting something new.",
        "- A commit message says what the change does, so that somebody still understands it next year.",
        "- Passwords and keys never go into Git. If it happens, a new commit does not help, because the old one still holds the secret. Make the secret invalid at once, and then get a new one.",
        "You can delete the folder `tea-house` now. Or keep it, and make some more conflicts on purpose. It is the best way to lose the fear of them.",
      ],
    },
  ],
};

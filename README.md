# ⚡ CompileX

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)
![Postgres](https://img.shields.io/badge/Postgres-17-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)

**CompileX is a place to practice real coding.** You write code in the browser, hidden tests check it, and you collect points, badges and a place on the leaderboard. There are also short courses, an algorithm visualizer, a small job portal and an AI assistant. 👨‍💻

It started as a **university team project**, where we designed and built the frontend. Later I rebuilt it as a **full-stack app** with my own API, a database and a judge that runs code safely.

🎬 **You can try every feature in the demo, without an account.** One click, and you are in.

<!-- LIVE LINK: add it here when the site is online -->

> 🚧 The site is not online yet. I will add the link here as soon as it is. Until then, you can run it on your computer with two commands.

<!-- SCREENSHOT: the home page -->

## 🎭 One demo, three roles

| Role | What you can try |
| ---- | ---------------- |
| 🧑‍🎓 **Learner** | Solve a problem, take a lesson with a quiz, follow people, apply for a job |
| 🏢 **Employer** | Post a job, read applications, open a CV, invite somebody to an interview |
| 🛡️ **Admin** | Approve companies and jobs, manage people and content, read the numbers and the log |

The roles belong to one story: post a job as the employer, approve it as the admin, and apply for it as the learner. Every visitor gets a private copy, so nobody disturbs anybody else. The demo sends no emails and has no password to change, and the page says so where it matters.

People, companies and jobs with the label "Sample" are made up, so that no page is empty.

<!-- SCREENSHOT: a problem with the editor and the result -->

## ✨ What is inside

- 🧩 **30 problems** from algorithms to SQL, with hints, saved drafts, hidden tests and a challenge every week
- 💻 **A compiler page** for JavaScript, Python, Java, C and C++, with your own input
- 📚 **6 courses with 30 lessons and quizzes**, and 6 step-by-step tutorials. Tests run the code in them
- 📊 **A visualizer** for sorting, searching and graphs, with your own numbers
- 🏆 **Points, levels, streaks and 8 badges**, and a leaderboard with friends
- 💼 **A job portal** with companies, approvals, applications and private CVs
- 🤖 **An assistant** that explains errors, reviews code and gives hints. It uses only the free plans of AI companies, and the next one takes over when one is used up
- 🔐 **Accounts** with email codes, two-step sign-in and a list of your devices
- 📱 It works on a phone and with the keyboard

<!-- SCREENSHOT: the leaderboard on a phone -->

## 🛠️ Tech stack

| Part | Tools |
| ---- | ----- |
| Website | React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, CodeMirror |
| API | Node.js 24, Express 5, TypeScript, Zod |
| Database, login, files | Postgres with Kysely, Supabase |
| Judge | A closed machine for each run: Vercel Sandbox online, Docker on a computer |
| Tests | Vitest, Playwright, GitHub Actions |

## 🧱 How the parts fit together

```mermaid
flowchart LR
    B["🌐 Website<br/>React"] -->|"/api"| A["⚙️ API<br/>Express"]
    A --> D[("🗄️ Postgres")]
    A --> L["🔑 Login and files<br/>Supabase"]
    A --> J["📦 Judge<br/>one machine for each run"]
    A --> M["✉️ Email<br/>Gmail"]
    A --> I["🤖 Free AI companies"]
```

The website talks only to my API, and only the API knows the services behind it. Each service sits behind a small interface, so I can replace it without touching the rest. [Switching providers](docs/SWITCHING-PROVIDERS.md) shows how.

The code of a visitor never runs inside the API. It runs in a machine without internet and without secrets, and the machine is destroyed after the run. [The judge](docs/JUDGE.md) explains it.

## 🚀 Run it on your computer

You need [Node.js 24](https://nodejs.org).

```bash
git clone https://github.com/abdullahaljubayer-101/compilex-coding-platform.git
cd compilex-coding-platform
npm install
npm run dev
```

Open `http://localhost:5173`. That is all: without any setting, everything is kept in memory and is gone after a restart.

**More, if you want it:**

- **Run code:** start Docker and run `npm run judge:image --workspace backend` once. It builds the machine for the judge, which takes a few minutes.
- **Sign up:** no email leaves your computer. Each one becomes a file in `backend/.emails`, and your code is in there.
- **Keep the data:** copy `backend/.env.example` to `backend/.env` and write the address of an empty Postgres database into `DATABASE_URL` and `MIGRATION_DATABASE_URL`. Then run `npm run migrate --workspace backend` and `npm run seed --workspace backend`. Passwords still live in memory until you add a Supabase project too, so sign up again after a restart, or use the demo.

| Command | What it does |
| ------- | ------------ |
| `npm test` | All tests of the API and the website. No database and no internet needed |
| `npm run lint`, `npm run typecheck` | Checks the code |
| `npm run build` | Builds the website |
| `npm run e2e` | Uses the site in a real browser. It needs `npm run build`, the image of the judge, and once `npx playwright install chromium` |

## 📁 Folders

```text
frontend/   the website
backend/    the API, the judge, and all problems, courses and tutorials
shared/     types and checks that both sides use
e2e/        tests in a real browser, on a phone and on a desktop
docs/       how it works, and why I built it this way
```

Good places to start reading: [architecture](docs/ARCHITECTURE.md), [the judge](docs/JUDGE.md), [the API](docs/API.md) and [my decisions](docs/DECISIONS.md).

## 👥 Team

We made the first version, the frontend, together at university:

| Member | Worked on |
| ------ | --------- |
| **Abdullah Al Jubayer** | Project setup, problem detail page, navbar |
| **Tansim Zannat Ridita** | Landing page, jobs and practice pages |
| **Suriya Najnine Nisamoni** | Learn page |
| **Sadia Afrin Anika** | Leaderboard page |

## 📄 License

Released under the [MIT License](LICENSE).

---

Made by **Abdullah Al Jubayer** and team · [GitHub](https://github.com/abdullahaljubayer-101) · [Portfolio](https://abdullahaljubayer.com)

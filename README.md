# ⚡ CompileX

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000000?style=flat-square)
![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)
![Status](https://img.shields.io/badge/Status-Becoming%20Full%20Stack-orange?style=flat-square)

**CompileX** is an all-in-one coding platform: write and run code, solve problems, climb the leaderboard, follow learning paths and find tech jobs, all in one place. 👨‍💻🏆

It started as a **university team project**, where we designed and built the whole frontend. Accounts, the demo, the compiler and the practice problems are real now. The older pages are interactive but still run on mock data.

> 🚧 **What's next:** I'm turning CompileX into a **full-stack app**, with a real backend, database, authentication and a working code runner and judge. This README will grow as those pieces land.

---

## ✨ Pages

| Page | Route | What's there |
| ---- | ----- | ------------ |
| 🏠 **Landing** | `/` | Hero, feature cards, a live-looking code preview and a call to action |
| 🧩 **Practice** | `/practice` | Problems from algorithms to SQL with search, filters, bookmarks, points and a weekly challenge |
| 📝 **Problem detail** | `/practice/problem/:slug` | Statement, examples and hints, a code editor for five languages or SQL, *Run* and *Submit* with hidden tests, saved drafts and past answers |
| 📚 **Learn** | `/learn` | Three learning paths, six courses with 30 lessons and quizzes, and six step-by-step tutorials. Every example is tested, and the progress is kept |
| 🏆 **Leaderboard** | `/leaderboard` | All time, this month, friends and weekly improvers, with XP, levels, streaks and badges |
| 💼 **Jobs** | `/jobs`, `/applications`, `/employer`, `/admin/approvals` | Learners search, save the list as CSV, apply with a CV and follow the answers. Employers post jobs and answer. Admins approve them first |
| 🤖 **Assistant** | `/assistant` | Questions about code, errors, reviews and hints, answered by free AI models. When one is used up, the next one takes over |
| 🛠️ **Admin** | `/admin`, `/admin/users`, `/admin/content`, `/admin/audit` | Numbers, people and roles, the texts of the content, and a log of every change |
| 🔑 **Accounts** | `/sign-in`, `/sign-up`, `/settings` | Email codes, passwords, two-step sign-in, devices and your profile |
| 🎬 **Demo** | `/demo` | One click to look around as a learner, an employer or an admin, without an account |

### 🗺️ Roadmap

The full-stack version will bring the features the landing page promises:

- [x] Backend API and database
- [x] User accounts and authentication
- [x] **Multi-language code compiler**
- [x] **Automatic judging system** for practice problems
- [x] **Ranks and badges** on a real leaderboard
- [x] **Algorithm visualizer**, courses and tutorials
- [x] **Jobs portal** with applications, CVs and approvals
- [x] Built-in **AI assistant** that explains errors, reviews code and gives hints

## 🛠️ Tech stack

| Area | Tools |
| ---- | ----- |
| Website | React 19, Vite, TypeScript, Tailwind CSS 4, shadcn/ui (Radix UI), Lucide icons |
| Routing and data | React Router v8, TanStack Query |
| API | Express 5, TypeScript, Zod |
| Database | Postgres through Kysely |
| Tests | Vitest, Playwright, GitHub Actions |
| Hosting | Vercel |

## 🚀 Run it locally

```bash
git clone https://github.com/abdullahaljubayer-101/compilex-coding-platform.git
cd compilex-coding-platform
npm install
npm run dev
```

You need Node.js 24. Then open `http://localhost:5173`.

That starts the website and the API. Without a database, the API keeps its data in memory and forgets it when it stops. To use your own Postgres, copy `backend/.env.example` to `backend/.env`, fill in the two database addresses and run `npm run migrate --workspace backend`, then `npm run seed --workspace backend` for the sample people.

Emails are not sent from your computer. They become files in `backend/.emails`, and the sign-in codes are in there.

| Command | What it does |
| ------- | ------------ |
| `npm run dev` | Starts the website and the API |
| `npm test` | Runs the backend tests, no database or internet needed |
| `npm run lint`, `npm run typecheck` | Checks the code |
| `npm run build` | Builds both apps |
| `npm run e2e` | Opens every page in a real browser, after `npm run build` and `npx playwright install chromium` |

## 📁 Project structure

```text
backend/            # The API: Express + TypeScript
shared/             # Types and checks that both sides use
frontend/           # The website: React + Vite + TypeScript
└── src/
    ├── components/ # Navbar, Hero, Features, CodePreview, Footer + shadcn/ui components
    ├── features/   # One folder for each part: practice, learn, jobs, employer, approvals...
    ├── pages/      # Index, NotFound
    ├── hooks/
    ├── lib/
    └── App.tsx     # Routes
docs/               # Plan, decisions and progress
```

## 👥 Team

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

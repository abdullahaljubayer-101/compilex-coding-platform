# ⚡ CompileX

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000000?style=flat-square)
![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)

**CompileX** is an all-in-one coding platform concept: write and run code, solve problems, climb the leaderboard, follow learning paths and find tech jobs, all in one place. 👨‍💻🏆

We built this frontend as a **university team project**. It's a **UI prototype**: every page is designed and interactive, but it runs on mock data, without a real backend or code runner yet.

---

## ✨ Pages

| Page | Route | What's there |
| ---- | ----- | ------------ |
| 🏠 **Landing** | `/` | Hero, feature cards, a live-looking code preview and a call to action |
| 🧩 **Practice** | `/practice` | Problem list across topics like algorithms, data structures, front-end, APIs and SQL |
| 📝 **Problem detail** | `/practice/problem/:id` | Problem statement, examples, constraints, a code editor with language picker, and *Run* / *Submit* buttons |
| 📚 **Learn** | `/learn` | Learning paths (Front-End, Back-End, Full-Stack) and tutorials with progress tracking |
| 🏆 **Leaderboard** | `/leaderboard` | Global ranking of coders |
| 💼 **Jobs** | `/jobs` | Job and internship board with search and filters for job type and experience level |

### 🧠 Planned platform features

The landing page lays out where we want CompileX to go: a **multi-language code compiler**, an **automatic judging system**, **ranks and badges**, an **algorithm visualizer**, a **jobs portal** and a built-in **AI assistant**.

## 🛠️ Tech stack

| Area | Tools |
| ---- | ----- |
| Framework | React 18 + Vite |
| Language | TypeScript |
| UI | Tailwind CSS, shadcn/ui (Radix UI), Lucide icons |
| Routing | React Router v6 |
| Data / forms | TanStack Query, React Hook Form, Zod |

## 🚀 Run it locally

```bash
git clone https://github.com/abdullahaljubayer-101/compilex.git
cd compilex
npm install
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

## 📁 Project structure

```text
src/
├── components/     # Navbar, Hero, Features, CodePreview, Footer + shadcn/ui components
├── pages/          # Index, Practice, ProblemDetail, Learn, Leaderboard, Jobs, NotFound
├── hooks/
├── lib/
└── App.tsx         # Routes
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

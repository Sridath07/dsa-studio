# DSA Studio — Personal Coding & Algorithm Practice

A minimalistic, distraction-free Data Structures & Algorithms practice workspace built with React, TypeScript, Monaco Editor, Tailwind CSS, and a local multi-language code execution server.

## Features

- **495-Problem A–Z DSA Roadmap:** Organized across 20 progressive steps with search, difficulty/status filters, bookmarks, and a **Resume Practice** shortcut.
- **277+ Full Problem Statements:** Built-in problem descriptions, examples (with 1-click **Use as Stdin**), constraints, and hints.
- **Side-by-Side Split Workspace:** Resizable problem description on the left and VS Code-grade **Monaco Editor** on the right.
- **Multi-Language Local Runner:** Execute **Java**, **Python 3**, **JavaScript (Node)**, and **C++ 17** locally against custom stdin or automated test cases.
- **Smart Error Diagnostics:** Strips temp paths, highlights the failing line with a **Jump to Line** button, and explains common compiler/runtime errors in plain English.
- **Personal Productivity:** Customizable workspace name, daily goal & streak tracker, interview stopwatch, personal revision notes, custom test cases, and DSA code snippets — all persisted locally in `localStorage`.

## Keyboard Shortcuts

- `Ctrl + Enter` (or `Cmd + Enter`) — Run with Custom Stdin
- `Ctrl + Shift + Enter` (or `Cmd + Shift + Enter`) — Run All Test Cases / Submit
- `Ctrl + S` (or `Cmd + S`) — Save indicator
- `Ctrl + Mouse Wheel` — Zoom editor font size

## Getting Started

### Prerequisites
- **Node.js** (v18+)
- Language runtimes you want to execute locally:
  - **Java** (`javac` & `java`)
  - **Python 3** (`python` or `python3`)
  - **C++** (`g++`, optional)
  - **JavaScript** (uses your installed `node`)

### Development
```bash
npm install
npm run dev
```
Open **http://localhost:5173** in your browser.

### Production (Single Server)
```bash
npm install
npm run build
npm start
```
The Express server will serve both the built frontend and the `/api` code runner on **http://localhost:3001** (or `process.env.PORT`).

## Project Structure
- `src/components/Navbar.tsx` — Top navigation, editable workspace name, streak & progress
- `src/components/SheetDashboard.tsx` — Minimalistic A–Z roadmap, filters, and daily goals
- `src/components/ProblemWorkspace.tsx` — Split-pane problem viewer, Monaco editor, and console
- `src/data/` — Roadmap (`sheet.json`), problem statements (`fetched_problems.json`, `problems.ts`), and DSA snippets (`snippets.ts`)
- `server/index.js` — Local code execution API (`/api/health`, `/api/run`) and production static server

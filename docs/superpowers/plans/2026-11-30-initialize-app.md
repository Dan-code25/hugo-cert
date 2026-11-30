# Application Setup Implementation Plan

> **For agentic workers:** Use the executing-plans skill to implement this approved setup inline. Track completion with the checkboxes below.

**Goal:** Initialize the approved folder skeleton and a working React, TypeScript, Tailwind CSS, and Lucide starter.

**Architecture:** A Vite browser application with feature-based directories. Only the entry point and a minimal application shell are implemented; authentication and certificate functionality remain deferred.

**Tech Stack:** React, TypeScript, Vite, Tailwind CSS through its Vite plugin, lucide-react, npm.

**Spec:** [PRD](../../PRD.md), [project structure](../../project-structure.md), and approved decisions Q32–Q34 plus the explicit Lucide selection.

## Global Constraints

- Install only the approved baseline packages and `lucide-react`, plus their required transitive dependencies.
- Do not install/configure Supabase, routing, linting, formatting, testing, CSV, PDF, or ZIP dependencies.
- Create directories with `.gitkeep` where needed; do not create fake feature implementations.
- Keep existing documentation and skill materials intact.
- Use exact direct dependency versions and retain `package-lock.json`.

## Review Focus

- Existing nonempty workspace: initialize in place without running a destructive scaffolding command.
- Node compatibility: use the available Node 22.18.0 and compatible packages; match Node typings to major 22.
- Real Tailwind compilation: verify computed styles in the rendered starter, not just a successful import.
- Dependency boundary: ensure Supabase and other deferred direct dependencies are absent.
- Repository hygiene: ignore dependency/build artifacts and retain intended empty directories.

## Task 1: Initialize the application and folder skeleton

**Files:** `package.json`, `index.html`, `vite.config.ts`, `tsconfig*.json`, `.gitignore`, `.env.example`, `src/main.tsx`, `src/app/App.tsx`, `src/styles/globals.css`, and `.gitkeep` files in approved empty directories.

**Interfaces:** The HTML entry loads `src/main.tsx`; the entry renders `App`; the Vite config composes React and Tailwind plugins.

- [x] Create minimal strict TypeScript/Vite configuration and the approved directory skeleton.
- [x] Create a static starter that imports a Lucide icon and uses Tailwind utilities.
- [x] Install only the approved packages and write the npm lockfile.

## Task 2: Verify and document the setup

**Files:** `README.md`, `docs/project-structure.md`, this plan.

**Interfaces:** `npm run dev`, `npm run typecheck`, `npm run build`, and `npm run preview` are documented runnable commands.

- [x] Run `npm run build`; expect TypeScript checking and a successful production bundle.
- [x] Run `npm ls --depth=0`; expect only approved direct dependencies and no peer-resolution errors.
- [x] Confirm `.gitkeep` files and ignored generated artifacts.
- [x] Start the application and verify text, Lucide SVG, computed Tailwind styles, and browser console through Orca's browser.
- [x] Document setup, commands, current implementation status, and deferred dependencies.
- [x] Obtain one focused independent review; resolve material findings and record verification results.

## Execution Notes

- The repository has no initial commit, so no committed worktree base exists. Setup runs in the existing workspace on the new `chore/initialize-app` branch, preserving all existing untracked materials.
- This task is configuration and a static starter. Build/type checking and browser inspection are proportionate verification; no test dependency or implementation-mirroring test is introduced.
- The user approved execution of this setup; no further dependency approval is required for the listed packages.

## Verification Results

| Check                   | Result                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------ |
| Dependency installation | Completed successfully; npm reported zero vulnerabilities at installation time       |
| `npm run build`         | Passed TypeScript project checks and Vite production bundling                        |
| `npm ls --depth=0`      | Exactly the eleven approved direct packages; no dependency errors                    |
| Directory skeleton      | Nine `.gitkeep` files retain the approved empty directories                          |
| Ignore rules            | `node_modules`, `dist`, and local environment files ignored; `.env.example` retained |
| Browser rendering       | Correct document title, heading, and setup text; screenshot visually inspected       |
| Tailwind styles         | Computed main display `flex`, viewport-height minimum, card top border `4px`         |
| Lucide                  | SVG present with Lucide class and computed width `40px`                              |
| Browser console         | No entries reported                                                                  |
| Independent review      | No material findings in source, configuration, dependency boundary, or documentation |

The local development server was left running at `http://127.0.0.1:5173/` in the Orca terminal named **Hugo dev server**. No commit, deployment, Supabase setup, or certificate-feature implementation was performed.

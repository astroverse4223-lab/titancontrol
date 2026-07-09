# Titan Control Center — Design Spec

**Date:** 2026-06-21
**Status:** Approved (foundation-first delivery)

## Overview

A production-ready Electron desktop application: a futuristic "mission control"
operations dashboard (glassmorphism / cyberpunk / modern SaaS) with 15 feature
areas, real SQLite-backed data, secure IPC, theming, and rich animation.

## Delivery Strategy

**Foundation first, deep.** Build the complete secure spine plus a set of fully
working feature pages end-to-end, then expand feature-by-feature. Every layer
must actually function (real data, real IPC) before the next begins. The app is
set up and run locally on Windows to verify each layer.

### Layer 1 (this build) — Foundation + Spine + First Features
- Secure Electron shell: frameless custom title bar (min/max/close), window
  blur/vibrancy, system tray, single-instance lock, auto-save, auto-update
  framework (electron-updater, no publish endpoint).
- Auth: Login + Register, bcrypt hashing, electron-store sessions, Remember Me,
  RBAC enforced on routes. Seeded admin: `admin@titan.dev` / `admin`.
- App spine: animated collapsible sidebar (15 items, nested menus, icons),
  React Router with lazy routes + code splitting, dark/light theme switching
  with persistence, the glassmorphism design system.
- Dashboard: 8 animated live stat cards, 5 Chart.js charts on seeded data,
  activity feed, 5 functional quick-action buttons.
- Users: full CRUD vs SQLite — create/edit/delete, search, sort, filter,
  pagination, roles, virtualized table.
- System Monitoring: real machine data (CPU/RAM/disk/network/uptime/processes)
  via `systeminformation`, refreshed every second over IPC.
- Full Prisma schema for ALL domains in place now; remaining pages routed with a
  consistent "next layer" state.

### Later Layers
Projects, Tasks (Kanban + DnD), CRM, Messages, Notifications, Calendar, Finance,
Reports (PDF/CSV/Excel), AI Center, Logs, File Manager, Settings — each built to
full functionality against the schema, one verified layer at a time.

## Architecture

Secure three-process Electron model:

```
electron/main      Node main process: windows, tray, IPC handlers, services, Prisma
electron/preload   contextBridge — typed, allow-listed `window.titan` API
src/               React renderer (Vite via electron-vite)
prisma/            schema.prisma, migrations, seed.ts
shared/types/      types shared across processes
```

### Security baseline (non-negotiable)
- `contextIsolation: true`, `nodeIntegration: false`, sandbox where possible.
- No remote module; strict CSP.
- All IPC through a single typed `invoke` bridge; **zod validation of every
  payload at the main-process boundary**.
- Prisma parameterized queries (SQL-injection safe). Renderer never touches Node
  or the DB directly.

### Data flow
Renderer → `window.titan.<domain>.<action>(payload)` → preload
`ipcRenderer.invoke('<domain>:<action>', payload)` → main zod-validates →
service → Prisma → SQLite → result back → Zustand store → React + Framer Motion.

## AI Center (pluggable providers)
Adapters for **Ollama** (local default, auto-detect `localhost:11434`, list
models), **Claude API**, **OpenAI/GPT API**. Provider + model selector in UI,
keys stored encrypted via electron-store, streaming responses, chat history and
prompt templates in SQLite. Adding a provider = one adapter file.

## Stack
Electron, React, TypeScript, Node, SQLite, Prisma, Zustand, React Router,
Framer Motion, Chart.js, electron-builder, electron-store, Tailwind CSS,
React Icons. Additions (best-practice, to satisfy stated requirements):
`electron-vite` (renderer build/HMR), `zod` (input validation),
`systeminformation` (cross-platform real metrics).

## Non-Goals (for now)
- Cloud sync / multi-machine.
- Real auto-update publish endpoint (framework only).
- Mobile/web targets.
```

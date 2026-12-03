# Agent notes — piles

## What this is

**Piles** — canvas email with sentiment signals. Interaction pattern, IR, UI library, and demos.

The **daily-driver mail client** (IMAP, SQLite, installable Avalonia/Electron) lives in
[`Desktop-Tooling/piles`](https://github.com/Desktop-Tooling/piles).

## Links

- Demo: https://hci-nerdz.github.io/piles/
- Docs: https://hci-nerdz.github.io/docs/hci-nerdz/piles.html
- Repo: https://github.com/HCI-Nerdz/piles
- App: https://github.com/Desktop-Tooling/piles

## Stack

Monorepo (pnpm workspaces):

- `packages/core` — `@hci-nerdz/piles-core` IR (no DOM)
- `packages/controller` — headless state machine
- `packages/sentiment` — heuristic + LLM adapter interface
- `packages/mail-sync` — IMAP *contract* + mock sync (real IMAP is Desktop-Tooling)
- `adapters/web-vanilla` — DOM renderers
- `adapters/web-solid`, `web-react`, `web-next` — thin framework bindings
- `adapters/demo-astro` — Astro 5 + Solid islands, GitHub Pages at `/piles/`
- `d/piles-core`, `d/piles-ui` — Avalonia *controls* consumed by Desktop-Tooling

Architecture follows HCI Nerdz prototype-strategy: core → controller → renderer → thin adapters.

## Web demo

```powershell
pnpm install
pnpm dev
```

Page chrome uses the HCI Nerdz demo theme. Canonical file: `HCI-Nerdz.github.io` `src/styles/demo-theme.css`. This repo vendors a copy at `adapters/demo-astro/src/styles/demo-theme.css`. Refresh that copy from the canonical file. Do not edit it in place. The canvas, Gmail chrome, and building blocks sit in the DEMO band. The mail window inside the band keeps the product palette. The hub has no band.

## Framework hosts

- SolidStart: reuse `@hci-nerdz/piles-web-solid` in root layout
- Next.js: see `adapters/web-next` (`PilesClient` + `@hci-nerdz/piles-web-react`)

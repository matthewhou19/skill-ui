# Skill UI

A local web app for managing [Claude Code](https://claude.ai/code) skills and commands — with AI-powered skill discovery.

![Docker](https://img.shields.io/badge/docker-ready-blue) ![Node](https://img.shields.io/badge/node-22-green)

## What it does

- **Browse & edit** your `~/.claude/skills/` and `~/.claude/commands/` files in a clean UI
- **Create & merge** skills with a markdown editor and three merge strategies
- **Discover** new skills from the web using Claude AI — ranked by your existing skill profile
- **Install** discovered skills directly into your local Claude setup

## One-click run with Docker Desktop

> Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/)

```bash
git clone https://github.com/matthewhou19/skill-ui.git
cd skill-ui
docker compose up -d
```

Open **http://localhost:3001**

Your `~/.claude/` directory is mounted into the container — all reads/writes go directly to your local files.

## Local development

```bash
npm install
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

## AI Discovery

The Discover feature uses the [Anthropic SDK](https://github.com/anthropic-ai/anthropic-node) to:

1. Analyze your installed skills to build a preference profile
2. Search the web for Claude Code skills (via `web_search` tool)
3. Rank and recommend skills based on your workflow

Authentication reads your Claude Code OAuth token from `~/.claude/.credentials.json` automatically (set up via `claude setup-token`). No separate API key needed.

## Project structure

```
packages/
  server/   Express + TypeScript API (port 3001)
  client/   React 19 + Vite + Tailwind CSS (port 5173)
```

## Tech stack

- **Backend** — Node.js, Express, TypeScript, gray-matter
- **Frontend** — React 19, Vite, Tailwind CSS 4, Lucide icons
- **AI** — @anthropic-ai/sdk, web_search tool
- **Deploy** — Docker (multi-stage build, single container)

## Related reading

[Your AI Agent Is Missing a Brain Layer](https://dev.to/matthewhou) — why multi-agent systems break at scale, and what the missing L1 memory layer means for how we build tools like this one.

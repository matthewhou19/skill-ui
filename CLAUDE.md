# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Skill UI is a local web app for managing Claude Code skills and commands. It reads/writes skill files directly from `~/.claude/skills/` and `~/.claude/commands/` on disk.

## Commands

```bash
npm run dev            # Start both server (:3001) and client (:5173) concurrently
npm run dev:server     # Server only (tsx watch, auto-reload)
npm run dev:client     # Client only (Vite dev server)
npm run build          # Build both packages (tsc + vite build)
```

Lint the client:
```bash
npm run lint -w packages/client
```

TypeScript check (no test framework configured yet):
```bash
npx tsc --noEmit -p packages/server
npx tsc --noEmit -p packages/client/tsconfig.app.json
```

## Architecture

Monorepo with npm workspaces:

- **`packages/server`** — Express + TypeScript backend on port 3001. Scans skill files from disk, parses YAML frontmatter with `gray-matter`, exposes REST API.
- **`packages/client`** — React 19 + Vite + Tailwind CSS frontend on port 5173. Proxies `/api` requests to the server via Vite config.

### Backend (`packages/server/src/`)

- `index.ts` — Express app entry, mounts `/api/skills` routes and `/api/health`
- `routes/skills.ts` — REST endpoints: GET list (with q/type/tags/sort filters), GET detail, POST create, PUT update, DELETE, POST merge
- `services/skill-scanner.ts` — Core filesystem logic. Discovers skills in `~/.claude/skills/` (directory-based with `SKILL.md`/`skill.md`) and commands in `~/.claude/commands/` (single `.md` files). ID format: `type:encodedName` (e.g., `skill:checkpoint`, `command:commit`)
- `services/frontmatter.ts` — Parses/serializes YAML frontmatter via `gray-matter`. Normalizes tags/triggers to arrays.
- `services/merge-service.ts` — Three merge strategies: `append` (concatenate with separator), `interleave` (group by `##` headings), `replace` (source body only, merge metadata)
- `types/skill.ts` — Shared TypeScript interfaces (`SkillFrontmatter`, `SkillListItem`, `SkillDetail`, `MergeRequest`, etc.)

### Frontend (`packages/client/src/`)

- `App.tsx` — State-based routing (dashboard/detail/create/edit/merge views), manages selectedSkill and search/filter state
- `lib/api.ts` — Fetch-based API client wrapping all `/api/skills` endpoints
- `hooks/useSkills.ts` — `useSkills(params)` for filtered list, `useSkillDetail(id)` for single skill
- `components/layout/Sidebar.tsx` — Left panel with search, type filter, skill list with selection
- `pages/SkillDetailPage.tsx` — Read-only view with markdown rendering, metadata cards, raw toggle
- `pages/SkillEditorPage.tsx` — Create/edit form: frontmatter fields + `@uiw/react-md-editor` for body
- `pages/MergePage.tsx` — Two-skill selector with strategy picker, preview, and execute

### Skill File Format

Skills are markdown files with YAML frontmatter between `---` delimiters. Key frontmatter fields: `name`, `description`, `version`, `trust`, `triggers` (regex array), `tags` (string array), `invocable` (boolean), `allowed-tools`, `model`. Types in `packages/server/src/types/skill.ts` mirror `packages/client/src/types/skill.ts` — keep these in sync when changing the data model.

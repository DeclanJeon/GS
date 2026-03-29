# GS

Global Search Platform monorepo.

This repository currently focuses on a `search launcher MVP` that translates a query for selected country-specific search engines and opens each local search site directly in a new browser tab.

## Version

Current version: `0.1.0`

This project follows Semantic Versioning.

- `MAJOR`: incompatible changes to API, data contracts, or launcher behavior
- `MINOR`: backward-compatible feature additions
- `PATCH`: backward-compatible fixes and documentation-only corrections

Detailed release history is tracked in [CHANGELOG.md](/C:/Users/Administrator/Desktop/GS/CHANGELOG.md).

## Features

- Multi-site search launcher for localized search engines
- Default target sites for Korea, Japan, China, Russia, and the United States
- Expandable site picker for adding or removing extra country sites
- Query translation routing by target language group
- OpenRouter-backed translation with fallback behavior when API keys are missing
- Monorepo structure for `web`, `api`, and shared site metadata

## Tech Stack

- Frontend: `Next.js 15`, `React 19`
- Backend: `NestJS 11`
- Launcher MVP: static HTML/CSS/JavaScript served by `launcher-server.js`
- Shared package: TypeScript workspace package for launcher site metadata
- Package management: `npm workspaces`
- Runtime: `Node.js`

## Repository Structure

```text
apps/
  api/        NestJS API application
  web/        Next.js web application
packages/
  shared/     Shared types and launcher site metadata
launcher-static/
  index.html  Launcher MVP markup
  app.js      Launcher MVP behavior
  styles.css  Launcher MVP styles
docs/
  Product, API, DB, and implementation documents
launcher-server.js
  Lightweight local server for the launcher MVP
```

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create a local environment file from the example:

```bash
cp .env.example .env.local
```

Required and optional variables:

- `OPENROUTER_API_KEY`: OpenRouter API key for query translation
- `OPENROUTER_MODEL`: primary translation model
- `OPENROUTER_FALLBACK_MODELS`: comma-separated fallback models

If `OPENROUTER_API_KEY` is not set, the launcher falls back to non-API behavior and translation quality is limited.

### 3. Start the launcher MVP

```bash
npm run dev
```

Then open the local URL served by `launcher-server.js`.

## Available Scripts

```bash
npm run dev          # Run launcher-server.js
npm run start        # Run launcher-server.js
npm run dev:web      # Start Next.js app
npm run dev:api      # Start NestJS API in watch mode
npm run build:web    # Build Next.js app
npm run build:api    # Build NestJS API
npm run lint:web     # Lint web app
npm run lint:api     # Lint API app
```

## Usage

### Launcher MVP

1. Enter a search query.
2. Review the selected target sites shown below the search input.
3. Open the `More sites` panel if you want to add or remove extra country sites.
4. Click `Search`.
5. The launcher translates the query per language group and opens each selected local site in a new tab.

### Default Site Selection

The launcher starts with these five sites selected by default:

- Korea
- Japan
- China
- Russia
- United States

All default selections can be removed by the user. Additional sites can be added from the collapsed picker.

## Environment and Security Notes

- Do not commit `.env`, `.env.local`, or any real credential files.
- Use [`.env.example`](/C:/Users/Administrator/Desktop/GS/.env.example) as the shared template.
- If a real API key was ever stored locally, rotate it before publishing the repository.

## Documentation

Project documents live in [docs](/C:/Users/Administrator/Desktop/GS/docs).

Key references:

- [Launcher MVP spec](/C:/Users/Administrator/Desktop/GS/docs/global-search-platform-launcher-mvp.md)
- [API spec](/C:/Users/Administrator/Desktop/GS/docs/global-search-platform-api-spec.md)
- [DB design](/C:/Users/Administrator/Desktop/GS/docs/global-search-platform-db-design.md)
- [UI design spec](/C:/Users/Administrator/Desktop/GS/docs/superpowers/specs/2026-03-28-global-search-ui-design.md)

## Roadmap

- Improve translation routing and site-specific query adaptation
- Evolve launcher MVP into integrated web and API flows
- Add result collection and research workspace features
- Strengthen release workflow and deployment documentation

## Contributing

Recommended workflow:

1. Create a branch from `main`
2. Make your changes
3. Update `CHANGELOG.md` when behavior changes
4. Run the relevant build or lint commands
5. Open a pull request with scope, impact, and verification notes

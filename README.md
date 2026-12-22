<div align="center">
    <a href="https://swashapp.io/" target="blank">
        <img src="https://swashapp.io/static/images/logo/swash/s-logo.svg" width="80" alt="Swash Logo" />
    </a>
</div>
<div align="center">
    <b>Swash, reimagining data ownership</b>
</div>

# Swash Extension

The Swash browser extension lets people earn from their browsing data instead of
giving it away. It collects data under user-controlled privacy rules, sends it
to Swash, and shows earnings, withdrawals, referrals, donations, and account
settings in its popup and dashboard.

Current work and durable project context live in the repository:

- [`docs/PLAN.md`](docs/PLAN.md) is the active cross-session handoff.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) describes the code-verified
  runtime contexts and boundaries.
- [`docs/adr/README.md`](docs/adr/README.md) indexes durable decisions.
- [`AGENTS.md`](AGENTS.md) is the canonical policy for AI agents.
- [`CONTRIBUTING.md`](CONTRIBUTING.md) defines the human contribution workflow.

## Repository layout

| Path                | Role                                                         |
| ------------------- | ------------------------------------------------------------ |
| `manifest/`         | Base manifest plus Chrome and Firefox additions              |
| `src/core/main.ts`  | Background entrypoint and message dispatcher                 |
| `src/core/managers` | Stored state: wallet, preferences, privacy, cache, and more  |
| `src/core/services` | User, payment, earn, ads, data, backup, and restore services |
| `src/core/handlers` | Browsing, content, AJAX, ads, and SDK collection handlers    |
| `src/core/scripts`  | Content scripts and the in-page SDK                          |
| `src/core/data`     | API definitions, collection modules, and initial state       |
| `src/ui`            | Popup, dashboard, and new-tab pages built with React         |
| `src/paths.ts`      | Service endpoints and every internal page address            |
| `public/`           | Images, icons, and other static files copied into the build  |
| `dev/release.js`    | Zips `dist/` into `releases/`                                |
| `dev/capture/`      | Mock-data dashboard screenshots into `captures/`             |
| `subgraph/`         | Separate The Graph project, not part of the extension build  |

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the authoritative
overview rather than inferring behavior from this abbreviated map.

## Requirements

- Node.js 22
- pnpm 12.30.1 through Corepack 0.37 or later. Run `corepack enable` once; if
  pnpm does not start, run `npm install --global corepack@0.37.0` first

Install dependencies:

```bash
pnpm install
```

The tracked `pnpm-lock.yaml` makes installs reproducible.
[`pnpm-workspace.yaml`](pnpm-workspace.yaml) holds the pnpm settings
([ADR 0053](docs/adr/0053-use-pnpm-through-corepack.md)).

## Build

| Command                   | Result                                                  |
| ------------------------- | ------------------------------------------------------- |
| `pnpm build:dev`          | Chrome development build in `dist/`, rebuilt on change  |
| `pnpm build:prod`         | Minified Chrome build in `dist/`                        |
| `pnpm build:firefox:dev`  | Firefox development build in `dist/`, rebuilt on change |
| `pnpm build:firefox:prod` | Minified Firefox build in `dist/`                       |

Both targets use manifest version 3. Every build deletes and rewrites `dist/`.

## Running and releasing

| Command                | Behavior                                             |
| ---------------------- | ---------------------------------------------------- |
| `pnpm run run`         | Opens Chromium with `dist/` loaded through `web-ext` |
| `pnpm run:firefox`     | Opens Firefox with `dist/` loaded through `web-ext`  |
| `pnpm release`         | Builds and zips both targets into `releases/`        |
| `pnpm release:chrome`  | Builds and zips the Chrome target                    |
| `pnpm release:firefox` | Builds and zips the Firefox target                   |

Build one of the targets before running it. A loaded extension, including a
development build, talks to the production Swash services in `src/paths.ts`
and collects real browsing data. Use a test account and a separate browser
profile.

## Safe verification

Run the safe baseline from the repository root:

```bash
pnpm build:prod
pnpm eslint "src/**/*.{ts,tsx}"
pnpm prettier --check <changed files>
```

`pnpm lint:code` is not a verification-only command: it runs ESLint with
`--fix`, and its unquoted glob skips nested files. `pnpm format` rewrites every
matching file. The repository has no automated tests.

A passing baseline confirms compilation, lint rules, and formatting. It does
not prove message-dispatch safety, content-script behavior on real sites,
manifest permission effects, storage migration, external-service behavior, or
store-release behavior. Verify those properties separately when a change can
affect them.

## Contributing

Read [`CONTRIBUTING.md`](CONTRIBUTING.md) before changing the repository. AI
agents must also follow [`AGENTS.md`](AGENTS.md) and must leave commits and
pushes to a human contributor.

## Contact

Email contact@swashapp.io or get in touch through social media.

© 2025 Swashapp

# GitHub Profile Doctor

Scan a public GitHub profile, see what's missing, and get a prioritized plan to strengthen it.

Enter a username or profile URL and get a health score out of 100, a profile README review, a repository audit table, and an interactive checklist. The score measures how a profile is presented. It says nothing about coding ability.

## Features

- Health score across five categories (profile, repository quality, documentation, project presentation, activity)
- Profile README analyzer with broken link and image checks
- Repository audit table, sortable by stars, last update, health or name
- Interactive improvement checklist, saved in `localStorage`
- Copy a summary, export JSON, or download a Markdown report

## Screenshots

_Add screenshots here after your first run._

## Tech stack

Next.js (App Router, Cache Components), TypeScript, Tailwind CSS v4, Radix Slot + class-variance-authority (shadcn/ui-style primitives), Lucide, `@octokit/rest`, Zod, Recharts, Vitest.

## Getting started

```bash
npm install
cp .env.example .env.local   # optional, see below
npm run dev
```

Open http://localhost:3000.

### Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `GITHUB_TOKEN` | No | Raises the GitHub API limit from 60 to 5,000 requests/hour. Read on the server only. |
| `NEXT_PUBLIC_REPO_URL` | No | Shows your repository link in the header and footer. |

Without a token, a scan uses roughly 30 requests, so about two scans an hour fit in the unauthenticated limit. Set a token for anything beyond local use.

## Scripts

`npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm test`.

## How scoring works

Checks are defined in `src/lib/scoring/score.ts`. Each check has a weight and a ratio from 0 to 1. A check that can't be read (for example, a README that failed to load) is excluded and the category is rescaled, so unreadable data never lowers a score. Forks are not scored. READMEs are read for up to 24 recently pushed repositories per scan, and up to 300 repositories are listed.

Known limits: pinned repositories aren't available from the REST API, and push dates can't tell a meaningful update from a small edit.

## Privacy

Only public GitHub data is read. Nothing is stored on a server. Checklist progress lives in your browser's `localStorage`. The app fetches up to 10 links and 10 images found in a profile README to check for broken ones, and refuses private, local and non-standard-port addresses.

## Roadmap

GitHub OAuth, scan history and score trends, README live preview and AI suggestions, profile comparison, a GitHub Action, public shareable reports (needs storage), repository health monitoring.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

MIT. See [LICENSE](LICENSE).

# Contributing to rewire.

Thanks for helping. Start with [Download and run](README.md#download-and-run), then look at the [system diagrams](README.md#system-diagrams) to see how the parts fit together.

## Make a change

1. Update `main` and create a branch:

   ```bash
   git switch main && git pull
   git switch -c fix/short-description
   ```

2. Keep the change small and focused on one thing.
3. Run the [tests](README.md#tests).
4. Try it in the app. For screen changes, check a small phone, a large phone and a tablet.
5. Commit, push and open a pull request into `main`.

Start branch names and commit messages with the type of change: `feat`, `fix`, `perf`, `docs` or `chore`. For example: `fix(mobile): keep the result when saving fails`.

## Pull requests

Include:

- what changed and why
- how you tested it
- screenshots for anything people can see
- any new setting or database migration

## Where things go

| Change | Place |
|---|---|
| A screen | `apps/mobile/app` |
| A game | `apps/mobile/src/games`, plus a server check in `apps/api/app/services` |
| Skill weights | `apps/api/app/services/cognitive_catalog.py`, and the table in the README |
| An API route | `apps/api/app/routers` and `schemas` |
| A database table | `apps/api/app/models/tables.py`, plus a new Alembic migration |
| A feature plan | `docs/implementation-plans` |

## Design

Keep the current look and feel. Use the colours, spacing and type in `apps/mobile/src/theme`, and read the [design system](docs/BRAND_DESIGN_SYSTEM.md) before changing a screen.

## Keep it safe

- This repository is public. Never commit `.env` files, passwords, API keys or personal data.
- If a secret is ever pushed, replace it straight away. Deleting the commit is not enough.
- Develop against the local Docker database, never the live one.
- Use only Stripe test keys.
- Report a security problem privately to the repository owner, not in a public issue.

Using an AI coding tool? Have it read [AGENTS.md](AGENTS.md) first. You are responsible for reviewing what it writes.

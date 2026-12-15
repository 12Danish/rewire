# Instructions for AI coding agents

rewire. is a mobile app of thinking games: an Expo app in `apps/mobile` and a FastAPI backend in `apps/api`. Read [README.md](README.md) for setup and structure, and [COLLABORATOR.md](COLLABORATOR.md) for the workflow.

## Safety

- **Check the database first.** `apps/api/.env` may point to the live database. Set `DATABASE_URL` to a local one before running the API or Alembic.
- Never print, commit or copy values from `.env` files. The repository is public.
- Do not deploy, migrate a hosted database, build an APK or push to `main` unless the user asks.
- Never put secrets in `EXPO_PUBLIC_*` settings; they ship inside the app.

## Commands

Run these from the repository root, with the API virtual environment active:

```bash
docker compose up -d postgres
export DATABASE_URL=postgresql+asyncpg://rewire:rewire_dev_password@localhost:5433/rewire
(cd apps/api && alembic upgrade head)
(cd apps/api && python -m unittest discover -s tests -t .)
(cd apps/mobile && npm run typecheck)
```

Run the API tests after backend changes and the type check after mobile changes. Report failures honestly.

## Rules that must stay true

- **The server decides scores.** The app sends moves; `circuit_validator.py` and `echo_validator.py` check them. Never trust a score, star count or Pro status from the app.
- **Game rules exist twice**, in `apps/mobile/src/games` and `apps/api/app/services`. Change both together.
- **A result counts once.** Keep the same `idempotency_key` when retrying a stage.
- **Offline saving must survive.** `progressStore.ts` stores passed stages before sending them and removes them only after the server answers.
- **Pro is unlocked only by Stripe**, through the signed webhook or a confirmed session.
- **Return addresses are restricted.** Keep the checks in `safe_return_url`.
- **Sign-in codes** stay hashed, short-lived and rate limited, and are never shown on screen or logged.
- **Changing scoring** means updating its version number, the tests and the README formula.

## Style

- Preserve the existing look, wording and behaviour unless asked to change them.
- Use `@/theme` values and the shared components in `@/components`.
- Show a loading state for anything that waits on the server, and a way to retry when it fails.
- Follow nearby code. Avoid new dependencies and unrelated refactors.
- Schema changes need a new Alembic migration. Never edit one that has already been applied.

## Docs

Put plans in `docs/implementation-plans`. If you change the user journey, architecture, tables or offline saving, update the matching file in `docs/system-diagrams`. Plans and audits are historical; trust the code when they disagree.

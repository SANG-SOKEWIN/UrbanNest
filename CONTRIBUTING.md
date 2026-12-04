# Development workflow

## Branches

- `main` always passes every check.
- Major features are developed on a branch: `feat/<name>` or `feature/<name>`, `fix/<name>`, `docs/<name>` or `chore/<name>`.
- Merge into `main` only after the checks pass and the change has been reviewed.

## Commits

- [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): summary`, for example `feat(search): filter by floor area`.
- Small, logical commits, each made after the change is working and tested.
- Never rewrite published history, backdate commits or manufacture history.

## Before committing

```bash
npm run db:start   # export the local URL and keys first if .env.local points at a hosted project
npm run check   # lint, type check, unit, database and browser tests (includes a build)
```

Update `README.md` and `PROJECT_PLAN.md` when behaviour, structure or plans change.

## Secrets

Never commit credentials, tokens or personal data. Keep local values in `.env.local` (ignored) and
list variable names, without values, in `.env.example`.

## AI assistance

This project is built with an AI coding assistant. Commits that include AI-written changes carry a
`Co-Authored-By` trailer.

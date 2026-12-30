# Agent rules

This repository follows the RiceCall Blueprint (`RiceCallBlueprint/`, next to this repository).

## Before you start

1. Read `RiceCallBlueprint/README.md` and the documents in its reading order; it starts with `RiceCallBlueprint/AGENTS.md`.
2. Read `RiceCallBlueprint/docs/services/static-json.md`: what this repository owns and the contracts it keeps with other repositories.
3. Of the rules in `RiceCallBlueprint/docs/`, only `product-docs.md`, `git.md` and the Prettier version in `delivery.md` apply here.

## Before you finish

1. Go through every item of the checklist in `RiceCallBlueprint/AGENTS.md`.
2. Run `yarn verify` here and `node scripts/check-adoption.mjs` in `RiceCallBlueprint/`. Report failures as they are; do not claim the work is done.
3. If the change alters what this repository owns or a contract with another repository, update `RiceCallBlueprint/docs/services/static-json.md` in the same round.

Before a change that departs from the Blueprint or changes one of its rules, stop and ask the user, as rule 10 of `RiceCallBlueprint/AGENTS.md` describes.

## Notes for this repository

- `scripts/build.cjs` copies every `.json` file under `docs/` to `dist/`, which Cloudflare Pages publishes: `main` to `https://docs.ricecall.com`, `dev` to `https://docs-dev.ricecall.com`. Put nothing there that must not be public.
- Before adding, renaming or deleting a key, read 「修改 key」 in `RiceCallBlueprint/docs/services/static-json.md`.

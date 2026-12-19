# Agent rules

This repository follows the RiceCall Blueprint (`RiceCallBlueprint/`, next to this repository).

## Before you start

1. Read `RiceCallBlueprint/README.md` and the documents in its reading order; it starts with `RiceCallBlueprint/AGENTS.md`.
2. Read `RiceCallBlueprint/docs/services/static-json.md`: what this repository owns and the contracts it keeps with other repositories.
3. Rules this repository deliberately does not follow are the rows for it in the `### 例外` tables of `RiceCallBlueprint/docs/`; every other rule applies here.

## Before you finish

1. Go through every item of the checklist in `RiceCallBlueprint/AGENTS.md`.
2. Run `yarn verify` here and `node scripts/check-adoption.mjs` in `RiceCallBlueprint/`. Report failures as they are; do not claim the work is done.
3. If the change alters what this repository owns or a contract with another repository, update `RiceCallBlueprint/docs/services/static-json.md` in the same round.

Before a change that departs from the Blueprint or changes one of its rules, stop and ask the user, as rule 10 of `RiceCallBlueprint/AGENTS.md` describes.

## Notes for this repository

- Everything under `docs/` is published to `https://docs.ricecall.com`; `scripts/build.cjs` copies it to `dist/`. Put nothing there that must not be public.
- The key contract (when a key may be added, renamed or deleted, and the source locale) is in `RiceCallBlueprint/docs/services/static-json.md` § 契約.

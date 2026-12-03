# Agent rules

This repository follows the RiceCall Blueprint (`RiceCallBlueprint/`, next to this repository).

## Before you start

1. Read `RiceCallBlueprint/AGENTS.md` and the documents in its reading order.
2. Read `RiceCallBlueprint/docs/services/static-json.md`: what this repository owns and the contracts it keeps with other repositories.

## Before you finish

1. Go through every item of the checklist in `RiceCallBlueprint/AGENTS.md`.
2. Run `yarn verify` here and `node scripts/check-adoption.mjs` in `RiceCallBlueprint/`. Report failures as they are; do not claim the work is done.
3. If the change alters what this repository owns or a contract with another repository, update `RiceCallBlueprint/docs/services/static-json.md` in the same round.

Before a change that departs from the Blueprint or changes one of its rules, stop and ask the user, as rule 10 of `RiceCallBlueprint/AGENTS.md` describes.

## Notes for this repository

- Everything under `docs/` is published to `https://docs.ricecall.com`; `scripts/build.cjs` copies it to `dist/`. Put nothing there that must not be public.
- `main` is the live content: merging into it changes what the released App, Website and Show read within minutes. Never delete or rename a key that a released version still reads; add the new key first.
- `docs/locales/zh-TW/` is the source locale. A new key goes into every locale folder, with the `zh-TW` or `en-US` text until it is translated.
- Do not run `yarn format` or `yarn sort-json` as part of an unrelated change; both rewrite every source file.

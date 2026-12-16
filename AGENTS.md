# Working on timecheck

This repository is led by an [Alleyoop](https://github.com/DylanDelliColli/alleyoop)
chief: workers build, and a fresh reviewer merges each pull request into the target branch.

## Watchmaking study

The operator approved the [watchmaking PRD](docs/PRD.md) at `72e5661` on
2026-12-16 in `timecheck-lx8`. Track the one-screw study in `timecheck-hw4`.
Target `release/watchmaking` for this work.

## Database v1

The [archived database PRD](docs/releases/v1-PRD.md) and
[v1 brief](docs/releases/v1.md) were approved on 2026-10-08
(`timecheck-wfn`, comments 4 and 5). The brief uses the PRD's original path.
Changes to interfaces in the [v1 design record](docs/releases/v1-design.md)
go through the chief. Database evaluation remains separate on `release/v1`.

The database is an openly licensed, provenance-first graph of wristwatch references and calibers,
delivered as data files in git compiled into SQLite with canonical views and a CLI.
There is no frontend in v1. Every relationship is a claim with evidence (pinned
archived snapshot, hash, exact quote). **No agent writes a catalogue fact from
memory; a claim you cannot cite is not entered.** Licence: `data/` under ODbL 1.0 +
DbCL, code under MIT, DCO sign-off on every commit (`git commit -s`).

## Tracker

This project uses **br** (Beads Rust) with the `timecheck` prefix: a SQLite + JSONL
store in `.beads/`, shared by every worktree of this repository. Never run `br init`
here: the store is populated and its issues are not in git.

## Branches, worktrees and merging

- `main` is the base branch. It is frozen during the release except through the
  brief's interrupt policy. Merging into `main` belongs to the operator.
- Watchmaking branch: `release/watchmaking`, cut from `main` at
  `d45a8c93c4b6caf98c2198e603a59b81d450ee34`.
- Database v1 branch: `release/v1`, cut from `main` at `a0953309e527ebac912b0f2e36336f0672320280`.
- Remote: `origin` = `git@github.com:DylanDelliColli/timecheck.git`.
- Worker worktrees: `/home/ddc/dev-env/timecheck-wk-<bead>`, on a branch of the same
  name cut from the target branch. For the watchmaking study, branch from
  `release/watchmaking` and use `gh pr create --base release/watchmaking`.

## Stack and required checks

- Python 3.13. Each worktree has its own virtual environment:
  `python3.13 -m venv .venv && .venv/bin/pip install -e '.[dev]'` (dependencies are
  pinned in `pyproject.toml`; add a dependency only with a pinned version and a
  reason in the pull request).
- Package `timecheck` (src layout) with the console script `timecheck`
  (subcommands as the design record defines).
- SQLite via the standard library; no ORM; schemas are JSON Schema files under
  `schemas/`.
- Required check, run from the worktree root before every pull request:
  `scripts/check.sh` = `.venv/bin/python -m pytest -q`, then
  `.venv/bin/timecheck build --strict --data-dir tests/fixtures/data --snapshot-dir tests/snapshots`
  (synthetic fixtures, evidence verified), then
  `.venv/bin/timecheck build --strict --no-evidence --data-dir data`
  (real seed, schema and integrity only). All three must pass with no network; real
  snapshot bytes are never committed.
- Hosted checks run on pushes to `main`, on tags, nightly and by hand, not per pull
  request. A pull request that changes `data/` also runs
  `.venv/bin/python scripts/verify_evidence.py --base BASE --head HEAD --cache-dir .cache/snapshots`
  (it needs the network), by its author and again by its reviewer.

## Engineering

- Integration tests run the real build on fixture data and query the real SQLite
  file; no mocks of the build, the matcher or the database.
- Evidence tests use `tests/snapshots/<sha256>.bin` fixtures through
  `--snapshot-dir`, never live archives.

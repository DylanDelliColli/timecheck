# Working on timecheck

This repository is led by an [Alleyoop](https://github.com/DylanDelliColli/alleyoop)
chief: workers build, and a fresh reviewer merges each pull request into `release/v1`.

## Product sources

- PRD: `docs/PRD.md`
- Current release brief: `docs/releases/v1.md`
- Design record for v1: `docs/releases/v1-design.md` (interfaces every bead codes
  against; a change to one goes through the chief)
- Release bead: `timecheck-wfn`

Both product documents were approved on 2026-10-08 (release bead, comments 4 and 5).

## What v1 is

An openly licensed, provenance-first graph of wristwatch references and calibers,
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
- Release branch: `release/v1`, cut from `main` at `a0953309e527ebac912b0f2e36336f0672320280`.
- Remote: `origin` = `git@github.com:DylanDelliColli/timecheck.git`.
- Worker worktrees: `/home/ddc/dev-env/timecheck-wk-<bead>`, on a branch of the same
  name cut from `release/v1`. Pull requests go into `release/v1`
  (`gh pr create --base release/v1`).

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

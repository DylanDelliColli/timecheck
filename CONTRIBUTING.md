# Contributing

Code is MIT; `data/` is ODbL 1.0 with DbCL for contents. Every commit needs a
Developer Certificate of Origin sign-off (`git commit -s`). Submit changes by pull request.
For the [watchmaking study](docs/PRD.md) (`timecheck-hw4`), branch from
`release/watchmaking` and target it with `gh pr create --base release/watchmaking`.

## Database contributions

See the [archived database PRD](docs/releases/v1-PRD.md) for v1 scope.
Never enter a catalogue fact from memory.

Each entity lives in its type directory with its slug as filename. Files have
`schema_version: 1`; relationships and attributes are claims, not entity fields.
Use `timecheck id new claim` and `timecheck id new evidence` for opaque identifiers.
Keep old slugs in `aliases` when renaming. Relations use the canonical directions
in `schemas/vocabularies.json`; inverse queries come from SQLite views.

Every claim needs a source, a pinned Wayback `id_` archive URL, the SHA-256 of its
raw bytes, an exact short quote and locator. Quotes need at least 20 normalized
characters. Use `timecheck snapshot hash FILE`; hash compressed archive bytes
before extraction. Do not commit full real source pages or scans. Test snapshots
are project-authored synthetic content. Wikipedia sources need a permanent revision
URL, licence `CC BY-SA 4.0`, and quotes at most 200 normalized characters.
Third-party excerpts keep their attribution and rights; they are verification
excerpts, not relicensed contents. The excerpt position needs operator confirmation
before public release, as recorded in the design record.

Primary sources are manufacturer materials, official specifications, brand archives,
and dated catalogues/advertisements. Other references are secondary. Reuse class is
separate: open sources may be extracted, copyrighted sources are cite-only, and
non-commercial sources are banned. Do not systematically extract cite-only sources.
Once the graph has 50 evidence items, each cite-only registrable domain may supply
at most 20% of all evidence. Registrable domains use the offline Public Suffix List
bundled with pinned `publicsuffix2==2.20191221`; update its rules by reviewed dependency
change when new suffixes matter.

Start claims as `proposed`. Verification needs `review.by` and `review.at` and a
faithful transcription of the evidence. Scans use `manual` and are skipped by
exact matching. Scan-only claims remain proposed until a human attests them;
corroborating verified exact HTML/text allows claim promotion without attesting
the scan. An agent must never attest a scan as a human. Known worker/agent reviewer
identities are rejected for verified manual claims without exact HTML/text support;
the validator cannot authenticate arbitrary reviewer identities.
Digital PDFs use `pdf_text` with exact matching or PDF-only fuzzy matching
(ratio >= 0.90, numeric tokens and years exact).
PDF matches are advisory: PDF/manual-only claims need human attestation in v1.
A verified exact HTML/text item permits promotion; advisory items neither count nor block.
There is no OCR; image-only PDFs need manual evidence. See `docs/review-tooling.md` for extraction and review commands. A false boolean
needs an explicit absence quote; silence means unknown. Quote matching confirms
presence, not the truth of an interpretation: reviewers must assess the claim.
Unknown year bounds and their evidence IDs are null. Known inclusive bounds (including
`present`) name evidence within that claim. Keep competing claims; disputes are
computed, never stored in JSON. A second verified predecessor is reported as a
branch and excluded from lineage diffs.

## Local checks

Use Python 3.13 and a worktree-local virtual environment:

```sh
python3.13 -m venv .venv
.venv/bin/pip install -e '.[dev]'
scripts/check.sh
```

Tests run a real build, open real SQLite and invoke the CLI, using synthetic fixtures
without external network. The required check verifies fixture evidence, then builds
real `data/` with `--no-evidence` for schema, integrity and compilation, marking all
evidence unchecked. Write failing behavioral tests before changes. Hosted checks
do not run per pull request ([AGENTS.md](AGENTS.md#stack-and-required-checks) says
when they run), so if your pull request changes `data/`, check its changed evidence
against live archives yourself with
`.venv/bin/python scripts/verify_evidence.py --base BASE --head HEAD --cache-dir .cache/snapshots`
(it needs the network). Use the merge base with the target branch as BASE, for
example `$(git merge-base origin/release/v1 HEAD)` for database v1 work targeting
`release/v1`. Your reviewer runs the same
check. Changing a source rechecks its consumers.
Nightly scheduled checks (04:17 UTC) and manual dispatch perform a full live build
from `release/v1`. GitHub schedules only
activate once this workflow exists on the default branch. Keep all build and cache
outputs local; never point tests at another worker's runtime files.

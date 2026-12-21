# Shared production and agent schemas (US-03 / PR-3)

These JSON Schema (draft 2020-12) files are validated by
`../production-schemas.js`. All of them describe run-time or replay artifacts
or one canonical decision record; none of them is a network client or writes
repository state.

## `production-run.json`

`production-run.schema.json` is the unified per-lane/per-run report shape:
counts, explicit truncation, pending counts/details, agent stage calls,
duration, timeouts, usage/cost, gates, lock before/after, delivery (branch,
PR, draft/rollback state) and the replay command/artifact reference. It is a
short-term artifact.

## D3: long-term decisions vs short-term artifacts

- **Long-term repository `decisions.store`** —
  `agent-decision-store.schema.json` defines one append-only JSONL line of the
  final decision result: `id`, `lane`, `scope`, `stage`, `proposalId`,
  `candidateId`, `inputHash` (SHA-256 hex), `actor` (`human` / `agent` /
  `policy` / `system`), `outcome` (`accepted` / `rejected` / `deferred` /
  `needs_human` / `applied`), `reason`, `decidedAt` and optional `appliedAt` /
  `evidence` / normalized `details` (applier kind and domain subject). Raw
  model output, transcripts, call events, proposals and translations are
  rejected by the closed schema. Lane-specific stores and legacy migrations
  are implemented by `../decision-store.js` (US-06).
- **Short-term run/replay artifacts** — `production-run.json`,
  `agent-candidates.json`, `agent-report.json`, `agent-decisions.jsonl` and
  `*.proposals.json` live in the run artifact. `agent-decision-artifact.schema.json`
  is the per-line replay contract (`id` plus the adapter's closed decision
  vocabulary); `--agent-decisions` replay reads this artifact offline, never
  calls a client and never overwrites the input file. These artifacts are not
  state sources for later runs.
- **`translation-pending.json`** — `translation-pending.schema.json` is the
  exact cloud-only lane zh-CN pending-key report. `report` mode may emit it;
  `stage`/`apply`/`publish` remain fail-closed while `complete` is `false`.
  Legacy seeds / unreviewed pending entries never count as accepted
  (`reviewed` / `translated`).

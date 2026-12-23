# Sync locale-policy lockstep design (2026-12-23)

## Intent and why

The 2026-12-22 master→dev sync failure (#2620 followed by #2625) exposed that the
coupling between "which locales a lane's publication actually regenerates" and
"which candidate-derived paths the sync contract demands" was hand-maintained per
lane. PR-11 declared two terraform ja paths unconditionally while the lane's ja
publication stayed dormant; the sync candidate regenerated no ja outputs and
`validate-reference` failed on missing inputs. #2625 fixed terraform mechanically
(`assertPhasesMatchContract` gate-aware), but the same drift class remains open
for every other lane flip (notably cloud-sdk ja) and the semantic split between
"translation stage locales" and "sync publication locales" is undeclared.

Goal state (user-confirmed): **all four cloud-only lanes publish zh-CN + ja-JP**.
The policy layer makes each lane's current state explicit, enforces declaration ↔
reality mechanically in both directions, and turns every locale flip into a
single reviewed PR that `check:sync-policy` validates on master before merge.

Shared-docs six groups (node/cpp/python/java/go/rust) are **already at the goal
state**: on the authoritative branch (dev) every group has zero zh/ja page gaps
(verified 2026-12-23 via `git ls-tree origin/dev`). They ride the whole-manual
Fetch → translation-dispatcher pipeline and are out of scope here.

## Goals

- One declared knob per lane for the sync dimension: `translation.publication_locales` in each lane's `lane.yaml` (schema-required).
- Phase path lists in `regenerate-sync-candidate.js` grouped by locale; effective phases derived from the declared publication locales (zero-dependency reader — the rehearsal job runs without workspace deps, so no ajv/js-yaml imports).
- `SUPPORTED_CANDIDATE_DERIVED_PATHS` derived from the same groups (kills the three-place hand-copy drift: phases / supported / contract).
- Generic `assertPhasesMatchContract`: contract == active phases ⊆ full universe, error messages naming lane + locale + gate state.
- New master-side guard `check:sync-policy` (`--check` style, zero-dep): live lane configs vs live contract; wired into the site-validation tooling-only job and the `test:for-change` matrix, so a half-applied flip fails the PR, not the sync.
- Runbook: one generic "locale activation lockstep" checklist; the terraform/cloud-sdk ja checklists reference it; an explicit warning that content/zh/ja state inspection must run against dev (or a sync candidate), never master.

## Non-goals

- No adapter-surface unification (x-i18n vs overlay stays per content model).
- No change to the H.11 reviewed-English source rule (cloud-sdk keeps it).
- No behavior change while dormant: every effective target set stays byte-identical (existing tests pin this).
- No cloud-sdk ja path groups pre-declared in this PR: its en-site ja generation is not wired into the sync publication commands yet; the cloud-sdk ja wiring PR adds its ja group together with that work.
- No shared-docs work (already at goal state on dev).

## Anti-goals (would make this a failure even if it works)

- A guard that can be silenced by editing prose/comments instead of declarations.
- Any new third-party dependency in `regenerate-sync-candidate.js` (rehearsal constraint).
- Gates read from anything other than committed declarations (no env/var escapes for the policy layer).

## Constraints

- `regenerate-sync-candidate.js` must stay dependency-free (node builtins + local modules only).
- `deploy/contracts/master-tooling-sync.json` remains the machine contract; the guard may only read it plus the four committed lane.yaml files.
- lane.schema.json is strict (unknown fields rejected): adding `publication_locales` is a schema change validated via the existing ajv loader; the sync-side zero-dep reader does targeted parsing, and `lane.schema.json` remains the shape authority.
- Dev-owned state never edited on master; content trees untouched.

## Approaches

- **A (chosen): declared publication locales + locale-grouped path map + derived universe + `check:sync-policy`.** One new lane.yaml field; JS owns the path facts (unit-testable); the guard enforces lockstep bidirectionally. Rejected alternatives below.
- **B: declare per-locale path lists in lane.yaml too.** Rejected: long path lists in YAML that a zero-dep parser must consume; paths are code-structured facts better unit-tested in JS; larger schema churn for no extra safety.
- **C: keep per-lane hand-rolled gates (terraform-style) and only add the PR-side guard.** Rejected: leaves the cloud-sdk `translation.locales` over-declaration (zh+ja while publication generates en+zh) as a standing drift source; generic mechanism is barely more work.

## Decided

- Field name and location: `translation.publication_locales` (schema-required, no fallback to `translation.locales` — the two dimensions are deliberately distinct).
- Values: rest `[zh-CN, ja-JP]`, cli `[zh-CN, ja-JP]` (current reality), terraform `[zh-CN]` (ja flip adds ja), cloud-sdk `[zh-CN]` (ja wiring PR adds ja).
- The zero-dep reader generalizes #2625's targeted scan: `lanePublicationLocales(laneId)` reading the committed lane.yaml.
- `check:sync-policy` reports drift directionally: "paths declared while locale inactive" vs "locale active without declarations".
- Flip procedure (generic checklist): edit `translation.publication_locales` + add the locale's contract entries in one PR; `check:sync-policy` green means the lockstep holds; supported derives automatically.
- Roadmap notes (separate authorizations, not in this PR): terraform ja activation needs the paid ja translation run; cloud-sdk ja needs English curation scale-up + P3b + publication wiring before its flip.

## Left to the builder

- Exact error wording (must name lane, locale, and gate state).
- Group-map shape in JS (per-lane object keyed by locale; reconcile paths stay locale-independent).
- Which existing suites to extend vs which new focused suite carries the guard tests.
- Matrix reason strings and runbook phrasing.

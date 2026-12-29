# Translation operations

Translation-side operator procedures: quality assets, the scheduled dispatcher,
manifest migration, prechecks, and the reconciliation callback consumer. The
runbook and section index live in [README.md](../README.md).

## Japanese translation quality assets

Japanese translation carries two quality assets maintained on `master`. The authoritative Japanese and Simplified Chinese house styles live in [`.github/prompts/codex-style-guide.ja-JP.md`](../.github/prompts/codex-style-guide.ja-JP.md) and [`.github/prompts/codex-style-guide.zh-CN-reference.md`](../.github/prompts/codex-style-guide.zh-CN-reference.md); each is registered as the target's `style` prompt and injected into every translation stage between the locale contract and the stage prompt, and each participates in the recovery prompt-contract hash (`promptContractSha256`), so editing one changes that target's recovery compatibility exactly like any other prompt change. A read-only translation-memory helper backs style and terminology retrieval: `node scripts/translation/tm-retrieve.js --repository <abs> --checkpoint <sha> --page <content/en/...>` returns published EN/JA neighbor pairs with anchor-aligned excerpts, and `--render-fewshot` renders them as a prompt block; it is offline tooling and no workflow invokes it yet. An experimental whole-file agentic provider is also wired behind a repository variable: setting `TRANSLATION_PROVIDER=agentic` (with `DEEPSEEK_API_KEY`/`DEEPSEEK_BASE_URL`, optionally `AGENTIC_TRANSLATION_MODEL`, default `deepseek-flash`; and `AGENTIC_REASONING_EFFORT`, one of `none|minimal|low|medium|high|xhigh|ultra|max`, default `medium`) makes the Translation producer run `scripts/translation/agenticProvider.js` — file-level agent sessions with bounded deterministic repair — instead of the unit pipeline; remove the variable to return to the default. The provider always pins the codex reasoning wire shape to `reasoning: {effort: <value>}` with summaries disabled: Responses gateways built on litellm up to v1.100 forward the whole reasoning object as `reasoning_effort` whenever it carries a `summary` key, which the DeepSeek API rejects with 422 before any paid turn. Its surgical incremental lane (`scripts/translation/surgicalUpdate.js`) updates changed files in place against the source delta — unchanged bytes pass through untouched — behind the same provider; lane selection is a deterministic section-hash classifier and a protected-token guard proves link/anchor/code updates landed. See [the design spec](../.claude/specs/2026-09-11-translation-quality-assets-design.md) for the asset roadmap.

## Scheduled translation dispatcher

An hourly [`translation-dispatcher.yml`](../.github/workflows/translation-dispatcher.yml) keeps the Japanese and Chinese reference translations aligned with published English sources. Each cycle it counts pending files per translation unit through the producer's own manifest selection, merges the result into a persisted task-list artifact (`translation-dispatch-plan-<run>`; completed items are checked off by git state, not bookkeeping), and — when no producer or publisher run is active — dispatches one `translate-codex` producer run in `mode=auto` with `publish=true` for the budgeted set of backlogged groups (default 300 pending files, largest group first; a single group larger than the budget still dispatches alone so rotation never stalls). Guides carries an additional per-run pending-file cap (`guides_max_files`, dispatcher default 150, 0 disables) that binds only in incremental mode — a capped run resumes its remainder on the next cycle. The dispatcher never owns the production queue, and it stops without dispatching whenever producer activity cannot be determined; a counting failure fails the cycle closed. Arming: set the repository variable `TRANSLATION_DISPATCHER_DISPATCH=true` to let scheduled cycles dispatch (the default is dry-run decision logs only); a manual dispatch with the `dispatch` input forces one armed cycle regardless of the variable. Disable by deleting the variable or disabling the workflow.

Armed cycles carry three guards. A **source build gate** builds the current `dev` tree (`build:en`) before dispatching and attributes failures to the dispatch set: broken English source blocks its whole group (both locale tracks ride together), while broken translated files never block — translated output is pipeline-owned, so dispatching is its only repair path. The build verdict is cached per dev HEAD; a red build whose failures cannot be attributed fails the cycle closed. Route failures are matched back to files by their slug segment, so two pending files sharing a basename across groups leave that route unattributed and the cycle skips closed (surfaced as a `build-red` alert) until dev moves or one group clears. A **dispatch backoff** blocks a unit after two failed producer conclusions on the same source checkpoint (a newer checkpoint reopens it automatically); a failed run's completed batches are usually salvageable through [`recover-translation.yml`](../.github/workflows/recover-translation.yml) with `previous_translation_run_id=<run>` and `publish=false` rather than a fresh paid dispatch. **Guard alerts** (source-gate blocks, backoff engagements, unattributable red builds, broken translated files or translated pages with no scheduled repair) land as one Feishu card per cycle, deduplicated by identity; they are governed by their own mute variable `TRANSLATION_DISPATCHER_ALERTS_DISABLED` — unset sends, `true`/`1` mutes without consuming the events (unmuting replays whatever fired while muted) — independent of the repository-wide Feishu notification kill switch.

## Shared-docs post-merge translation handoff

The [shared-docs handoff](../.github/workflows/shared-docs-translation-handoff.yml) runs on master pushes that touch `shared-docs/**`. It checks all affected groups and stops on unknown directories. `GUIDES_PUBLISH_MODE` determines which groups need Fetch.

- In `git` mode the Git publisher writes Guides to `dev`. A Guides-only push records `translation-handoff: skipped` and starts no child workflow. The hourly dispatcher checks for translations after publication. A mixed push sends only the affected Reference groups to Fetch.
- In `fetch` (default) and `shadow` modes the handoff includes Guides alongside any affected Reference groups.

For groups that need Fetch, the handoff runs `fetch-docs.yml` with `publish=true` and `target_branch=dev` in the `docs-production-dev` queue. After Fetch succeeds it starts `translation-dispatcher.yml` without a `dispatch` override. The dispatcher's existing selection, budget, single-flight checks and `TRANSLATION_DISPATCHER_DISPATCH` setting control paid translation. If the Fetch watch times out the handoff stays pending and the hourly schedule checks again.

Inspect `plan.json` in the `shared-docs-translation-handoff` artifact for the Fetch groups and any `skippedGroups`. A completed dispatch also records the run links in `report.json`.

### Target-movement rebaseline in `translate-codex`

A dispatched `translate-codex.yml` run pins `dev` at the handoff's `targetBaselineSha`; when the branch moved before `prepare`, `scripts/docs-workflow/translation-handoff-revalidate.js` diffs the movement against every unit's target subtree (zh/ja publication roots only — the English source was already fetched by SHA, so its changes are irrelevant). Movement that misses those subtrees (tooling, other groups) rebaselines the handoff to the moved head (`REBASELINED target baseline -> <sha>` in the log) and the run proceeds; movement inside a subtree fails closed with per-unit drift lines and the next hourly dispatcher re-plans. Recovery runs never rebaseline — they stay on the authenticated baseline. Note also that when `prepare` fails (genuine drift, a recovery guard, or any prepare error), the `monitor_translation_progress` job fails fast on the missing `handoff_json` output instead of monitoring against the raw workflow input — a deliberate red-here rather than a red-later. The lockstep between `publication_locales` declarations and the contract is enforced separately by `check:sync-policy` (see README "Locale activation lockstep").

## Migrate the Japanese publication manifest

After the migration tooling has reached `dev` through the normal master-to-dev sync, run the migration against an isolated checkout of the exact current `dev` commit. The retained-report receipt binds legacy cache entries to authenticated Translation run artifacts and source checkpoints; the command still verifies every checkpoint source blob and current Japanese target hash before writing the manifest.

```bash
node scripts/translation/migrate-ja-publication-manifest.js \
  --repository <isolated-dev-checkout> \
  --source-commit <exact-dev-sha> \
  --revision HEAD \
  --source-evidence deploy/evidence/ja-publication-source-checkpoints-2026-09-08.json \
  --audit-output <absolute-audit-output>
```

A nonzero rejected count is a safe stop. Do not edit the generated Japanese manifest or substitute a newer source hash. Preserve the audit output, receipt checksum, exact `dev` SHA, and subsequent Japanese validation/build logs with the migration PR.

## Precheck a translation diff with the fast-path validator

Before opening a PR for hand-validated translated content on top of `dev`, run the local fail-closed precheck from an isolated worktree whose `HEAD` is based on the current `origin/dev`:

```bash
node scripts/translation/fastpath-precheck.js --locale <ja-JP|zh-CN> --path <repository-relative-path>...
```

The precheck derives its scope from the [evidence equivalence groups](../.claude/specs/2026-09-04-publication-evidence-chains-unification-design.md): Japanese Guides and Japanese Reference diffs are validated against the Japanese translation manifest, Chinese non-REST Reference diffs regenerate `reference-translations.json` through `reference-manifest --write`, Chinese Guides diffs ride the fetch-group publication manifest, and Japanese REST output is checked against the per-locale `rest-derivation.json` fragment hashes. It then executes every selector command plus `validate-reference` for the affected sites, re-checks `origin/dev` for drift, and writes `report.json`/`report.md` under `tmp/translation-fastpath/<run>/`. Only `READY_FOR_PR` exits `0`; every other status is a safe stop, and the tool never commits, pushes, or acquires the production queue.

## Feishu reconciliation approval card

When a Translation unit enters reconciliation review, the monitor reads `translation-reconciliation-review-state-<target>-<group>-<run_id>-<batch>.json` and renders Approve / Reject buttons on the Feishu progress card.

Run one long-lived consumer to handle those callbacks:

```bash
node scripts/docs-workflow/reconciliation-card-action-consumer.js \
  --repository zilliztech/zdoc \
  --token-env GITHUB_TOKEN \
  --evidence-root tmp/reconciliation-card-actions \
  --durable-pr
```

The consumer uses `lark-cli event consume card.action.trigger --as bot`; the Feishu app must be the same app that sent the card and must have the `card.action.trigger` callback enabled. `GITHUB_TOKEN` needs `actions:read`; when `--durable-pr` is enabled it also needs `contents:write` and `pull_requests:write`.

Pass `--durable-pr` when Approve should also create a durable policy-exception PR against `master`. The PR updates `config/translation/reconciliation-policy-exceptions.json` and follows the normal master-to-dev tooling sync path. Without that flag, Approve only writes the run-scoped receipt and updates the card.

For a newly processed callback, the consumer downloads and validates both the standalone review state and the full review artifact before writing evidence:

- `approve`: writes a run-scoped human approval receipt bound to `planSha256`, source/target/tooling identities, reviewer, and expiry; the card is updated to `approved`. With `--durable-pr`, it also creates a PR adding the matching durable policy exception.
- `reject`: writes run-scoped rejection evidence and updates the card to `rejected`; no policy file is modified and no PR is created.

Evidence is written atomically below `<evidence-root>/<target>/<group>/<run_id>/<batch>/<action>-<event_id>.json`. The same Feishu `event_id` is idempotent.

For a durable decision, the generated PR targets `master`. Merge it and run the normal master-to-dev tooling sync; never hand-edit or push policy files directly to `dev`.

## Hosting the Feishu callback consumer

A systemd unit template is provided at `deploy/systemd/reconciliation-card-action-consumer.service`:

```bash
sudo install -o root -g root -m 0644 \
  deploy/systemd/reconciliation-card-action-consumer.service \
  /etc/systemd/system/reconciliation-card-action-consumer.service
sudo install -o root -g zdoc -m 0600 \
  deploy/systemd/reconciliation-card-action-consumer.env.example \
  /etc/zdoc/reconciliation-card-action-consumer.env
sudo systemctl daemon-reload
sudo systemctl enable --now reconciliation-card-action-consumer
```

Adjust `User`, `Group`, `WorkingDirectory`, `ReadWritePaths`, and the env file path for the actual host. The service keeps the `lark-cli` bot identity from the host and never receives Feishu credentials through the unit file.

## Review Chinese Guides translation PRs

For `translate/zh-guides-*` PRs into `master`, start with the summary and follow the section link to the Chinese text. Expand a finding to compare the old English, new English, and existing Chinese. Check `localized-docs-preview` after edits and `localized-docs-validate` after review. The generated PR description describes the bot draft and may predate a human correction.

| PR heading | What to do | Merge requirement |
| --- | --- | --- |
| 必须修正 | Correct the Chinese section and record `fixed`. The validator checks the section edit and repeats the local check. | `REVIEW_FIX_REQUIRED` until corrected |
| 必须确认 | Verify the retained text, regional limits and benchmarks. Resolve contradictory English with the owner first. Approve the current commit once you agree with all retained text. | One live **Approve** covers all `github-review` confirmations. Older findings without that route still need a recorded decision. |
| 仅提醒 | Review potential regional differences, uncertain passages, section links, examples and historical issues. You can approve without recording each reminder. | Advisory |
| 初判已同步 | This count summarizes matching passages. Check any drafted text in Files changed. | No separate decision |

If drafting would reduce the number of Chinese paragraphs, the scheduler preserves them for confirmation. Check adjacent sections before moving or deleting an explanation. When headings have different anchors, follow **建议查看** to the Chinese section and check that it covers the same topic as the linked English section. Compare the examples for the specified release. Update the Chinese text if needed and keep existing links intact. If no section is suggested, search the Chinese page before adding content. When the English change only adds an alternative already listed in Chinese, the draft can reuse that wording.

The scheduler can match a heading that differs only in hyphenation when the old English and Chinese section hashes confirm a unique pairing. It preserves the Chinese link. Other suggested headings are navigation hints. The draft provider can assess retained prose separately. Model-only concerns and an unavailable assessment are advisory. The draft count excludes review requests.

For a shared Python example, compare the settings in both English versions. A switch from `Collection` to `MilvusClient` can change the argument name while keeping the same settings. When the two versions agree, the draft provider can select a locally validated change to a literal paging argument or a Cloud `level` setting. The tool copies only the verified line from the localized English example. It sends the provider SDK names, selected public settings and comparison results, excluding raw code and credentials. Check applied edits in **Files changed**. A suggestion alone leaves the example unchanged.

For a **必须确认** about an index metric or `nprobe`, verify the example index and [Cloud search settings](https://docs.zilliz.com/docs/autoindex-explained). Correct the shared Chinese example if the settings apply, or correct the English source first if they do not. Preserve both heading links. Use the current draft's finding ID to record a correction.

Local checks inspect the final candidate, including automatic edits. They cover specific patterns such as leaked substitution markers, inconsistent price reductions, permission examples, product restrictions and the effect of an action. A change to a section brings its examples into scope. Historical issues in unrelated sections are generally advisory. Clear permission and destructive-operation errors still require a fix. For example, a stale discount in a different section merits a reminder, while instructions to create a collection instead of rebuilding an index require correction.

The Python check uses `python3` to parse fenced examples without running them. Definite bracket errors and invalid punctuation in affected examples require a correction. Incomplete fragments or an unavailable parser trigger a reminder for affected examples. A previously flagged Python error needs a successful recheck. The checks cover a limited set of cases. Reviewers still verify facts, code behavior and applicability to the Chinese site.

When a PR edits both a Chinese page and its configured English source directory, the preview artifact records the source commit, English directory and Chinese file hash in `report.json` under `sourcePair`. The record identifies the files under review. The scheduler still compares the Chinese with the verified published English after publication. A source edit alone never advances the published baseline.

### Chinese Guides CI

Opening, updating or editing a translation PR and running the scheduler’s validation dispatch use `localized-docs-preview`. This check validates the candidate, blocks unresolved fixes and uploads the preview. Pending GitHub confirmations appear in the report and can wait for review. A successful preview leaves the required `localized-docs-validate` check outstanding until review. You can submit your review while the preview is running.

Submit **Approve** on the current commit after reviewing the Chinese page. On a same-repository `github-actions[bot]` translation PR targeting `master`, the review starts `localized-docs-validate`, `write-review-approval`, `shared-docs-validate` and `cloud-docs-validate`. The required localized check repeats the candidate validation and verifies the live review for that commit. If **Check translation approval** fails, check the reviewer’s write access, the reviewed commit and any outstanding change requests.

Wait for all four checks and the **Site validation gate** under the localized review workflow. Site validation starts after the localized check verifies approval. It rehearses the reviewed head against master and dev. New commits require fresh review. Dismissing a review or requesting changes rechecks the approval gate.

GitHub may also display **Approve workflows to run** for the original PR event. Check the current commit and merge status. If GitHub still blocks the merge on held checks, verify the changes and authorize those workflows. They run separately from review checks. Merge manually only after validation succeeds.

The translation workflow reads the latest effective opinions from GitHub. It accepts a non-author human reviewer with write access on the exact head of a same-repository translation PR. An active request for changes on that head blocks approval. The validation artifact’s `report.json` records `githubConfirmation` with the PR, head SHA, review and reviewer IDs and the confirmed finding IDs. The check never pushes another commit. A preview, an edited description and an approval of an earlier commit cannot confirm the draft.

### Record a finding

For `必须确认` items marked `"confirm_via": "github-review"`, use **Approve** after verifying the text. No command is needed. Use the manual path below for required fixes, legacy findings, or to document a regional exception. A local `pr-check` without live review evidence still reports outstanding confirmations.

The validation report and both channel previews remain available when only review decisions are pending. Work on the PR branch. Expand the finding and use its page, ID and suggested command. Set `REVIEW_NOTE` to a specific explanation of the correction or the verified source of the decision. For example, after correcting a button description, run the command with the ID from your PR.

```sh
pnpm docs-tooling localized-docs resolve-review --page release-notes-2130 \
  --id f4dc8bece0a6 --action fixed --note "Corrected the button action while preserving its label"
```

- `fixed` records a correction. An unrelated edit cannot clear a required fix. Keep the section anchor so that validation can find the corrected text.
- `verified` records a conclusion and its basis. For conflicting English claims, identify which claim applies and how the owner confirmed it. This is the only manual decision accepted for that conflict.
- `keep-local` records why the Chinese site deliberately differs when the finding allows a regional exception. The next English change to that section triggers another review while preserving the local wording.
- `defer` leaves an advisory finding open with a reason. Neither required category accepts it. A `deferred` PR label also leaves these checks in force.

Commit the resulting `.baseline.json` with any `source.md` edits. The command never writes the Chinese text or the published English snapshot. An ordinary PR without a required finding only needs one human approval on the current head. Editing the PR description cannot resolve a tracked finding. If the source needs a correction, follow the normal English publication path and verify the next published snapshot.

### Recover an incomplete weekday Guides scan

[`translate-zh-guides.yml`](../.github/workflows/translate-zh-guides.yml) processes one page at a time. It stops starting pages after 80 minutes. The runner bounds the command at 90 minutes and the job at 100 minutes to leave time for setup and reporting. A new rolling branch is checked after the three-way diff and again before push. Inspect stale branches with their owners before taking action.

Download `zh-guides-schedule-<run-id>-<attempt>` and open `schedule-summary.json`. The job summary also lists unfinished pages. A partial live scan attempts a failure digest before failing the workflow. Dry runs do not send a digest.

- `scanned_pages` counts finished decisions, including blocked pages. Keep existing review and validation requirements for delivered PRs.
- `incomplete.in_flight` means the last page may have incurred a model charge or changed GitHub. Inspect its logs, branch head, open PR and validation runs before deciding whether any work remains. An interrupted scan does not advance manual notification state.
- `incomplete.unstarted` lists pages that had not started. For targeted recovery use **Run workflow** on `master` with a single `page`. Preview with `dry_run=true` and `provider=fake`. Dry run alone can still use a paid model. Check current state before a live run, which resolves a fresh dev snapshot. Avoid rerunning the whole job to recover individual pages.

### Follow up on unresolved findings

`en_baseline` identifies the latest English snapshot used for the diff. While work is pending, `review_state.last_synced_en` retains the previous synchronized version or `null` for a first draft. Entries refer to the exact English commit and file hash. Existing baselines without review state remain valid. Older unresolved records with limited evidence may still report `REVIEW_DECISION_REQUIRED`.

`confirm_via` describes how to verify an item. The actual approval lives in the PR review history. The checked-in JSON remains the draft snapshot, so `last_synced_en` may still show the previous English version. The scheduler treats routed confirmations admitted to protected `master` as complete in memory. The next draft can retire them. Open branches remain pending until merge. Manual exceptions, required fixes and advisory reminders retain their own lifecycles.

The daily digest and `schedule-summary.json` list remaining items under `pending_review` without creating duplicate PRs on unchanged English. An existing deferred PR keeps its reminder schedule. A later update to the disputed section pauses automatic writing until review. Changes to other sections can proceed and carry the finding forward. If validation reports `REVIEW_ITEM_LOST`, restore the original record from the base branch or the bot commit on the PR before recording a decision. Editing the severity or deleting a record cannot substitute for resolving it.

## Chinese guides code locale

Chinese guides keep code examples byte-for-byte with English unless a deterministic rule rewrites them. The translation agent never edits fenced code; `localized-docs` code sync and the zh-CN publication adapters supply the Chinese values.

Shared rules in `packages/publication-adapters/src/zh-CN/codeReplacements.ts` rewrite, inside fenced code, inline code, table cells, and prose:

- the Global console domain `cloud.zilliz.com` to `cloud.zilliz.com.cn`;
- Global endpoint hosts to the `*.zilliz.com.cn` families (`api.cloud.zilliz.com.cn`, `*.vectordb.zilliz.com.cn`, `*.serverless.*.cloud.zilliz.com.cn`);
- a Global region segment in a Zilliz endpoint host, and `regionId`/`region_id` assignments or table cells, to `ali-cn-hangzhou`;
- a standalone Global region id (`aws-us-west-2`, `gcp-us-west1`, `azure-eastus2`) to `ali-cn-hangzhou`; inside a bracketed region list, successive Global ids map to successive valid Chinese regions from the Chinese `cloud-providers-and-regions` page (`ali-cn-hangzhou`, `ali-cn-shanghai`, `ali-cn-beijing`, `ali-cn-shenzhen`), so a multi-region example keeps multiple regions;
- the S3 external-storage placeholder to the OSS placeholder.

China values (`aws-cn-*`, `ali-cn-*`, `tc-*`) are left untouched. Provider fields (`cloudId`/`cloud_id`) and `YOUR_*_ENDPOINT` tokens are localized only for the generated REST reference, so BYOC examples can keep `aws-cn-*` resources.

Backfill existing zh-CN guides, BYOC, and agent pages after the tooling reaches the checkout that owns `content/zh-CN`:

```bash
pnpm docs-tooling localized-docs backfill-code-rules --root content/zh-CN          # dry run
pnpm docs-tooling localized-docs backfill-code-rules --root content/zh-CN --apply  # write
```

The command prints the changed files and the applied rule ids; it is idempotent. Run the dry run first and review the file list. Because code sync treats a zh block that differs from the current rules as `customized_for_zh`, backfill before the next Fetch/Translation draft so old Global values are not preserved as Chinese customizations.

The `zh-CN.code-locale-guard` publication adapter runs inside `validatePublication` for the `guides` and `guides-byoc` manuals, so it sees the assembled stage after the table, bootstrap, and localized fallback overlays. It reports every fenced block and non-fenced line that the deterministic rules would still change and lists file, line, applied rule ids, and the snippet.

Every Chinese Guides assembly normalizes that same tree before publication. The `Normalize Chinese Guides code locale` step in `_assemble-guides.yml` runs after those overlays and before `publish-group --stage validate`, against the two Chinese stage roots (`tmp/docs-tooling/zh-CN/guides/...` and `tmp/docs-tooling/zh-CN/guides-byoc/...`). Because the validate stage rewrites `guides-source-publication.json` from the stage tree, the recorded hashes describe the normalized files that publish, and a page regenerated from the Lark Wiki is localized again on the next Fetch instead of only on the one-time backfill. The step normalizes the whole document: fenced blocks, inline code, table cells, and prose (endpoint-format tables such as `https://…zillizcloud.com:19530` in a Dedicated row, and inline or prose values such as `` `aws-us-west-2` ``). A table or sentence that deliberately contrasts Global and Chinese values would have its Global values rewritten, so review such content at the source.

Localized pages are normalized where they are built. `assembleLocalizedPage` applies the same rules to every assembled Chinese page before MDX conversion, so a `customized_for_zh` block cannot carry a Global region or endpoint into the emitted MDX, and the receipt hash, the finalized `content/zh-CN/guides/...` page, and the manifest record agree. Localized success outputs are written by `guides-localized-sources.js --operation finalize` after publication, so they are outside the guard's view; the producer pass is what keeps them normalized.

The guard warns by default. Set `ZH_CN_CODE_LOCALE_GUARD=enforce` to make it fail the publication. After the assembly step lands and one Chinese Fetch has passed with a clean guard report, enforcement protects against a rules/assembly regression, so turn it on in a follow-up workflow change. Keep it on warning for `inputs.requested_mode == true` when you do: that lane skips the stage rewrite, so a requested table that renders a Global host or region would otherwise fail validation. The standalone backfill command remains for checkouts that no assembly covers (for example refreshing `localized-docs/zh-CN/guides/pages/*/source.md` hashes before a draft). REST reference pages are transformed by `zh-CN.rest-replacements` and are not gated by this adapter.

### Chinese SDK reference

Chinese SDK Reference pages (`content/zh-CN/reference/api/{python,java,nodejs,go,cpp,rust}`) are machine-translated and published from the Translation checkpoint, not through a zh-CN `publish-group`, so the publication adapters never see them. The Translation producer normalizes each finished page before validation and the write (`scripts/translation/agentRunner.js`), so the target hash and `generated/zh-CN/manifests/reference-translations.json` describe the localized bytes. It runs the same whole-page pass and options as the Guides assembly (`applyZhCnCodeLocale`), including bare Global region ids and bracketed region lists, while leaving `YOUR_*_ENDPOINT` placeholders and provider fields untouched. The CLI reference is published by its own zh-CN `publish-group`, and the spec-generated REST reference keeps its bilingual `export const specs` samples; both are excluded. Masked cluster ids (`************`, and the `&ast;` HTML entity form) are localized like unmasked hosts: both the region and the domain move to the Chinese families. A pure wildcard domain (`*.api…`) is a domain pattern, not a masked cluster id, so it keeps its host family (its Global region is still localized by the bare-region pass). Recovery restores retained artifact bytes verbatim instead of re-running the producer, so an artifact created before this normalization keeps its pre-normalization pages (and coherent hashes) until the one-time backfill or a later retranslation replaces them.

When normalizing existing Reference pages outside the producer (the one-time SDK backfill covered `content/zh-CN/reference/api/{python,java,nodejs,go,cpp,rust}` and left `reference/api/restful/` and `reference/cli/` alone), refresh the same manifest in the same commit — `validate-reference --site zh-CN` fails on a stale `targetHash`. Do not use `backfill-code-rules --include reference` for this: its default scope is Guides/BYOC, and a whole-reference run would also sweep the CLI and spec-generated REST lanes. In a full-history checkout, `pnpm docs-tooling reference-manifest --source content/en/reference --target content/zh-CN/reference --source-commit <existing sourceCommit> --write` regenerates the source/translation manifest pair.

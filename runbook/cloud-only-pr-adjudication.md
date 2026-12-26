# Cloud-only refresh PR adjudication

The REST, CLI, Terraform and Cloud SDK refresh lanes open a Draft PR and stop.
A reviewer records the decision with the same short commands shared-docs uses.
Editing the pull request body does nothing. Post a **comment**.

This workflow lives on `master`. `issue_comment` runs the default-branch
copy, so comments on a refresh PR start applying only after the executor is
merged to `master`. Completeness gates stay fail-closed. The executor never
calls a translation model and never merges the PR.

## Commands

```
/adjudicate accept <id>
/adjudicate reject <id> reason="why"
/adjudicate defer <id>
/adjudicate accept all
/adjudicate reject all reason="why"
/adjudicate defer all
```

Each refresh PR body opens **How to adjudicate** with the same shared-docs
recipe: a status line, the copyable default (`/adjudicate defer all` on REST
report-mode operations, `/adjudicate accept all` on CLI / Terraform / Cloud
SDK seeded items), per-item commands, and the rule that editing the body does
nothing. Ids are listed under that section. A quoted natural key also works,
for example `/adjudicate defer "post /v2/example"`. `reject` requires
`reason=`. REST `accept` may take `fragment=<file.json>` when more than one
fragment could host the operation.

The allowlist is `CLOUD_ONLY_ADJUDICATION_ALLOWLIST`. When that variable is
unset, the executor falls back to `SHARED_DOCS_ADJUDICATION_ALLOWLIST`. An
empty allowlist disables the executor. Bot identities and fork PRs are
refused.

## Lane behavior

| Lane | New item mode | `accept` | `reject` / `defer` |
|---|---|---|---|
| REST | report: new operations land as `deferred` | Places the operation when fragment placement and zh-CN/ja-JP translations are already complete; otherwise fails closed | Reclassifies `ledger.json` (`rejected` or `deferred`) and appends `decisions.jsonl` |
| CLI | staging: visible commands are seeded | Keeps the seed when translations are complete | Removes the seed; `reject` also records ledger `rejected` so the next refresh does not re-seed. Hidden `accept` fails closed |
| Terraform | staging: new pages are required by the skeleton | Records the review | Fails closed: dropping the page fails parity |
| Cloud SDK | staging: new hub/method pages are required by the skeleton | Records the review | Fails closed: dropping the page fails parity |

REST description drift is never auto-adopted. Data-plane REST `accept` fails
closed unless a spec is injected; control-plane `accept` fetches the pinned
OpenAPI file. If Terraform or Cloud SDK should not take the pin bump, close
the pull request.

A confirmation comment starts with `Proposal adjudication applied` or
`The proposal reply could not be applied` and is not interpreted again. Any
new commit on the branch requires a fresh comment.

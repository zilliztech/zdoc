# Preserve Chinese Guides content during incremental translation

The English baseline records what changed upstream. An unchanged Chinese fingerprint proves only that the file has not been edited since review. It cannot prove a paragraph is redundant. In #2787 two Chinese paragraphs covered one English paragraph and part of the next section. Drafting a single replacement lost the explanation of positional indexing.

## Decision order

1. Protect existing Chinese prose before requesting translations. Compare the actual Chinese blocks with the proposed replacement in each changed interval after trimming common context. A smaller replacement, including an empty one, preserves the Chinese and records one required decision for the interval. Check moved and deleted sections too. Additions elsewhere cannot compensate for a loss. This also covers legitimate English deletions, which need a reviewer to decide whether the Chinese still applies.
2. Reuse a one-to-one Chinese paragraph only for a narrow, directly observable change. The English adds a technical alternative and the Chinese already lists the same alternatives together. Other edits, changed channel boundaries, incidental mentions and ambiguous matches cannot establish coverage. Existing review and code protections still apply.
3. For a changed English section missing its exact Chinese anchor, help a reviewer navigate to a unique plausible legacy section. Use heading or anchor similarity, shared technical terms and matching examples. Keep the English finding identity and mark the link approximate. A tie produces no link. A hint never authorizes rewriting content, changing links or clearing a finding.

## Approval and persistence

A new rule-based confirmation declares `confirm_via: github-review`. This is a request for review, never proof of one. The preview keeps those findings pending. For a same-repository translation PR the required check reads GitHub opinions for the immutable head and attaches the reviewer, review ID, head and affected item IDs to its report. The check stays read-only. A second commit would invalidate the approval it just checked.

The merge boundary is protected master. Only identical inherited findings count as previously admitted. The scheduler projects that state in memory for its pinned master input and keeps an open PR's findings pending. Manual corrections, explicit regional exceptions, older records and advisory findings retain their previous rules. A changed branch must still account for the bot's original findings.

## Implementation and acceptance

- Exercise the draft engine, rendered review instructions and persisted decisions with short bilingual fixtures. In the diff planner, protect shrinking intervals and route the finding through the existing review policy. The semantic reviewer cannot downgrade this rule. The existing head check blocks until an explicit decision is recorded.
- Exercise positive and negative reuse cases and confirm only the remaining prose reaches the provider. Test a unique legacy match, competing candidates and links after preceding edits.
- Replay the published Phrase Match snapshots at 2aa23c1 and 700a75f with the Chinese input from master at 25b3fa3. Keep the original text including positional indexing, surface one required check and link both legacy sections. No paid request is necessary. Run the localized-docs suite, matrix-selected checks and whitespace checks.

This guard detects structural loss. It cannot prove that a same-size rewrite preserved every fact. Reviewers still compare the English change with the resulting Chinese. Existing code synchronization, publication, GitHub approval and merge behavior stay in place.

# Release Channel gating (CURRENT / NEXT / RETIRE-IN-NEXT)

Guides records carry a `Release Channel` field in the Feishu Base. `CURRENT` is the default and the fallback for records without the field; `NEXT` marks documentation for a feature that has not shipped yet; `RETIRE-IN-NEXT` is the mirror — a live page that the upcoming release removes, used to stage a split or restructure without touching production.

- Fetch renders the channel into the page front matter (`channel: next` or `channel: retire-in-next`, each with the matching `sidebar_custom_props: {channel}` — Docusaurus's official bridge onto runtime sidebar link items) and `customProps: {channel}` onto generated sidebar entries, and persists `release_channel` in the source snapshot so a channel flip re-renders the page even when the document itself is unchanged.
- Both environments deploy the same image. The deployment's channel is injected at container start: `deploy/runtime/40-zdoc-env.sh` writes `ZDOC_RELEASE_CHANNEL` (default `current`, fail closed) into `window.__ZDOC_ENV__.RELEASE_CHANNEL` via `/env.js`.
- On a `next` deployment, NEXT pages render normally with a dismissible unreleased-feature floating notice (toast) in the site's locale. On a `current` deployment, the docs shell swaps the entire page for the shared 404 page (no sidebar, chrome-less — the exact presentation of a native miss under `/docs`, resolved through the sidebar entry's runtime channel); NEXT entries also disappear from sidebars and DocCard lists, the pages carry `noindex` (which also excludes the routes from the sitemap), they are skipped in `llms.txt`, structured data, and `.md` build copies, and the routes listed in `release-channel-routes.txt` are additionally blocked with Nginx 404s that serve the styled 404 page.
- RETIRE-IN-NEXT inverts every one of those directions: the page serves normally on `current` deployments (it is still the live production page — it stays out of `noindex` and stays listed in `llms.txt` and `.md` copies, which render the CURRENT view), while `next` deployments hide it exactly as `current` deployments hide NEXT pages: sidebar/DocCard removal, pagination pruning, the chrome-less 404 swap, and Nginx 404s from the `release-channel-retired-routes.txt` listing (with the same token propagation to stale translations). The runtime-injection fallback fails toward `current`, so a missing injection serves a retired page — the safe direction, since that content is already live in production; the trade-off is that a `next` deployment's prerendered HTML shows the entry until hydration replaces it, while direct access is server-blocked.
- To promote a page, flip `Release Channel` from `NEXT` to `CURRENT` in the Base; the next Fetch re-renders the page and every environment picks it up on its next deployment. The new-record default of `NEXT` means every newly created record must be promoted explicitly before it reaches production.
- `<NextChannel>` block tags are rejected on RETIRE-IN-NEXT records at Fetch: the page ships its final CURRENT wording and is removed wholesale.

## Releasing one feature in Git-managed Guides

Use this pilot for English Cloud Guides prose and individual page entries in the English and Chinese Git TOCs. The existing runtime still serves two channels. The feature declaration determines which changes reach `current`. Keep unreleased secrets out of both channels because an image can contain both views.

1. Add `releases/features/account-roles.yaml` on a reviewed `master` branch. Use the filename stem as the ID. The default sites are `en` and `zh-CN`. Set `sites: [en]` for an English-only feature.

   ```yaml
   id: account-roles
   summary: Show the new account roles
   stage: next
   depends_on: []
   ```

2. In `cloud-docs/guides/pages/<page-id>/source.md`, keep ordinary corrections outside feature blocks. For a replacement, use the following form.

   ```md
   <Feature id="account-roles">
   <Current>Choose an administrator.</Current>
   <Next>Choose an administrator or an auditor.</Next>
   </Feature>
   ```

   Both channels share a sidebar. If a feature starts before or within the first H1, set a stable TOC label or page metadata title. Without either, the sidebar uses the page ID.

   For additions, put only the new text inside the block. For removals, wrap the old text in `<Feature id="account-roles" action="remove">` and `</Feature>`. Replace entire table rows and keep table rows contiguous. Keep product filters inside the block. Avoid mixing feature blocks with legacy channel tags or code directives on the same page. Declare dependencies before releasing related edits. A dependent feature cannot reach `current` before its prerequisites.

3. For a whole page in `toc/{en,zh-CN}/guides/*.yaml`, use `{page: new-roles, feature: account-roles}`. To retire a page, use `{page: old-roles, retired_by: account-roles}`. While pending, the new page is preview-only and the old page stays on current. After promotion the new page is public and the old mount is hidden. Keep its source until cleanup. Verify direct URLs and follow the redirect sequence below. Avoid combining bindings with explicit channels, navigation-only shortcuts, groups or links.

4. Run `pnpm docs-tooling features report --promote account-roles` locally. This simulates the stage change without writing files. Check `changedCurrentBodies` for changes to English source projections and `navigation` for associated mounts. Run without the flag to inspect the working copy. The report excludes generated translations, link effects and rendered output. Check those separately in PR validation. Chinese incremental translation still consumes published English artifacts. Raw feature blocks in Chinese source are rejected. Shared Guides keep their existing lock-based promotion.

5. In a separate PR, change only the chosen declaration to `stage: current`. Require a documentation lead to review promotions, withdrawals and deletions during the pilot. CODEOWNERS routes requests to the documentation team. It cannot enforce a separate lead decision by stage. A declaration change conservatively invalidates both sites. Check the SaaS and BYOC outputs, both site TOCs and translations. Verify the **current view of the newly built candidate** in addition to the next preview, including a still-pending feature. Record the commit and per-site image digests. Use the existing Jenkins approval and deploy the exact accepted digest for each site. A Git change alone does not confirm deployment.

For a withdrawal, return the stage to `next` in a reviewed PR and check dependents. Rebuild and repeat acceptance. If urgent, restore the previously accepted image through the existing operational process. Keep legacy pages on their existing channel workflow until migrated deliberately.

### Compare a feature change offline

Run `pnpm docs-tooling features impact --base <full-sha> --head <full-sha>` with two local commit IDs. Use the last published master commit as the base and the proposed master commit as the head. The base must be an ancestor. The command reads both committed trees and ignores uncommitted changes. Invalid declarations or missing objects stop the comparison. Keep the full build if the comparison fails.

Review `featureIds`, `bodies`, and `navigation` for references from either revision, including dependent features and removed mounts. Compare `mounts.base` and `mounts.head` for page names, bindings and feature IDs within the same table. Check `changedPaths` for unrelated changes. `bodyManuals` lists the combined publication targets of each page. Product filters can still hide individual paragraphs. `tocFingerprints` shows each site's catalog-sensitive hashes before and after the change, even when no mount changes. Only a stage change confined to English Cloud bodies can select the `english-body-only` offline experiment. Other changes return `full` with `fallbackReasons`. Both manuals, links, translations, and localization still require validation.

Run `pnpm test:replay:pure-git-publish` for the isolated comparison. It uses a fixed fixture and separate local bare repositories, independently of the commits passed to the CLI. The test compares the English and final two-site Git trees for promotion and withdrawal. It also tests a bad cache signature, missing regeneration proof, and a retained image. Shared candidates still go through activation, fresh receipt construction and independent regeneration. Image sources are observed again on every forced render.

Look for `[feature-replay]` in a passing run. Compare `full.ms` with the sum of `restore.ms`, `incremental.ms` and `retained.ms`. Cache import and export use local files. Each group includes Node CPU time and, on Linux runners with process accounting, child CPU time. Missing counters are null. The publication times include `validationMs` for validation setup, sidebar checks and localization inventory checks. Count Cloud hits and Shared candidates separately. The measurements exclude production uploads, deployment, and full site builds. A small fixture cannot predict production savings.

The English Cloud cache and both TOC fingerprints include the declaration catalog. A narrower plan can leave stale publication evidence even when the rendered source is identical. Production continues to rebuild both sites. Never pass the report to a writer or use it as deployment approval.

### Compare a Feature on real Guides inputs

Changes to the six Feature release CLI modules (the release command and its
GitHub, pilot, plan, review and UAT adapters) still go through tooling sync and
candidate validation. On their own they do not regenerate Guides. A mixed
batch keeps the content's own rebuild scope. New Feature modules default to
compiler inputs. Changes to declarations still rebuild both sites in production.
Run `pnpm test:replay:feature-guides` for the fast dependency and report checks.

To compare the StructArray pilot, select **replay tests** on a reviewed branch
and set `feature_dev_sha` to the full current upstream `dev` SHA. For example,
from the repository running the experiment, with `REPLAY_REF` set to that branch:

```bash
dev=$(git ls-remote --exit-code https://github.com/zilliztech/zdoc.git refs/heads/dev | cut -f1)
gh workflow run replay-tests.yml --ref "$REPLAY_REF" -f feature_dev_sha="$dev"
```

An empty input keeps the normal replay suites. With the input set, the workflow
checks the tip once and runs two read-only jobs in parallel. A stale tip fails
preflight. Review the newer input before starting a fresh comparison. If the
pilot is no longer at `next` or its affected pages have changed, update the
fixture and its checks in a reviewed PR before using the results.

Both jobs fetch the pinned dev commit with its full history. Before generating
Guides, they check that the English and Chinese reference manifests' source
commits and trees are available. The site builds still validate their contents.
Both jobs import the same source and dev trees into local Git repositories.
They generate a cold seed, promote only the pilot, then withdraw it. Each
transition runs the regular site checks and builds English, Japanese and
Chinese. Chromium verifies both channel views of the two pilot pages in
Cloud and BYOC. The comparison requires identical English split and final
publication trees, hydrated validation trees, and route inventories.

Download the two run- and attempt-specific JSON reports within 14 days.
`totalMs` includes setup inside the stage worker, site checks, cache handoff
and the separate localized probe. The comparison table subtracts that probe
from `incrementalMs` and retains the raw duration as `incrementalWithProbeMs`.
The incremental job still builds Chinese
in full. Its `localized` counts describe an independent incremental generation,
including any older receipts. Shared hits reuse only the first render and
retain independent regeneration. Compare `timing` entries by stage and keep
the two jobs' elapsed times separate. A missing report, failed comparison or
rejected cache is inconclusive for speed. Start both lanes together for a new
attempt. No job writes to upstream, uploads images or grants release approval.

### Read Guides timings

In the tooling sync job, filter the **Validate and publish Git Guides** log for
`[guides-timing]`. Each JSON line gives the attempt, stage, elapsed milliseconds
and outcome. Intervals within an attempt do not overlap. They exclude cleanup
and the earlier sync PR checks. Compare runs with the same route and affected
sites. A missing stage has no measurement.

- `en.prepare` includes checkout setup and input preparation. `en.shared-plan`
  includes the upstream checkout when needed. `en.shared-generate` includes
  per-page build and regeneration. Do not add the existing `[shared-regen]`
  times again. `en.cloud-generate` and `en.assembly` follow separately.
- `zh-CN.prepare-and-build` covers Chinese source preparation and assembly.
  `composition` prepares the candidate commits. `validation.<site>.build`
  measures the site build before push. English includes Japanese. Other
  validation steps use `links` or `check-N` in command order.
- The outcome describes only the timed operation. A failed `push` may be
  followed by a `push_probe`. Use the final publisher status and authenticated
  publication evidence for delivery. Stop on `REMOTE_STATE_UNKNOWN`.

### Inspect Shared reuse offline

Use the zero-drift test in `scripts/docs-workflow/guides-shared-sources.test.js`
to compare the existing reuse predicate with a forced build. The local
`inspectSharedReuse` helper takes the same trusted preparation, candidate
and pinned repositories as generation. It reports the first reason per page
and the engine comparison. `forced` records the caller's rebuild policy.
Eligibility predicts potential reuse only. Keep the forced build and compare
both manuals and their proofs independently. No production switch is exposed.

### Replay the cross-run cache

Run `node --test --test-name-pattern='Guides feature page cache' scripts/docs-workflow/replay-pure-git-publish.test.js`. The initial publication compiles all pages once. The test controller checks the published receipts and signs the retained bytes with a disposable key. Later runs verify the previous publication, promote the feature and withdraw it on isolated bare remotes. Each stage compares the full Git trees at a fixed snapshot time. Both sites still run. The earlier narrowed-plan test is a negative control.

The offline `createFeatureRun` adapter returns a page builder and an audit. After a successful publication, `finish` takes an independently collected map of page IDs to receipt digests and the published commit ID. It emits unsigned bytes. The controller owns retention and signing. On restore, supply an independently pinned public key, successful run identity, exact published commit, original and latest receipt inventories, and a bounded reader. Derive the original inventory from the trusted previous record for hits and the current publication for newly compiled pages. The producer baseline must be an ancestor of its published result, and that result must be an ancestor of the next dev baseline or equal to it. The local replay uses `replay-pure-git-publish-artifact.js` to write each payload and signature into a new directory. The bounded reader rejects oversized files before allocation. Never load trust material from the download. The expected repository, workflow, master ref, run, attempt and revisions must match. The compiler fingerprint covers the executing sources, package inputs and Node runtime. Use a controlled checkout and a frozen install.

A cold, ineligible or rejected cache compiles in full. Missing candidate history or invalid source still stops the comparison. On a hit, `compiled` identifies the original compiler receipt through successive runs and `published` identifies the fresh candidate receipt. Check actual hits in the audit because both hits and misses count as successful generations. Omit the adapter for the original full build.

This is offline replay only. No production workflow signs or downloads these artifacts. Trusted producer verification, remote transfer, CI timing and rollout require a separate integration review. Cache success never authorizes deployment.

## Staging and promoting a split or restructure (RETIRE-IN-NEXT)

To split one legacy page into two new pages (or restructure a section) without disturbing production URLs:

1. Stage: create the new records as `NEXT` with their own fresh slugs (never reuse the legacy slug — the retired page still occupies that route in the shared build until its record is removed), and flip the legacy record to `RETIRE-IN-NEXT`. One Fetch run captures both states, so the UAT (next) channel previews exactly the post-split world while production keeps serving the legacy page.
2. Promote: flip the new records from `NEXT` to `CURRENT` and delete the legacy record's row (or move it out of a publishable Progress state) as one Base edit batch, then trigger the Fetch. The record removal flows through the normal incremental reconciliation (source JSON, generated MDX, and translation outputs are deleted), and the same build both drops the legacy route and un-gates the new pages.
3. Redirect: add the legacy slug's `return 301` to the site's hand-maintained Nginx map (`deploy/en/nginx.conf`, `deploy/zh-CN/nginx.conf` — for example `location = /docs/legacy-slug { return 301 /docs/successor-slug; }`) via a master PR synced to dev. Order matters: the deletion Fetch must deploy first and the 301 second. Deploying the 301 early sends production visitors to a still-gated NEXT page; the reverse order merely leaves the legacy path returning 404 for one deployment cycle. Never deploy the 301 before the record is gone.

The promotion is two independent Base edits (flip plus delete) plus one repository edit (the 301 map). If a Fetch runs between the flip and the delete, the intermediate build is wrong in one of two ways, so complete both Base edits before triggering the Fetch.

## Block-level channel gating (`<NextChannel>`)

Untagged content is `CURRENT` by convention; only staged blocks inside an otherwise-current page are tagged in the Feishu document:

```text
<NextChannel action="include">Ships with the next release: visible on next deployments only.</NextChannel>

<NextChannel action="exclude">Current wording, removed once next ships.</NextChannel><NextChannel action="include">Its replacement.</NextChannel>
```

- The tags pass through Fetch untouched and compile to the globally registered `NextChannel` MDX component (`packages/docs-ui/src/shared/components/NextChannel`), which resolves the deployment channel from the same `window.__ZDOC_ENV__.RELEASE_CHANNEL` signal as page-level gating. `action="include"` blocks render only on `next` deployments; `action="exclude"` blocks only on `current`.
- Prerendering and hydration resolve to `current` (fail closed), so `include` blocks are absent from the static HTML and appear after mount on `next`. The Markdown policy marks gated headings in the generated "On this page" TOC. The right rail selects the same headings as the body during prerender and hydration, then uses the deployment channel after mount. A DOM check also filters missing targets from dynamically rendered content. The product/edition `include`/`exclude` tags are unaffected: they keep their scrape-time filtering, and channel values on that axis (`target="next"`/`target="current"`) are rejected at Fetch with repair guidance, as are malformed, nested, or NEXT-page-redundant `<NextChannel>` usage.
- Translation treats the tags as protected JSX spans and the output validator asserts tag/action parity against the source, so a dropped or flipped gate fails the Translation check instead of leaking staged prose to production.
- Static build capabilities cannot evaluate the runtime channel and therefore render the CURRENT view, matching the prerendered page: the `.md` copies and llms.txt summaries resolve include blocks away and unwrap exclude blocks (`apps/docs/plugins/next-channel-view.js`), and the Fetch description front matter (consumed by structured data and llms.txt) applies the same resolution to inline gates.
- Inside code blocks, use the comment directives `# next-channel-start/next-line` and `# current-channel-start/next-line` (same five comment styles as the product variants, see `packages/docs-tooling/src/lark/CODE_VARIANTS.md`). Both variants ship in the shared build; the code renderer filters them per deployment channel before client-side highlighting, so directive lines never render or copy and next-only lines are absent from the prerendered HTML. Whole examples can instead be wrapped in `<NextChannel action="include">` around the fenced block.
- Promotion is tag removal: unwrap `action="include"` blocks (keep the inner text), delete `action="exclude"` blocks, and let the next Fetch re-render; existing translations seed-match the unchanged prose.

Deployment overlays own the runtime value: set `ZDOC_RELEASE_CHANNEL: next` on the UAT overlays (`vdc-deploy` → `zdocs/overlays/uat3`, `zdocs-cn/overlays/ali-vdc-uat`) and `ZDOC_RELEASE_CHANNEL: current` on the production overlays (`vdc-deploy-prod` → `zdocs/overlays/vdc-global`, `zdocs-cn/vdc-ali-global`). An overlay without the variable behaves as `current`.

Known limitation: the Chinese site's client-side search index is built from source folders and still lists NEXT titles (and, symmetrically, RETIRE-IN-NEXT titles surface in the index on `next` deployments); results resolve to the gated page. Server-side Nginx blocking and the client gate remain in force. Likewise, existing Japanese translations only gain the `channel` front matter the next time Translation regenerates them; until then their pages rely on the token-based Nginx blocking (route listings propagate the channel through the shared Feishu `token`) and show no unreleased-feature notice on NEXT deployments. Block-level gating inherits the soft-hiding posture of page-level gating: `include` block text still ships inside the production **browser JS chunks** (it is absent from the static HTML, the `.md` copies, and llms.txt, which all render the CURRENT view) because the shared build needs it to reveal the blocks on `next` deployments; the prerendered page TOC omits NEXT-only sections. On NEXT deployments, the TOC shows these sections after mount, before promotion. The same secrets-driven dual-build fallback applies if content must not ship at all.

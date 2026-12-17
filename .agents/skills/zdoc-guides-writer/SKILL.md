---
name: zdoc-guides-writer
description: Use when drafting, editing, reviewing, onboarding, or troubleshooting Zilliz Cloud user guides in zilliztech/zdoc or milvus-io/milvus-docs, covering shared-docs/guides, cloud-docs/guides, localized-docs/zh-CN/guides, toc/ sidebar YAML, page.yaml, transforms, MDX components, Image Offload Bot, and Chinese translation PRs. Not for API Reference (reference/), Japanese offline retranslation (i18n/ja-JP/), or legacy Feishu bot skills.
---

# Zilliz Cloud user guides writer

Thin operational router and guardrails for pairing with a technical writer in `zilliztech/zdoc` and `milvus-io/milvus-docs`. Do not use this skill for API Reference generation (`reference/`), Japanese offline retranslation (`i18n/ja-JP/`), or legacy Feishu bot workflows (`zdoc-feishu-doc-publish`, `zdoc-local-doc-ops`).

## Route the edit first

| Task | Authoritative location |
| --- | --- |
| Shared Milvus and Cloud content or generic SDK code | `milvus-io/milvus-docs` (`v3.0.x`) → `site/en/userGuide/...` |
| Cloud override or Cloud CLI tab on a shared guide | `zilliztech/zdoc` (`master`) → `shared-docs/guides/pages/<page-id>/` |
| Cloud-only English guide (SaaS and BYOC) | `zilliztech/zdoc` (`master`) → `cloud-docs/guides/pages/<page-id>/` |
| Chinese user guide (translated or `zh_only`) | `zilliztech/zdoc` (`master`) → `localized-docs/zh-CN/guides/pages/<page-id>/` |
| Shared variables (`Variables.json`) and EN product-name rules (`product-names.yaml`) | `zilliztech/zdoc` (`master`) → `config/guides/en/` or `config/guides/zh-CN/` (`Variables.json` only) |
| Sidebar placement, order, groups, and page channels | `zilliztech/zdoc` (`master`) → `toc/en/guides/` or `toc/zh-CN/guides/` |
| Retired-page 301 redirects (deployed after page removal) | `zilliztech/zdoc` (`master`) → `deploy/en/nginx.conf` or `deploy/zh-CN/nginx.conf` |

Always inspect live repo state before creating or editing files: check a sibling `page.yaml`, `toc/`, and `config/guides/{en,zh-CN}/Variables.json` in `zdoc` rather than guessing names or paths.

## Non-negotiable guardrails

### Git and PR rules

- Target `master` on a same-repo branch in `zilliztech/zdoc`. Never target `dev`, and never use a personal fork for new `shared-docs/` pages (`LOCK_FORK_PR`) or image-bearing `cloud-docs/` or `localized-docs/` PRs (`CLOUD_FORK_IMAGE_OFFLOAD_UNSUPPORTED`).
- Never hand-edit generated or bot-managed files: `content/`, `generated/`, `i18n/ja-JP/`, `lock.yaml`, and `.baseline.json`.
- If `git push` fails with `non-fast-forward` after Image Offload Bot or Lock Bot pushed to your PR branch, run `git pull --rebase` and push again.

### Markdown, links, components, and images

- Keep `source.md` front matter minimal: only `title`, `description`, and optional `keywords` are allowed (`SOURCE_SHELL_FORBIDDEN` blocks `slug`, `id`, `sidebar_position`, `beta`, `channel`, and similar fields).
- Avoid open-source terms blocked by `config/guides/en/product-names.yaml` in English guides: `Milvus`, `localhost`, `127.0.0.1`, `root:Milvus`, and `milvus.yaml` (unless explicitly allowlisted).
- Use relative `./<page-id>` paths (with optional `#anchor`) to link to another user guide in the same manual so SaaS and BYOC targets resolve automatically; use site-root `/reference/...` paths for API Reference links.
- Do not add manual `import` lines in `cloud-docs/` or `localized-docs/` `source.md`. Auto-imported: `<Supademo>`, `<Procedures>`, `<Tabs>`, `<TabItem>`, `<Admonition>`, `<DocCardList>`, `<Grid>`. Globally registered: `<FeatureNote>`, `<UI>`, `<CloudRegions>`, `<CloudFeatures>`, `<RegionIps>`, `<FeatureCardGrid>`, `<FeatureCard>`, `<NextChannel>`, `<details>`, `mermaid`.
- For `<Procedures>`, use a single ordered list (`1. ...`) as the direct child, blank lines directly inside the opening and closing tags, and 4-space indentation for step body blocks.
- Never write static region, feature-matrix, or IP tables; always use `<CloudRegions>`, `<CloudFeatures>`, or `<RegionIps>`.
- Never include `feishu.cn` links or untrusted external image hosts (`CLOUD_UNTRUSTED_IMAGE_URL`). Place new local screenshots in `./assets/` so Image Offload Bot uploads them to S3 (EN) or Aliyun OSS (ZH); initial `CLOUD_LOCAL_IMAGE_FORBIDDEN` fails intentionally until offload completes (1 to 2 minutes).
- Use `{{var.<key>}}` for shared variables (`product_name`, `connection_target`, `example_endpoint`, `example_token`), and plural `lines:` for both `target.lines` and `content.lines` in shared-guide code-line transforms.

### `page.yaml`, `toc/`, and release channels

- Configure page status badges in `page.yaml` via `metadata.beta` (`PUBLIC`, `PRIVATE`, `ON REQUEST`, `CONTACT SALES`, `NEAR DEPRECATE`, `DEPRECATED`, or omit/`false`). Never set `beta: BYOC` (`CONFIG_BETA_INVALID`).
- Mount every Git-owned page in `toc/` (unless `page.yaml` sets `unlisted: true`) to avoid `TOC_ORPHAN_PAGE`.
- Never write `type:`, `beta:`, or redundant `key:` fields in `toc/` YAML. `zdoc` infers entry kinds from `page`/`group`/`link`, derives keys automatically, and reads badges from `page.yaml` (writing `type:` fails `TOC_SCHEMA_INVALID`).
- Keep `extra_sidebars` in `index.yaml` to the two-line shorthand (`releasesSidebar: releases.yaml`).
- Confirm the release channel before mounting a new page in `toc/`: omitting `channel` defaults to `current` (publishes to both UAT and Production and triggers a `toc-validate` PR warning). Unless the writer confirmed immediate Production launch, ask before omitting `channel: next`.
- Never hard-delete a live page from `toc/`; follow the two-step `channel: retire-in-next` rollout and add 301 redirects in `deploy/{en,zh-CN}/nginx.conf` only after the page is removed.
- Hand-write `<NextChannel action="include|exclude">` (or `# next-channel-*` code directives) only in live `cloud-docs/` pages and `zh_only`/`manual` Chinese pages. Never hand-write `<NextChannel>` in `shared-docs/` (derived from `lock.yaml`) or `mode: incremental` Chinese pages (mirrored by Translation Bot), never nest it, and never put confidential launches inside it.

### Chinese guides (`zh-CN`)

- Start a translation with `schema_version: 1`, `mode: incremental`, and `en_source` containing either `shared_page` or `cloud_page`. The default input manual is `guides` and the default sync policy is `independent`. New pages inherit only the English `guides` path. If the source has no such target, check the manual and declare `publish` explicitly.
- For a Chinese original, set only `schema_version: 1` and `mode: zh_only` and write `source.md`. Its default path is `tutorials/<page-id>` in `guides`.
- Set navigation in `toc/zh-CN/guides/` by page ID. Mount a pending first translation with `status: hidden` until `source.md` and `.baseline.json` have merged, then remove the hidden status.
- Preserve existing `publish` blocks and historical implicit dual publications. Use explicit `publish` for custom paths or intentional BYOC output. On dual-target pages, keep `<include>` and `<exclude>` blocks for differences between the SaaS and BYOC manuals.
- Never write deprecated `owner` or `feishu_record_id` keys in localized `page.yaml` (review routing uses `.github/CODEOWNERS`).
- On translation PRs (`translate/zh-guides-*`), required `master` CI checks dispatch automatically on PR creation. Preserve `<NextChannel>` pairs, `<UI>` labels, escaped heading anchors (`\{#anchor-id}`), and enforced terminology (`External Collection` / `Managed Collection`, `Partition Key` / `Clustering Key`). Checking confirmation boxes in the PR body auto-retriggers `localized-docs-validate` (~40s).

## Optional local checks before pushing

GitHub Actions runs full validation automatically on every PR. When running checks locally:

```bash
# Cloud-only guides changes
pnpm docs-tooling cloud-docs pr-check --root cloud-docs/guides --base origin/master --head HEAD

# Chinese localized guides changes (--root is required)
pnpm docs-tooling localized-docs pr-check --root localized-docs/zh-CN/guides --base origin/master --head HEAD

# Sidebar navigation (toc/) changes
pnpm docs-tooling toc validate

# Whitespace and conflict markers
git diff --check

# Inside milvus-docs when editing Named blocks (<!-- block: ... -->)
npx --package @zilliz/mdtomd md2md-blocks check site/en
```

Running `cloud-docs pr-check` or `toc validate` locally without `--dev-root` skips cross-manual link and anchor checks against `origin/dev`; GitHub Actions runs the full check with `--dev-root` on every PR.

## Deep-dive handbook pages (load on demand)

Fetch only the 1 or 2 pages matching the active task from **Zilliz Writers' Toolkit** (`https://liyun95.github.io/zilliz-writers-toolkit/`, index at `llms.txt`). If web fetch is unavailable in your environment, inspect live sibling `page.yaml`, `toc/`, `config/guides/`, and `runbook/` files directly in `zilliztech/zdoc`.

| When you need to... | Fetch |
| --- | --- |
| Confirm repo ownership or guide track | `https://liyun95.github.io/zilliz-writers-toolkit/get-started/routing-map.md` |
| Check branch rules, bots, or sync timing | `https://liyun95.github.io/zilliz-writers-toolkit/get-started/branches-and-prs.md` |
| Edit, onboard, promote, or customize a shared guide | `https://liyun95.github.io/zilliz-writers-toolkit/workflows/shared-guides.md` |
| Create or edit a Cloud-only English guide (SaaS/BYOC) | `https://liyun95.github.io/zilliz-writers-toolkit/workflows/cloud-only-guides.md` |
| Review a Chinese translation PR or author a `zh_only` guide | `https://liyun95.github.io/zilliz-writers-toolkit/workflows/chinese-guides.md` |
| Edit `toc/` sidebar structure, groups, or links | `https://liyun95.github.io/zilliz-writers-toolkit/workflows/sidebar-navigation.md` |
| Stage UAT-only content (`channel: next`, `<NextChannel>`) or retire a page | `https://liyun95.github.io/zilliz-writers-toolkit/workflows/release-channels.md` |
| Diagnose a CI failure or error code | `https://liyun95.github.io/zilliz-writers-toolkit/workflows/troubleshooting.md` |
| Check front matter, anchors, product names, or link syntax | `https://liyun95.github.io/zilliz-writers-toolkit/write/markdown-and-links.md` |
| Check MDX component props (`<Procedures>`, `<Supademo>`, `<Admonition>`, etc.) | `https://liyun95.github.io/zilliz-writers-toolkit/write/components-and-embeds.md` |
| Configure `page.yaml`, `metadata.beta`, variables, or code directives | `https://liyun95.github.io/zilliz-writers-toolkit/write/reuse-and-config.md` |
| Prepare screenshots, alt text, or Image Offload Bot assets | `https://liyun95.github.io/zilliz-writers-toolkit/write/images-and-screenshots.md` |

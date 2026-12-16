---
name: zdoc-guides-writer
description: Use when drafting, editing, reviewing, onboarding, or troubleshooting Zilliz Cloud user guides in zilliztech/zdoc or milvus-io/milvus-docs, covering shared-docs/guides, cloud-docs/guides, localized-docs/zh-CN/guides, toc/ sidebar YAML, page.yaml, transforms, MDX components, Image Offload Bot, and Chinese translation PRs.
---

# Zilliz Cloud User Guides Writer

Thin operational router and guardrails for pairing with a technical writer inside `zilliztech/zdoc` and `milvus-io/milvus-docs`. The full reference handbook lives at `https://liyun95.github.io/zilliz-writers-toolkit/` (`/llms.txt` and per-page `/*.md`).

## Route the edit first

| Task | Authoritative location |
| --- | --- |
| Shared Milvus and Cloud content or generic SDK code | `milvus-io/milvus-docs` (`v3.0.x`) → `site/en/userGuide/...` |
| Cloud override or Cloud CLI tab on a shared guide | `zilliztech/zdoc` (`master`) → `shared-docs/guides/pages/<page-id>/` |
| Cloud-only English guide (SaaS and BYOC) | `zilliztech/zdoc` (`master`) → `cloud-docs/guides/pages/<page-id>/` |
| Chinese user guide (translated or `zh_only`, SaaS only) | `zilliztech/zdoc` (`master`) → `localized-docs/zh-CN/guides/pages/<page-id>/` |
| Shared variables and product-name rules | `zilliztech/zdoc` (`master`) → `config/guides/en/` or `config/guides/zh-CN/` |
| Sidebar placement, order, groups, and page channels | `zilliztech/zdoc` (`master`) → `toc/en/guides/` or `toc/zh-CN/guides/` |
| Retired-page 301 redirects (deployed after page removal) | `zilliztech/zdoc` (`master`) → `deploy/en/nginx.conf` or `deploy/zh-CN/nginx.conf` |

Always inspect live repo state before creating or editing files: check a sibling `page.yaml`, `toc/`, and `config/guides/{en,zh-CN}/Variables.json` in `zdoc` rather than guessing names or paths.

## Non-negotiable guardrails

- **Target `master` on a same-repo branch in `zilliztech/zdoc`**: Never target `dev`, and never use a personal fork for new `shared-docs/` pages (`LOCK_FORK_PR`) or image-bearing `cloud-docs/` / `localized-docs/` PRs (`CLOUD_FORK_IMAGE_OFFLOAD_UNSUPPORTED`).
- **Never hand-edit generated or bot-managed files**: `content/`, `generated/`, `i18n/ja-JP/`, `lock.yaml`, and `.baseline.json`.
- **Keep `source.md` front matter minimal**: Only `title`, `description`, and optional `keywords` are allowed (`SOURCE_SHELL_FORBIDDEN` blocks `slug`, `id`, `sidebar_position`, `beta`, `channel`, etc.).
- **Configure status badges in `page.yaml`**: Set `metadata.beta` to `PUBLIC`, `PRIVATE`, `ON REQUEST`, `CONTACT SALES`, `NEAR DEPRECATE`, or `DEPRECATED` (or omit/`false`); never set `beta: BYOC` (`CONFIG_BETA_INVALID`).
- **Mount every Git page in `toc/` and protect unreleased pages**: Omitting `channel` in `toc/` defaults to `current` (publishes to both UAT and Production; `toc-validate` flags new `current` pages with a PR warning). Always add `channel: next` for unreleased pages, never hand-write redundant `key:` fields in `toc/` (keys are auto-derived), use the two-line `extra_sidebars` shorthand (`releasesSidebar: releases.yaml`), and never hard-delete a live page from `toc/` (use the two-step `channel: retire-in-next` rollout).
- **No BYOC on the China site (`docs.zilliz.com.cn`)**: Do not add `guides-byoc` publish targets or BYOC text to Chinese guides; `<include target="saas|paas">` and `<exclude>` are only for dual-target English `cloud-docs/`.
- **No manual `import` lines in `cloud-docs/` or `localized-docs/` `source.md`**: `<Supademo>`, `<Procedures>`, `<Tabs>`, `<TabItem>`, `<Admonition>`, `<DocCardList>`, and `<Grid>` are auto-imported; `<FeatureNote>`, `<UI>`, `<CloudRegions>`, `<CloudFeatures>`, `<RegionIps>`, `<FeatureCardGrid>`, `<FeatureCard>`, `<NextChannel>`, `<details>`, and `mermaid` are globally registered.
- **Zero static region or IP tables**: Always use `<CloudRegions>`, `<CloudFeatures>`, or `<RegionIps>`.
- **Zero `feishu.cn` links or untrusted external image hosts**: CI blocks `feishu.cn` links and `CLOUD_UNTRUSTED_IMAGE_URL`. Paste local screenshots into `./assets/` so the Image Offload Bot uploads to S3 (EN) or Aliyun OSS (ZH). Initial `CLOUD_LOCAL_IMAGE_FORBIDDEN` fails intentionally until offload completes (1 to 2 minutes).
- **Zero deprecated keys in localized `page.yaml`**: Never write `owner` or `feishu_record_id` (routing uses `.github/CODEOWNERS`).
- **Use exact variable and transform syntax**: Shared variables use `{{var.<key>}}` (`product_name`, `connection_target`, `example_endpoint`, `example_token`). Shared guide code-line transforms use plural `lines:` for both `target.lines` and `content.lines`.
- **`<Procedures>` child contract**: Direct child must be a single ordered list (`1. ...`), blank lines right inside the tags, step bodies indented by 4 spaces.
- **`<NextChannel>` scope and security**: Hand-write `<NextChannel action="include|exclude">` (or `# next-channel-*` code directives) only in live Cloud-only English pages and `zh_only`/`manual` Chinese pages. Never hand-write `<NextChannel>` in `shared-docs/` (generated from `lock.yaml`) or `mode: incremental` Chinese pages (mirrored by Translation Bot). Never nest `<NextChannel>` or put confidential launches inside it.
- **Chinese translation PRs (`translate/zh-guides-*`)**: All required `master` CI checks dispatch automatically on PR creation (no `Approve and run` needed). Preserve `<NextChannel>` pairs, `<UI>` labels, `{#anchors}`, and enforced terminology (`External Collection` / `Managed Collection`, `Partition Key` / `Clustering Key`). Checking confirmation boxes in the PR body auto-retriggers `localized-docs-validate` (~40s).

## Optional local checks before pushing

GitHub Actions validates every PR automatically. When running checks locally:

```bash
# Cloud-only guides changes
pnpm docs-tooling cloud-docs pr-check --base origin/master --head HEAD

# Chinese localized guides changes
pnpm docs-tooling localized-docs pr-check --base origin/master --head HEAD

# Sidebar navigation (toc/) changes
pnpm docs-tooling toc validate

# Whitespace and conflict markers
git diff --check

# Inside milvus-docs when editing Named blocks (<!-- block: ... -->)
npx md2md-blocks check
```

If `git push` fails with `non-fast-forward` after the Image Offload Bot or Lock Bot pushed to your PR branch, run `git pull --rebase` and push again.

## Deep-dive handbook pages (load on demand)

When you need full templates, component props, screenshot specs, or error fixes, read the matching Markdown page from **Zilliz Writers' Toolkit** (`https://liyun95.github.io/zilliz-writers-toolkit/`):

- Full handbook index (`llms.txt`): `https://liyun95.github.io/zilliz-writers-toolkit/llms.txt`
- Docs architecture and routing map: `https://liyun95.github.io/zilliz-writers-toolkit/get-started/routing-map.md`
- Branches, PRs, and automation: `https://liyun95.github.io/zilliz-writers-toolkit/get-started/branches-and-prs.md`
- Work with AI agents: `https://liyun95.github.io/zilliz-writers-toolkit/get-started/ai-agents.md`
- Shared user guides, promotion, and variants: `https://liyun95.github.io/zilliz-writers-toolkit/workflows/shared-guides.md`
- Cloud-only user guides: `https://liyun95.github.io/zilliz-writers-toolkit/workflows/cloud-only-guides.md`
- Chinese user guides (zh-CN): `https://liyun95.github.io/zilliz-writers-toolkit/workflows/chinese-guides.md`
- Sidebar navigation (`toc/`): `https://liyun95.github.io/zilliz-writers-toolkit/workflows/sidebar-navigation.md`
- Release channels and retirement: `https://liyun95.github.io/zilliz-writers-toolkit/workflows/release-channels.md`
- Error codes and troubleshooting: `https://liyun95.github.io/zilliz-writers-toolkit/workflows/troubleshooting.md`
- Markdown, front matter, and links: `https://liyun95.github.io/zilliz-writers-toolkit/write/markdown-and-links.md`
- Components and embeds: `https://liyun95.github.io/zilliz-writers-toolkit/write/components-and-embeds.md`
- Reuse, variables, and `page.yaml`: `https://liyun95.github.io/zilliz-writers-toolkit/write/reuse-and-config.md`
- Images and screenshots: `https://liyun95.github.io/zilliz-writers-toolkit/write/images-and-screenshots.md`

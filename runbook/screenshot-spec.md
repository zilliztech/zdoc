# Screenshot and illustration spec

How UI screenshots and illustrations embedded in the docs are captured, processed, and
refreshed. The docs embed ~2,282 image references (~855 unique PNGs) across ~743 pages; about
56% of unique images are Zilliz console screenshots and another 9% are third-party console
screenshots. This page fixes the capture and consistency rules for the re-shoot campaign
(console IA generation G4) and for any new illustration work.

See [README.md](../README.md) for the runbook index.

## Why the rules look like this

Presentation of every doc image is centralized in `packages/docs-ui`
(`MDXComponents/Img.tsx` + `Img.module.css`, plus `.theme-doc-markdown img` in
`apps/docs/src/css/custom.css`): 10px radius, a 1px hairline stroke, `#f4f4f6` backdrop,
blur-up reveal, and click-to-zoom are added by the site. Captures therefore carry **content
only** — any border, shadow, or radius baked into the PNG doubles with the site stroke.

Font-size consistency is a scaling-coefficient problem, not an aesthetics problem. Images
render at `max-width: 100%` of the 68rem (1088px) prose column. Mixing capture widths makes
full shots downscale while partial shots upscale (a 600px modal captured from a 1280px
viewport and displayed at 1088px grows its fonts ~1.8× while a full shot shrinks ~0.85×).
The fix is to make **every image share one scale factor**:

1. Capture full and partial shots from the **same viewport width**.
2. Composite every image onto a **uniform canvas** whose width equals the capture viewport
   (× device scale), partial content anchored **top-left**, white background, canvas height
   hugging the content.
3. Display applies one uniform scale to all images on the page, so UI fonts render at the
   same size everywhere (1.0× with a 1088px viewport, a uniform 0.85× with 1280px — both
   consistent; the forbidden state is a mix).

## Capture configuration

| Setting | Value |
| --- | --- |
| Capture device | headless Playwright Chromium (`deviceScaleFactor: 2`) |
| Viewport | smallest width with **zero layout artifacts** for that scenario; default 1280×720, probe per scenario (see QA guards) |
| Zoom / mode | 100% browser zoom, light mode, default fonts |
| Element shots | Playwright `locator.screenshot()` (atomic bounds+capture), never measure-then-crop |
| Locale | en captures on the international console; zh captures on the CN console; ja mirrors en |

The ZCode in-app browser (IAB) is for walkthroughs and QA previews only: its screenshots are
1x (`devicePixelRatio: 1`, no scale capability) and its `screenshot({clip})` is
viewport-region-only, so it cannot replace the Playwright capture device.

## Full-page shots

- Viewport screenshot (not fullPage) — the console chrome plus the state under discussion.
- Before shooting: neutralize the cursor (hover tooltips stick in the frame), dismiss
  tooltips/toasts/dialogs, wait for skeletons and animations to settle (double
  requestAnimationFrame), and verify via DOM that no `tooltip`/`dialog`/notification region
  has content.

## Partial shots

Five rules:

1. Element-exact bounds via `locator.screenshot()`; never hand-crop from a full shot.
2. No padding, no baked shadow/radius/stroke — the site adds them.
3. Opaque white background; no transparency.
4. Capture at device scale 2; output width = element CSS width × 2.
5. When one step needs "full + partial", both come from the same settled page state in the
   same pass.

## Uniform canvas post-processing

- Canvas width = capture viewport width × device scale (2560 for a 1280 viewport at 2x);
  white background; paste partial content at (0, 0) — top-left anchored, so the left edge
  aligns with the prose column and full shots (already full-width) need no special case.
- Canvas height = content height; never normalize height.
- The docs pipeline uploads from the Feishu source via the image bed
  (`IMAGE_BED_URL`, see `packages/docs-tooling/src/lark/larkDocWriter.js`) — replace images
  in the Feishu source document; never hand-edit bucket URLs in the repo.

## Content hygiene

- **Nothing in the frame may reveal the environment or source.** Decide the full generic-name
  set BEFORE capture — the pinning list is a precondition of the shoot, not an improvisation.
  Any string that leaks internal naming conventions (`cpz_*`, `qtp-*`), real resource IDs
  (`in0x-…`, `proj-…`, `org-…`), UAT markers (`-uat3`, `vectordb-uat3.`), or real person
  names/emails must be rewritten in the rendered page before the shutter.
- Pin identities by applying the identity pinner to the rendered page. Two layers:
  - **exact map** — real string → generic name;
  - **pattern rules** — regex for ID-shaped and domain-shaped leaks
    (`in0x-[0-9a-f]+` → plausible fake ID, `vectordb-uat3.` → production-form domain,
    internal emails → `demouser@zilliz.com`). Fake replacements deliberately contain
    non-hex/non-matching characters so they do not match their own survivor patterns.
- Generic-name conventions (extend per resource type, never leave a real name in frame):

  | Resource | Pinned name |
  | --- | --- |
  | Organization | `zilliz-org` |
  | Project | `zilliz-proj` |
  | Serving cluster (the demo one) | `Dedicated-02`; sibling clusters `Dedicated-NN` |
  | Lake-search cluster | `Lake-search-02` |
  | Cluster ID | `in0N-dedicated000002` (plausible fake, breaks its own pattern) |
  | Collections/databases | semantic demo names (`products`) or `collection-01` |
  | Users/emails | `demouser@zilliz.com` internal, `user@example.com` external |
  | API keys / backups / jobs / migrations | `key-01` / `backup-01` / `job-01` / `migration-01` |
  | Buckets / VPC / peering | `bucket-demo` / `vpc-demo` / `peering-demo` |
  | Endpoint host | production-form domain, UAT markers stripped |
  | Region chips, product terms (roles, Enterprise badge) | keep — product semantics, not environment leaks |

- The pinner is a page-context function at `.zcode/scripts/capture-identity-pinner.js`
  (not committed): it walks text nodes plus `title`/`aria-label`/`placeholder`/`alt`
  attributes and `document.title`, and re-applies through a MutationObserver so React
  re-renders cannot revert names between navigation and shutter. After pinning, assert zero
  survivors (`identitySurvivors` checks both exact keys and patterns) before the shutter;
  `page.reload()` restores reality. Mappings are curated per environment (UAT3 and CN
  differ); new resource shapes discovered mid-shoot extend the map, and the survivor gate
  catches anything the map missed.
- What cannot be pinned — keys, billing figures — gets a 100%-opaque solid block; never blur
  or mosaic. Prefer scratch/demo projects whose real values are already neutral.
- No explanatory text inside PNGs; repeat it as body text or the alt text.
- Diagrams (architecture/flow) are exempt from capture rules but inherit the
  no-baked-frame and canvas rules when they contain console thumbnails.

## Accessibility

- `alt` is mandatory: describe function in context, under 155 characters, no leading
  "Screenshot of"; purely decorative shots get `alt=""`. Alt language matches the page.

## QA guards

- **Truncation probe** before each scenario: assert no visible text truncation
  (`scrollWidth > clientWidth`) or overlapping boxes at the chosen viewport. If artifacts
  appear, step the viewport up (e.g. 1088 → 1280) for that scenario's **entire set** — the
  scale factor must stay uniform within a set. (Verified example: the G4 quick-start
  3-column card truncates "Create Compute Cluster" at 1088px.)
- Dimension asserts: full shots are exactly viewport×2; canvas width = viewport×2; no 1x
  output in the set.
- Contact-sheet review: tile the batch into labeled grids and review visually before
  publishing (the method used for the 2026-11-30 inventory).
- Atomic capture: bounds measurement and screenshot must happen in the same pass; reusing a
  rect from an earlier pass drifts (observed ~4px shift between passes).

## Refresh triggers

- Zilliz console IA change (next generation, e.g. G4 reaching production) → re-shoot all
  affected console screenshots; pair with the Supademo re-record campaign (fixed 1280×720
  recording discipline is its own canvas rule).
- Third-party console screenshots (marketplace, cloud vendor consoles): refresh
  opportunistically when the vendor changes their UI; never block on them.
- Diagrams: refresh only when the architecture they describe changes.

## Supademo embed hygiene

- Embed ids published to MDX must be bare Supademo ids: no `?utm_source=...` or any other
  query string. The Supademo add-on record in Feishu sometimes carries tracking params when
  the id was copied from a shared (personalized) link instead of the dashboard.
- `larkDocWriter.__supademo` strips everything from the first `?`/`&` (and any whole-share
  URL prefix), so a dirty id in Feishu renders as the bare id from the next regeneration on.
  Two layers to keep apart when auditing (2026-12-03):
  - **Feishu source**: 36 dirty add-on blocks across 21 docs — all cleaned at the source, so
    Fetch no longer regurgitates dirty ids.
  - **Checked-in MDX**: 93 dirty tags across 54 pages (en 32 / zh-CN 29 / ja-JP 32) were
    baked in by earlier Fetch runs; they remain until each page regenerates — en on the next
    Fetch, zh-CN on its Fetch, ja-JP following en in the build. Do not hand-edit these
    `content/`/`i18n/` files on master; the writer-side strip makes every regeneration emit
    bare ids.
- When adding or re-recording demos, copy the id from the Supademo dashboard, never from a
  shared link — share links append `?utm_source=link`.

## Pilot-verified pitfalls (2026-11-30, G4 quick-start on UAT)

| Pitfall | Symptom | Rule that prevents it |
| --- | --- | --- |
| IAB captures are 1x | 1088px PNG instead of 2176px | headless Playwright `deviceScaleFactor: 2` |
| Stuck hover tooltip | black tooltip covering the page title | neutralize cursor + DOM check for tooltip/dialog before shooting |
| Real identifiers in frame | org name, user email, `vectordb-uat3` endpoint | identity pinning (org `zilliz-org`, project `zilliz-proj`, `Dedicated-02`, `Lake-search-02`) + solid-block redaction |
| Text truncation at narrow viewport | button label "Create Compute Cl…" at 1088 | truncation probe; step viewport up for the whole set |
| Element wider than viewport | code block 1123px wide at 1088 viewport | `locator.screenshot()` (handles any element), not viewport clip |
| Rect reuse across passes | 4px shift, 61% pixel diff between crop and clip | atomic bounds+capture in one pass |
| Mixed scale factors | full shot fonts 0.85× while partials 1.8× | uniform viewport + uniform canvas for the set |

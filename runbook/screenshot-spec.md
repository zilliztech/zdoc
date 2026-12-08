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

## Document structure conventions

One image shows exactly one UI state. Multi-state figures are split across the document
structure instead of stacked into a single composite PNG (2026-12-04 ruling; existing
composites are split when they are next touched):

1. **Section image** — the primary state (list, empty state, entry point) sits between the
   section heading (or its notes) and the procedure steps. Expand the sidebar group that
   contains the target page so the navigation path the prose describes is visible in frame
   (e.g. `Security` expanded with `Cluster IP Allowlist` active on the allowlist page).
2. **Step image** — a secondary state (dialog, wizard page) that a specific step produces is
   a child image block indented under that ordered-list step, after the step text and before
   any following child sentence/table (e.g. before a "The following table describes the
   fields." paragraph). Feishu ordered-list items accept child blocks via the children API;
   insert at an explicit index to land the image before a given child.

## Uniform canvas post-processing

- Canvas width = capture viewport width × device scale (2560 for a 1280 viewport at 2x);
  white background; paste partial content at (0, 0) — top-left anchored, so the left edge
  aligns with the prose column and full shots (already full-width) need no special case.
- Canvas height = content height; never normalize height.
- The docs pipeline uploads from the Feishu source via the image bed
  (`IMAGE_BED_URL`, see `packages/docs-tooling/src/lark/larkDocWriter.js`) — replace images
  in the Feishu source document; never hand-edit bucket URLs in the repo.

## Feishu source swap rules

Images are replaced in the Feishu source document through the docx block API (never by
hand-editing bucket URLs in the repo). Rules verified in the 2026-12-04 EN P1 pilot:

- **Final image first, caption last.** Swapping a block's image invalidates any caption
  written for the previous version; captions are written only after the image reaches its
  final capture.
- **Every `replace_image` payload carries explicit `width` and `height`.** On an existing
  block the API keeps the previously stored dimensions and caption when the payload changes
  only the token — a token-only swap left the old 2560×2052 dimensions on a 2560×1440
  replacement. `caption: {content: ""}` clears a caption (the writer falls back to the
  token for an empty caption).
- **New image blocks use the two-pass placeholder flow.** Create an empty-token image block
  at the target position, then upload media against it only after Feishu's media index has
  synced (minutes; the window grows with document size — earlier uploads fail with
  "parent node not exist"), then `replace_image`. Run create and finish as separate passes
  with long retry, not one process.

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
- On Feishu-sourced docs the image-block caption **is** the published `alt` and `title`, and
  its slugified content becomes the published object key (file name) on the image bed
  (`larkDocWriter.__image` reads `image.caption.content` for all three). Consequences:
  - Caption slugs must be unique across the site; the image bed is one flat namespace and a
    colliding slug overwrites the existing object (safe only when the removed block was the
    only referencer, e.g. a deleted Figma embed).
  - Captions are written after the final image lands (see Feishu source swap rules), in the
    page language, with the same ≤155-character functional phrasing as alt.
  - A caption write bumps the document revision, so images and their alt text land in the
    same Fetch run — there is no "new image, stale alt" intermediate state.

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

## Supademo step refresh

Replacing a step's screenshot is not a media swap. A Supademo step is **media + hotspot
geometry (`x`/`y` percentages, plus `size` for `Area`) + copy + chapter ownership**.
`Replace image` in the editor and `replace_steps_media` in the API deliberately keep the
old hotspots and text, so a replacement that does not re-author the other three fields
ships misaligned hotspots, stale copy, or a lost cover/back cover.

### Coordinates and framing

- Hotspot `x`/`y` are percentages of the rendered step image (0–100), not pixels. Replacing
  the image does not remap them.
- Keep the replacement on the capture contract: 1280×720 viewport, DSF 2, 2560×1440 output,
  the same scroll position and chrome as the rest of the demo. A different crop, scroll
  offset, or aspect ratio moves every target inside the percentage frame.
- `mediaFitMode: Cover` crops to the player aspect ratio; mixing aspect ratios shifts
  targets twice (crop plus percentage). Keep 16:9, or switch to `Contain` and recompute
  against the full image.
- The `htmlValue` returned by the API is the recorder's DOM snapshot from the original
  recording. It is not a positioning input; do not use it to place a hotspot on a re-shoot.

### Refresh procedure

1. **Snapshot** — read the demo with steps, hotspots, and chapters included. Record step
   count, media URL/dimensions, hotspot coordinates, and whether the first/last steps are
   chapters.
2. **Map** — build one row per old step: `keep` / `replace` / `split` / `merge` / `delete`,
   with the new capture, the single action it shows, the new copy, and the target element.
3. **Capture** — one UI state per image, per the capture rules above. Never bake a
   multi-state composite; a composite is split across steps (or across the section/step
   images in the doc).
4. **Restructure before media** — split/merge/delete/reorder steps first (`copy_steps`,
   `delete_steps`, `reorder_steps`), then replace media (`replace_steps_media`). Splitting
   after a media swap makes you redo the geometry twice.
5. **Replace media** — `replace_steps_media` for a batch in one demo; image and video steps
   can be mixed. Video replacement duplicates the video project and its timeline hotspots;
   image replacement clears the video fields and keeps regular hotspots.
6. **Re-author hotspots** — `update_hotspots` per step: recompute `x`/`y` from the target's
   bounds in the new image, set `size` for `Area`, and rewrite the text. `create_hotspots`
   for a target that has no hotspot yet; `delete_hotspots` for ones that do not belong to
   the step. Do not duplicate a hotspot set across steps.
7. **Chapters** — the cover and back cover are chapter steps (`chapter.type: Link`), not
   demo settings, and they have no media. If either is missing, create it with
   `create_steps` and `chapterType: "Link"`: cover at position 1, back cover appended (omit
   position), each with heading, description, and button. Keep the demo family's look
   (cover `Dark`/`Left`, back cover `Dark`/`Center`, CTA to the console or docs). Never
   target a chapter step with an image replacement, and never delete the cover/back-cover
   steps during a refresh.
8. **Verify, then publish** — export every step image, overlay the hotspot coordinates into
   a contact sheet, and check each point/area against its target. Confirm the step count
   equals the number of states, every step has media or a chapter, every hotspot is within
   0–100, copy matches the new labels, and cover/back cover exist. Publish only after this
   gate.

### One image, several steps

A single screenshot can legitimately back several consecutive steps when it contains
several targets. Model it as N steps sharing the image, not one step with N hotspots:

1. Count the actions the frame teaches: N.
2. Keep the first step as the base; duplicate it N−1 times within the same demo
   (`copy_steps` with `stepIds`; copies are appended), then move the copies into position.
   Cross-demo copy imports every step and is not a split tool.
3. Point every copy at its own capture if the new screenshots were split per state;
   otherwise keep the shared image.
4. Re-read the demo for the new step and hotspot ids, then set one action's geometry and
   copy per copy; delete the inherited hotspots that do not belong to that step.
5. Verify N steps, one primary hotspot per step, no empty media step.

Reference pattern: the Create Project demo (`cmhivxhnz5zctfatifx1jw34l`) steps 3–6 share
one 2560×1440 image with four hotspots on Name, Description, Region, and Create Project.

### Do not

- Create a new demo or change its id to refresh it. Docs embed by id; in-place is the
  contract for the G4 campaign.
- Replace media without re-checking every hotspot and every piece of copy.
- Collapse a multi-state screenshot into one step.
- Drop the cover/back-cover chapter steps.
- Mix aspect ratios under `Cover`.
- Copy a demo id from a share link (`?utm_source=link`; see embed hygiene above).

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

## Pilot-verified pitfalls (2026-12-04, EN P1 console re-shoot on UAT3)

| Pitfall | Symptom | Rule that prevents it |
| --- | --- | --- |
| Hydration-swallowed clicks | `+ User` / `+ IP Address` ignore every click for seconds after load, with no error (real users included) | full pointer sequence (move → down → up) with retries before diagnosing anything; never call a product bug from one failed click |
| Stale image metadata after swap | token-only `replace_image` keeps the previous block's dimensions/caption | explicit `width`/`height` (and `caption`) on every swap |
| Placeholder media-index lag | `upload_all` against a fresh placeholder fails "parent node not exist" for minutes on large documents | two-pass placeholder flow; the finish pass carries the long retry budget |
| Session ownership | console auth lives in localStorage — clearing site storage or an ephemeral context kills the login | one persistent-context browser owns the session; headed→headless on the same profile preserves it |
| Positional argv in shared scripts | a literal flag was parsed as the cluster id and landed in the capture URL | pattern-match arguments (`argv.find(...)`) instead of fixed indices |

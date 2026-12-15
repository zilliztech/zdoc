// @vitest-environment node
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { findForbiddenImageFiles, validateMarkdownImages } from '../core/images.ts'
import { collectPageAnchors, prepareMdxHeadingMarkdown, validateInternalLinks } from '../core/links.ts'
import type { ZdocSiteIndex } from '../core/types.ts'
import { verifyImageUrlsReachable } from '../adapters/image-reachability.ts'
import { buildZdocSiteIndex } from '../adapters/zdoc-site-index.ts'

describe('cloud-docs internal links and image governance', () => {
  const siteIndex: ZdocSiteIndex = {
    routes: new Map([
      ['/docs/sibling-page', { route: '/docs/sibling-page', anchors: new Set(['target-sec']) }],
      ['/docs/byoc/sibling-page', { route: '/docs/byoc/sibling-page', anchors: new Set(['target-sec']) }],
      ['/reference/api/restful/v2/create-collection', { route: '/reference/api/restful/v2/create-collection', anchors: null }],
    ]),
    redirects: new Map([['/docs/legacy-alias', '/docs/sibling-page']]),
  }

  it('resolves extensionless relative links, /docs routes, redirects, and valid intra/cross-page anchors', () => {
    const markdown = `# Main Page

## Overview {#custom-overview}

See [Overview](#custom-overview), [Sibling](./sibling-page#target-sec), [Redirect](/docs/legacy-alias#target-sec), and [Ref](/reference/api/restful/v2/create-collection).
`
    expect(
      validateInternalLinks({
        markdown,
        manual: 'guides',
        pageId: 'sample-guide',
        siteIndex,
      }),
    ).toEqual([])
  })

  it('rejects broken routes, broken intra-page anchors, broken cross-page anchors, and unsafe schemes with CLOUD_BROKEN_LINK', () => {
    const markdown = `# Main Page

- [Missing doc](./does-not-exist)
- [Bad intra](#nonexistent)
- [Bad cross](./sibling-page#missing-anchor)
- [Unsafe](javascript:alert(1))
`
    const errors = validateInternalLinks({
      markdown,
      manual: 'guides',
      pageId: 'sample-guide',
      siteIndex,
    })
    expect(errors).toHaveLength(4)
    for (const err of errors) {
      expect(err.code).toBe('CLOUD_BROKEN_LINK')
    }
  })

  it('rejects local markdown/HTML images and binary files with CLOUD_LOCAL_IMAGE_FORBIDDEN while ignoring fenced and inline code', () => {
    const md = `# Images

\`\`\`markdown
![Ignored in fence](./local-ignored.png)
<img src="./ignored.jpg" />
\`\`\`

Inline \`![ignored](./inline.png)\` is ignored too.

![Real local](./diagram.png)
<img src="/static/photo.webp" alt="bad" />
`
    const result = validateMarkdownImages(md, { site: 'en' })
    expect(result.errors).toHaveLength(2)
    expect(result.errors.map(e => e.code)).toEqual([
      'CLOUD_LOCAL_IMAGE_FORBIDDEN',
      'CLOUD_LOCAL_IMAGE_FORBIDDEN',
    ])

    const binaryErrors = findForbiddenImageFiles(['page.yaml', 'source.md', 'assets/screenshot.png'])
    expect(binaryErrors).toHaveLength(1)
    expect(binaryErrors[0].code).toBe('CLOUD_LOCAL_IMAGE_FORBIDDEN')
  })

  it('enforces HTTPS and site image-bed domain allowlist with CLOUD_UNTRUSTED_IMAGE_URL', () => {
    const md = `# Remote images

![Valid EN](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef.png)
![Insecure HTTP](http://zdoc-images.s3.us-west-2.amazonaws.com/shared/foo.png)
![Untrusted host](https://evil.example.com/pic.png)
`
    const enResult = validateMarkdownImages(md, { site: 'en' })
    expect(enResult.urls).toEqual([
      'https://zdoc-images.s3.us-west-2.amazonaws.com/shared/0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef.png',
    ])
    expect(enResult.errors.map(e => e.code)).toEqual([
      'CLOUD_UNTRUSTED_IMAGE_URL',
      'CLOUD_UNTRUSTED_IMAGE_URL',
    ])

    const zhS3 = validateMarkdownImages(
      '![AWS S3](https://my-bucket.s3.us-west-2.amazonaws.com/shared/abc.png)',
      {
        site: 'zh-CN',
        allowedOrigins: ['https://my-bucket.s3.us-west-2.amazonaws.com'],
      },
    )
    expect(zhS3.errors).toHaveLength(1)
    expect(zhS3.errors[0].code).toBe('CLOUD_UNTRUSTED_IMAGE_URL')
  })

  it('checks concurrent HEAD reachability and fails non-200 or non-image content types with CLOUD_IMAGE_UNREACHABLE', async () => {
    const result = await verifyImageUrlsReachable(
      [
        'https://assets.zilliz.com/shared/ok.png',
        'https://assets.zilliz.com/shared/not-found.png',
        'https://assets.zilliz.com/shared/html-page.png',
      ],
      async url => {
        const str = String(url)
        if (str.endsWith('ok.png')) {
          return { ok: true, status: 200, headers: { get: () => 'image/png' } }
        }
        if (str.endsWith('not-found.png')) {
          return { ok: false, status: 404, headers: { get: () => 'text/plain' } }
        }
        return { ok: true, status: 200, headers: { get: () => 'text/html; charset=utf-8' } }
      },
    )
    expect(result.ok).toBe(false)
    expect(result.errors).toHaveLength(2)
    expect(result.errors.every(e => e.code === 'CLOUD_IMAGE_UNREACHABLE')).toBe(true)
  })

  it('builds a real site index from content directories including front-matter slugs', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'cloud-site-index-'))
    try {
      mkdirSync(join(tempDir, 'content/en/guides/security'), { recursive: true })
      writeFileSync(
        join(tempDir, 'content/en/guides/security/rbac.md'),
        `---
title: RBAC
slug: /rbac
---

# RBAC

## Roles
`,
      )
      const built = await buildZdocSiteIndex({
        devRoot: tempDir,
        includeSharedDocs: false,
      })
      expect(built.routes.has('/docs/rbac')).toBe(true)
      expect(built.routes.get('/docs/rbac')?.anchors?.has('roles')).toBe(true)
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it('extracts 8-space indented headings inside <Grid><div> while ignoring headings inside fenced code blocks and comments', () => {
    const releaseNoteMdx = `---
title: "December 2026 Release Notes | Cloud"
slug: /release-notes-2612
displayed_sidebar: releasesSidebar
---

# December 2026 Release Notes

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026-12-07**

    </div>

    <div>

        ## Manage Service Accounts\\{#manage-service-accounts}

        See [plain section](#heading-without-explicit-id).

        ## Heading Without Explicit Id

        ## Custom Alias Title{#custom-alias-anchor}

        Release highlight \u{1F680} with a non-BMP character before code blocks.

        \`\`\`markdown
        ## Indented Backtick Fenced Heading{#fenced-backtick-id}
        \`\`\`

\`\`\`markdown
        ## Unindented Backtick Fenced Heading{#unindented-fenced-id}
\`\`\`

        ~~~markdown
        ## Indented Tilde Fenced Heading{#fenced-tilde-id}
        ~~~

        <!--
        ## Commented HTML Heading{#html-comment-id}
        -->

        {/*
        ## Commented MDX Heading{#mdx-comment-id}
        */}

    </div>

</Grid>
`
    const anchors = collectPageAnchors(releaseNoteMdx)
    expect(anchors.has('manage-service-accounts')).toBe(true)
    expect(anchors.has('heading-without-explicit-id')).toBe(true)
    expect(anchors.has('custom-alias-anchor')).toBe(true)
    expect(anchors.has('fenced-backtick-id')).toBe(false)
    expect(anchors.has('unindented-fenced-id')).toBe(false)
    expect(anchors.has('fenced-tilde-id')).toBe(false)
    expect(anchors.has('html-comment-id')).toBe(false)
    expect(anchors.has('mdx-comment-id')).toBe(false)

    // Cross-page anchor validation from changelogs -> ./release-notes-2612#...
    const releaseIndex: ZdocSiteIndex = {
      routes: new Map([['/docs/release-notes-2612', { route: '/docs/release-notes-2612', anchors }]]),
    }
    expect(
      validateInternalLinks({
        markdown: `# Changelogs

- [Service Accounts](./release-notes-2612#manage-service-accounts)
- [Plain](./release-notes-2612#heading-without-explicit-id)
- [Custom](./release-notes-2612#custom-alias-anchor)
`,
        manual: 'guides',
        pageId: 'changelogs',
        siteIndex: releaseIndex,
      }),
    ).toEqual([])

    const fencedLinkErrors = validateInternalLinks({
      markdown: `# Changelogs

- [Bad Backtick](./release-notes-2612#fenced-backtick-id)
- [Bad Tilde](./release-notes-2612#fenced-tilde-id)
`,
      manual: 'guides',
      pageId: 'changelogs',
      siteIndex: releaseIndex,
    })
    expect(fencedLinkErrors).toHaveLength(2)
    expect(fencedLinkErrors.every(e => e.code === 'CLOUD_BROKEN_LINK')).toBe(true)
  })

  it('ignores masked comment/HTML prefixes before ## and preserves headings after JSX expressions, <pre> fences, and indented blockquotes', () => {
    const trickyMdx = `---
title: "Edge Cases"
slug: /edge-cases
---

# Edge Cases

<!-- note --> ## Not a Heading HTML

{/* note */} ## Not a Heading MDX

<code>x</code> ## Not a Heading Code

<!--
multiline
-->## Not a Heading Multiline Close

{/* spaced */ }

## After Spaced MDX Comment

<Admonition type="note" title={/* c */ "Note"}>

## Inside Admonition With Comment Prop

</Admonition>

<Component title="{/*" />

## After Attr Comment Opener

<pre>
\`\`\`js
## Fake Heading Inside Pre Fence
</pre>

## After Pre With Backticks

\`\`\`html
<pre>
\`\`\`

## After Fenced Unclosed Pre

        > ## Quoted Indented Heading

        > \`\`\`markdown
        > ## Fake Heading Inside Quoted Fence
        > \`\`\`
`
    const anchors = collectPageAnchors(trickyMdx)

    // Masked prefixes must NEVER turn into phantom headings
    expect(anchors.has('not-a-heading-html')).toBe(false)
    expect(anchors.has('not-a-heading-mdx')).toBe(false)
    expect(anchors.has('not-a-heading-code')).toBe(false)
    expect(anchors.has('not-a-heading-multiline-close')).toBe(false)
    expect(anchors.has('fake-heading-inside-pre-fence')).toBe(false)
    expect(anchors.has('fake-heading-inside-quoted-fence')).toBe(false)

    // Real headings after valid MDX constructs and indented blockquote headings MUST be preserved
    expect(anchors.has('after-spaced-mdx-comment')).toBe(true)
    expect(anchors.has('inside-admonition-with-comment-prop')).toBe(true)
    expect(anchors.has('after-attr-comment-opener')).toBe(true)
    expect(anchors.has('after-pre-with-backticks')).toBe(true)
    expect(anchors.has('after-fenced-unclosed-pre')).toBe(true)
    expect(anchors.has('quoted-indented-heading')).toBe(true)
  })

  it('preserves headings after inline triple-backticks, JSX expression <pre> strings, and thematic rules, while masking unclosed MDX comments and unclosed JSX-indented fences', () => {
    const inlineTripleBackticksMdx = `# Title

\`\`\`foo\`\`\`

## After Inline Triple Backticks

<Demo label={flag ? "<pre>" : "ok"} />

## After JSX Expr Pre String
`
    const anchors = collectPageAnchors(inlineTripleBackticksMdx)
    expect(anchors.has('after-inline-triple-backticks')).toBe(true)
    expect(anchors.has('after-jsx-expr-pre-string')).toBe(true)

    const betweenRulesBody = `---

## Between Rules

---
`
    const preparedWithoutFmStrip = prepareMdxHeadingMarkdown(betweenRulesBody, { stripFrontMatter: false })
    expect(preparedWithoutFmStrip).toContain('## Between Rules')

    const unclosedCommentMdx = `# Title

## Before Unclosed Comment

{/* unclosed comment
## Fake After Unclosed Comment
`
    const unclosedCommentAnchors = collectPageAnchors(unclosedCommentMdx)
    expect(unclosedCommentAnchors.has('before-unclosed-comment')).toBe(true)
    expect(unclosedCommentAnchors.has('fake-after-unclosed-comment')).toBe(false)

    const unclosedJsxFenceMdx = `# Title

<Grid>
  <div>
    \`\`\`md
    ## Fake Inside Unclosed JSX Fence
`
    const unclosedJsxFenceAnchors = collectPageAnchors(unclosedJsxFenceMdx)
    expect(unclosedJsxFenceAnchors.has('fake-inside-unclosed-jsx-fence')).toBe(false)
  })
})

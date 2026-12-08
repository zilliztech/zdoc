// @vitest-environment node
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { findForbiddenImageFiles, validateMarkdownImages } from '../core/images.ts'
import { validateInternalLinks } from '../core/links.ts'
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
})

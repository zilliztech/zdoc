// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  extractLocalImageOccurrences,
  formatOffloadSummaryMarkdown,
  isOffloadImagePath,
  isOffloadMarkdownPath,
  planImageOffload,
  resolveLocalImageRepoPath,
  rewriteMarkdownImageUrls,
  siteForOffloadPath,
} from '../core/image-offload.ts'

describe('cloud-docs pure image offload core', () => {
  it('routes cloud-docs and en fragments to en (S3) and localized-docs and zh-CN fragments to zh-CN (OSS)', () => {
    expect(siteForOffloadPath('cloud-docs/guides/pages/sample/source.md')).toBe('en')
    expect(siteForOffloadPath('config/guides/en/fragments/prereq.md')).toBe('en')
    expect(siteForOffloadPath('localized-docs/zh-CN/guides/pages/sample/source.md')).toBe('zh-CN')
    expect(siteForOffloadPath('config/guides/zh-CN/fragments/prereq.md')).toBe('zh-CN')
    expect(siteForOffloadPath('shared-docs/guides/pages/sample/source.md')).toBeNull()

    expect(isOffloadMarkdownPath('cloud-docs/guides/pages/sample/source.md')).toBe(true)
    expect(isOffloadMarkdownPath('cloud-docs/guides/pages/sample/page.yaml')).toBe(false)
    expect(isOffloadImagePath('cloud-docs/guides/pages/sample/assets/shot.png')).toBe(true)
    expect(isOffloadImagePath('config/guides/zh-CN/fragments/assets/shot.webp')).toBe(true)
    expect(isOffloadImagePath('README.png')).toBe(false)
  })

  it('extracts and rewrites Markdown ![]() (preserving alt/title/parens/spaces) and HTML/JSX <img> while ignoring code fences and inline code', () => {
    const md = `# Image Test

\`\`\`markdown
![Fenced](./assets/ignored-fence.png)
<img src="./assets/ignored-html.png" />
\`\`\`

Inline \`![Inline](./assets/ignored-inline.png)\` and \`<img src="./assets/ignored-inline-img.png" />\` stay untouched.

{/* ![JSX comment](./assets/ignored-comment.png) */}

![Diagram (v1)](./assets/arch(1).png "Architecture Diagram")

![Spaced Name](<./assets/my screenshot (1).png> 'Preview Title')

![Percent Encoded](./assets/my%20shot.png)

<img class="shot" src="./assets/console.webp" alt="Console" width={400} />

<img src={'./assets/jsx-shot.jpg'} alt="JSX" />
`

    const extracted = extractLocalImageOccurrences(md, { file: 'cloud-docs/guides/pages/p/source.md' })
    expect(extracted.errors).toEqual([])
    expect(extracted.occurrences.map(o => o.rawUrl)).toEqual([
      './assets/arch(1).png',
      './assets/my screenshot (1).png',
      './assets/my%20shot.png',
      './assets/console.webp',
      './assets/jsx-shot.jpg',
    ])

    const urlMap = new Map<string, string>([
      ['./assets/arch(1).png', 'https://cdn.example.com/shared/111.png'],
      ['./assets/my screenshot (1).png', 'https://cdn.example.com/shared/222.png'],
      ['./assets/my%20shot.png', 'https://cdn.example.com/shared/333.png'],
      ['./assets/console.webp', 'https://cdn.example.com/shared/444.webp'],
      ['./assets/jsx-shot.jpg', 'https://cdn.example.com/shared/555.jpg'],
    ])

    const rewritten = rewriteMarkdownImageUrls(
      md,
      extracted.occurrences.map(occ => ({
        start: occ.start,
        end: occ.end,
        replacementUrl: urlMap.get(occ.rawUrl)!,
      })),
    )

    expect(rewritten).toContain('![Fenced](./assets/ignored-fence.png)')
    expect(rewritten).toContain('<img src="./assets/ignored-html.png" />')
    expect(rewritten).toContain('Inline `![Inline](./assets/ignored-inline.png)`')
    expect(rewritten).toContain('{/* ![JSX comment](./assets/ignored-comment.png) */}')

    expect(rewritten).toContain('![Diagram (v1)](https://cdn.example.com/shared/111.png "Architecture Diagram")')
    expect(rewritten).toContain("![Spaced Name](https://cdn.example.com/shared/222.png 'Preview Title')")
    expect(rewritten).toContain('![Percent Encoded](https://cdn.example.com/shared/333.png)')
    expect(rewritten).toContain('<img class="shot" src="https://cdn.example.com/shared/444.webp" alt="Console" width={400} />')
    expect(rewritten).toContain("<img src={'https://cdn.example.com/shared/555.jpg'} alt=\"JSX\" />")
  })

  it('rejects path traversal outside repository boundaries and resolves percent-encoded filenames', () => {
    const existing = new Set(['cloud-docs/guides/pages/sample/assets/my shot.png'])

    const traversal = resolveLocalImageRepoPath(
      'cloud-docs/guides/pages/sample/source.md',
      '../../../../../../etc/passwd.png',
      existing,
    )
    expect('error' in traversal && traversal.error.code).toBe('PATH_TRAVERSAL')

    const ok = resolveLocalImageRepoPath(
      'cloud-docs/guides/pages/sample/source.md',
      'assets/my%20shot.png',
      existing,
    )
    expect(ok).toEqual({ repoPath: 'cloud-docs/guides/pages/sample/assets/my shot.png' })
  })

  it('detects orphaned unreferenced binary images and ignores images referenced by existing unchanged markdown', () => {
    const orphanPlan = planImageOffload({
      markdownFiles: [
        {
          repoPath: 'cloud-docs/guides/pages/sample/source.md',
          content: '# Sample\n\n![Used](assets/used.png)\n',
        },
      ],
      changedImageFiles: [
        'cloud-docs/guides/pages/sample/assets/used.png',
        'cloud-docs/guides/pages/sample/assets/orphan.png',
      ],
      existingRepoFiles: new Set([
        'cloud-docs/guides/pages/sample/source.md',
        'cloud-docs/guides/pages/sample/assets/used.png',
        'cloud-docs/guides/pages/sample/assets/orphan.png',
      ]),
    })

    expect(orphanPlan.errors.some(e => e.code === 'CLOUD_ORPHANED_LOCAL_IMAGE')).toBe(true)
    expect(orphanPlan.errors.find(e => e.code === 'CLOUD_ORPHANED_LOCAL_IMAGE')?.message).toContain('orphan.png')

    const referencedByExistingPlan = planImageOffload({
      markdownFiles: [],
      changedImageFiles: ['cloud-docs/guides/pages/sample/assets/used.png'],
      existingRepoFiles: new Set([
        'cloud-docs/guides/pages/sample/source.md',
        'cloud-docs/guides/pages/sample/assets/used.png',
      ]),
      extraMarkdownFiles: [
        {
          repoPath: 'cloud-docs/guides/pages/sample/source.md',
          content: '# Sample\n\n![Used](assets/used.png)\n',
        },
      ],
    })
    expect(referencedByExistingPlan.errors).toEqual([])
    expect(referencedByExistingPlan.deletes).toEqual(['cloud-docs/guides/pages/sample/assets/used.png'])
  })

  it('formats PR summary markdown with preview table, rebase command, and single-commit notice', () => {
    const md = formatOffloadSummaryMarkdown({
      branch: 'feat/my-guide',
      entries: [
        {
          originalPath: 'cloud-docs/guides/pages/sample/assets/shot.png',
          site: 'en',
          url: 'https://zdoc-images.s3.us-west-2.amazonaws.com/shared/abc.png',
          sha256: 'abc',
          uploaded: true,
        },
      ],
      rewrittenMarkdownFiles: ['cloud-docs/guides/pages/sample/source.md'],
      deletedImageFiles: ['cloud-docs/guides/pages/sample/assets/shot.png'],
    })

    expect(md).toContain('cloud-docs/guides/pages/sample/assets/shot.png')
    expect(md).toContain('https://zdoc-images.s3.us-west-2.amazonaws.com/shared/abc.png')
    expect(md).toContain('![shot.png](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/abc.png)')
    expect(md).toContain('git fetch origin && git rebase origin/feat/my-guide')
    expect(md).toContain('single clean commit')
    expect(md).toContain('merge-base')
  })
})

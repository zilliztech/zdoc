import { describe, expect, it } from 'vitest'
import { parseLocalizedPageConfig } from '../core/config.ts'
import { localizedPublishManuals, resolveLocalizedPublish } from '../core/publish.ts'
import type { PageConfig, PublishTarget } from '../core/types.ts'

function parse(page: string, yaml: string): PageConfig {
  const result = parseLocalizedPageConfig(page, `schema_version: 1\n${yaml}\n`)
  if ('errors' in result) throw new Error(JSON.stringify(result.errors))
  return result.config
}

const guides: PublishTarget = { manual: 'guides', path: 'tutorials/advanced/example' }
const byoc: PublishTarget = { manual: 'guides-byoc', path: 'tutorials/byoc/example' }

describe('localized publish defaults', () => {
  it.each(['shared_page', 'cloud_page'])('uses only the guides path from %s, regardless of order', kind => {
    const config = parse('example', `mode: incremental\nen_source:\n  ${kind}: example`)
    expect(config.en_source?.manual).toBe('guides')
    expect(localizedPublishManuals('example', config)).toEqual(['guides'])
    expect(resolveLocalizedPublish('example', config, [byoc, guides])).toEqual([guides])
    expect(() => resolveLocalizedPublish('example', config, [byoc])).toThrow(/LOCALIZED_PUBLISH_SOURCE_MISSING.*example/)
    expect(() => resolveLocalizedPublish('example', config)).toThrow(/LOCALIZED_PUBLISH_SOURCE_MISSING/)
  })

  it('defaults a Chinese original to a single tutorials file', () => {
    const config = parse('example', 'mode: zh_only')
    expect(resolveLocalizedPublish('example', config)).toEqual([{ manual: 'guides', path: 'tutorials/example' }])
  })

  it('retains existing dual outputs and the original multi-tenancy directory on a cold checkout', () => {
    const page = 'multi-tenancy'
    const config = parse(page, `mode: incremental\nen_source:\n  shared_page: ${page}`)
    const path = 'tutorials/product-architecture/best-practices/multi-tenancy'
    expect(resolveLocalizedPublish(page, config, [{ ...guides, path: 'tutorials/architecture/best-practices/multi-tenancy' }]))
      .toEqual([{ manual: 'guides', path }, { manual: 'guides-byoc', path }])
    expect(localizedPublishManuals('new-page', config)).toEqual(['guides'])
    expect(localizedPublishManuals(page, parse(page, 'mode: zh_only'))).toEqual(['guides'])
    const override = parse(page, `mode: incremental\nen_source:\n  shared_page: ${page}\npublish:\n  - manual: guides\n    path: tutorials/custom/multi-tenancy`)
    expect(resolveLocalizedPublish(page, override)).toEqual([{ manual: 'guides', path: 'tutorials/custom/multi-tenancy' }])
  })

  it('still supports explicit BYOC-only sources and targets', () => {
    const config = parse('example', 'mode: incremental\nen_source:\n  manual: guides-byoc\n  cloud_page: example\npublish:\n  - manual: guides-byoc\n    path: tutorials/byoc/example')
    expect(resolveLocalizedPublish('example', config)).toEqual([byoc])
    expect(localizedPublishManuals('example', config)).toEqual(['guides-byoc'])
  })
})

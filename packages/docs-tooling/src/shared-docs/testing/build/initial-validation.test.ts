// @vitest-environment node
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, realpathSync, rmSync, unlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join, dirname} from 'node:path'
import {afterEach, expect, it} from 'vitest'
import {normalizeGuidesSnapshot} from '../../adapters/guides-snapshot'
const {prepareInitialValidation} = createRequire(import.meta.url)('../../adapters/initial-validation.cjs')
const roots: string[] = []
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, {recursive: true, force: true}) })
const git = (root: string, ...args: string[]) => execFileSync('git', ['-C', root, ...args], {encoding: 'utf8'}).trim()
const put = (root: string, file: string, text: string) => {mkdirSync(dirname(join(root, file)), {recursive: true}); writeFileSync(join(root, file), text)}
const pin = 'a'.repeat(40)
const pageYaml = (path: string, manualList: string[]) => `schema_version: 1\nsource:\n  file: site/en/example.md\npublish:\n${manualList.map(manual => `  - manual: ${manual}\n    path: ${path}`).join('\n')}\n`
function fixture(move: {to: string} | null = null, manualList: string[] = ['guides', 'guides-byoc']) {
  const root = mkdtempSync(join(tmpdir(), 'initial-validation-')); roots.push(root)
  const repository = join(root, 'config'), dev = join(root, 'dev'), out = join(root, 'fixture')
  for (const dir of [repository, dev]) {mkdirSync(dir); git(dir, 'init', '-q'); git(dir, 'config', 'user.name', 'Fixture'); git(dir, 'config', 'user.email', 'fixture@example.test')}
  const lock = `schema_version: 1\ncurrent: ${pin}\nnext: ${pin}\n`
  put(repository, 'readme', 'base')
  let base: string
  if (move) {
    // The configuration exists on the base and repoints its publish path on the head:
    // an in-flight move the dev snapshot has not caught up with yet.
    put(repository, 'shared-docs/guides/pages/new-page/page.yaml', pageYaml('tutorials/new-page', manualList))
    put(repository, 'shared-docs/guides/pages/new-page/lock.yaml', lock)
    git(repository, 'add', '.'); git(repository, 'commit', '-qm', 'base'); base = git(repository, 'rev-parse', 'HEAD')
    put(repository, 'shared-docs/guides/pages/new-page/page.yaml', pageYaml(move.to, manualList))
    git(repository, 'add', '.'); git(repository, 'commit', '-qm', 'config')
  } else {
    git(repository, 'add', '.'); git(repository, 'commit', '-qm', 'base'); base = git(repository, 'rev-parse', 'HEAD')
    put(repository, 'shared-docs/guides/pages/new-page/page.yaml', pageYaml('tutorials/new-page', manualList))
    put(repository, 'shared-docs/guides/pages/new-page/lock.yaml', lock)
    git(repository, 'add', '.'); git(repository, 'commit', '-qm', 'config')
  }
  const head = git(repository, 'rev-parse', 'HEAD')
  for (const manual of ['guides', 'byoc']) put(dev, `content/en/${manual}/existing.md`, '---\nslug: /existing\n---\nExisting bytes.\n')
  put(dev, 'content/en/reference/node/Client.mdx', 'Unchanged SDK bytes.')
  put(dev, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json', JSON.stringify({records: [{record_id: 'recExisting', slug: 'existing', placement_type: 'canonical'}]}))
  git(dev, 'add', '.'); git(dev, 'commit', '-qm', 'dev'); const devSha = git(dev, 'rev-parse', 'HEAD')
  return {repository, dev, out, base, head, devSha, commit: () => {git(repository, 'add', '.'); git(repository, 'commit', '-qm', 'config'); return git(repository, 'rev-parse', 'HEAD')}}
}
/** Dev pages and the retained record for a page already published at tutorials/new-page. */
function publishAtTutorials(dev: string, manuals: string[] = ['guides', 'byoc'],
  records: unknown[] = [{record_id: 'recExisting', slug: 'existing', placement_type: 'canonical'}]) {
  if (manuals.includes('guides')) put(dev, 'content/en/guides/tutorials/new-page.md', '---\nslug: /new-page\ntitle: New\n---\nExisting bytes.')
  if (manuals.includes('byoc')) put(dev, 'content/en/byoc/tutorials/new-page.mdx', '---\nslug: /new-page\ntitle: New\n---\nByoc bytes.')
  put(dev, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json', JSON.stringify({records}))
}
/** Retained records for a page already published at tutorials/new-page in both manuals. */
function movedRecords() {
  return [
    {record_id: 'recExisting', slug: 'existing', placement_type: 'canonical'},
    {record_id: 'recMoved', slug: 'new-page', placement_type: 'canonical',
      output_paths: ['content/en/guides/tutorials/new-page.md', 'content/en/byoc/tutorials/new-page.mdx']}]
}
it('validates genuinely new paired pages in an explicitly labeled disposable fixture, preserving dev bytes', () => {
  const f = fixture(), before = git(f.dev, 'status', '--porcelain'), result = prepareInitialValidation(f)
  expect(result).toMatchObject({fixture: true, initialPages: ['new-page']})
  expect(git(f.dev, 'status', '--porcelain')).toBe(before)
  expect(existsSync(join(f.dev, 'content/en/guides/tutorials/new-page.mdx'))).toBe(false)
  expect(readFileSync(join(f.out, 'content/en/guides/existing.md'), 'utf8')).toContain('Existing bytes.')
  expect(readFileSync(join(f.out, 'content/en/reference/node/Client.mdx'), 'utf8')).toBe('Unchanged SDK bytes.')
  const records = normalizeGuidesSnapshot(readFileSync(join(f.out, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'), 'utf8'))
  expect(records.find(r => r.slug === 'new-page')).toMatchObject({release_channel: 'NEXT', output_paths: {guides: 'tutorials/new-page.mdx', 'guides-byoc': 'tutorials/new-page.mdx'}})
  expect(JSON.parse(readFileSync(join(f.out, 'initial-validation.json'), 'utf8'))).toMatchObject({publication: false, head: f.head, devSha: f.devSha})
})
it('fabricates the arrival of an in-flight path move without touching dev', () => {
  const f = fixture({to: 'manage/new-page'})
  publishAtTutorials(f.dev, ['guides', 'byoc'], [
    {record_id: 'recExisting', slug: 'existing', placement_type: 'canonical'},
    {record_id: 'recMoved', slug: 'new-page', placement_type: 'canonical',
      output_paths: ['content/en/guides/tutorials/new-page.md', 'content/en/byoc/tutorials/new-page.mdx']}])
  const before = git(f.dev, 'status', '--porcelain'), result = prepareInitialValidation(f)
  expect(result).toMatchObject({fixture: true, initialPages: [], relocatedPages: ['new-page']})
  expect(git(f.dev, 'status', '--porcelain')).toBe(before)
  expect(readFileSync(join(f.out, 'content/en/guides/manage/new-page.md'), 'utf8')).toContain('Existing bytes.')
  expect(readFileSync(join(f.out, 'content/en/byoc/manage/new-page.mdx'), 'utf8')).toContain('Byoc bytes.')
  expect(existsSync(join(f.out, 'content/en/guides/tutorials'))).toBe(false)
  expect(existsSync(join(f.out, 'content/en/byoc/tutorials'))).toBe(false)
  const record = JSON.parse(readFileSync(join(f.out, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'), 'utf8'))
    .records.find((entry: {slug: string}) => entry.slug === 'new-page')
  expect(record.output_paths).toEqual(['content/en/guides/manage/new-page.md', 'content/en/byoc/manage/new-page.mdx'])
  expect(JSON.parse(readFileSync(join(f.out, 'initial-validation.json'), 'utf8'))).toMatchObject({publication: false, head: f.head,
    relocatedPages: [{page: 'new-page', manual: 'guides', from: 'tutorials/new-page.md', to: 'manage/new-page.md'},
      {page: 'new-page', manual: 'guides-byoc', from: 'tutorials/new-page.mdx', to: 'manage/new-page.mdx'}]})
})
it('stays fail-closed when no unambiguous dev location backs the declared path', () => {
  // No dev page anywhere: the generation step reports the missing page.
  const nowhere = fixture({to: 'manage/new-page'})
  expect(prepareInitialValidation(nowhere)).toMatchObject({fixture: false, relocatedPages: []})
  expect(existsSync(nowhere.out)).toBe(false)
  // Two dev pages share the slug: ambiguous ownership, generation reports the duplicate.
  const ambiguous = fixture({to: 'manage/new-page'})
  publishAtTutorials(ambiguous.dev)
  put(ambiguous.dev, 'content/en/guides/archive/new-page.md', '---\nslug: /new-page\n---\nDuplicate bytes.')
  expect(prepareInitialValidation(ambiguous)).toMatchObject({fixture: false})
  expect(existsSync(ambiguous.out)).toBe(false)
})
it('stays fail-closed when the destination is occupied or the Guides record is missing', () => {
  // Another slug owns the declared destination path.
  const occupied = fixture({to: 'manage/new-page'})
  publishAtTutorials(occupied.dev, ['guides', 'byoc'], movedRecords())
  put(occupied.dev, 'content/en/guides/manage/new-page.md', '---\nslug: /clutter\n---\nOccupant bytes.')
  expect(prepareInitialValidation(occupied)).toMatchObject({fixture: false})
  expect(existsSync(occupied.out)).toBe(false)
  // An occupant under the other extension blocks the arrival too.
  const crossExtension = fixture({to: 'manage/new-page'})
  publishAtTutorials(crossExtension.dev, ['guides', 'byoc'], movedRecords())
  put(crossExtension.dev, 'content/en/guides/manage/new-page.mdx', '---\nslug: /clutter\n---\nOccupant bytes.')
  expect(prepareInitialValidation(crossExtension)).toMatchObject({fixture: false})
  expect(existsSync(crossExtension.out)).toBe(false)
  // The retained snapshot has no record for the moved slug.
  const unrecorded = fixture({to: 'manage/new-page'})
  publishAtTutorials(unrecorded.dev)
  expect(prepareInitialValidation(unrecorded)).toMatchObject({fixture: false})
  expect(existsSync(unrecorded.out)).toBe(false)
})
it('skips a page mixing an already-arrived target with a lagging one', () => {
  const f = fixture({to: 'manage/new-page'})
  publishAtTutorials(f.dev, ['guides', 'byoc'], movedRecords())
  // Guides already publishes the new path while byoc still sits at the old one.
  put(f.dev, 'content/en/guides/manage/new-page.md', '---\nslug: /new-page\n---\nArrived bytes.')
  expect(prepareInitialValidation(f)).toMatchObject({fixture: false})
  expect(existsSync(f.out)).toBe(false)
})
it('mirrors the generation record requirement and relocates a byoc-only move with the record retained', () => {
  // No retained snapshot: both guides-family manuals need the record, so the page stays fail-closed.
  const unrecorded = fixture({to: 'manage/new-page'}, ['guides-byoc'])
  publishAtTutorials(unrecorded.dev, ['byoc'], [])
  unlinkSync(join(unrecorded.dev, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'))
  expect(prepareInitialValidation(unrecorded)).toMatchObject({fixture: false})
  expect(existsSync(unrecorded.out)).toBe(false)
  // Record retained: the byoc-only arrival is fabricated.
  const f = fixture({to: 'manage/new-page'}, ['guides-byoc'])
  publishAtTutorials(f.dev, ['byoc'], [{record_id: 'recMoved', slug: 'new-page', placement_type: 'canonical',
    output_paths: ['content/en/byoc/tutorials/new-page.mdx']}])
  const before = git(f.dev, 'status', '--porcelain'), result = prepareInitialValidation(f)
  expect(result).toMatchObject({fixture: true, relocatedPages: ['new-page']})
  expect(git(f.dev, 'status', '--porcelain')).toBe(before)
  expect(readFileSync(join(f.out, 'content/en/byoc/manage/new-page.mdx'), 'utf8')).toContain('Byoc bytes.')
  const record = JSON.parse(readFileSync(join(f.out, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'), 'utf8'))
    .records.find((entry: {slug: string}) => entry.slug === 'new-page')
  expect(record.output_paths).toEqual(['content/en/byoc/manage/new-page.mdx'])
})
it('does not invent metadata for an existing configuration or write a fixture when none is needed', () => {
  const f = fixture(); expect(prepareInitialValidation({...f, base: f.head})).toMatchObject({fixture: false, dev: realpathSync(f.dev)})
  expect(existsSync(f.out)).toBe(false)
})
it('refuses partial outputs, existing snapshot identities, unequal initial locks and moved checkouts', () => {
  const partial = fixture(); put(partial.dev, 'content/en/guides/tutorials/new-page.md', 'Existing'); expect(() => prepareInitialValidation(partial)).toThrow(/existing or partially/)
  const registered = fixture(); put(registered.dev, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json', JSON.stringify({records: [{slug: 'new-page'}]})); expect(() => prepareInitialValidation(registered)).toThrow(/existing or partially/)
  const unequal = fixture(); put(unequal.repository, 'shared-docs/guides/pages/new-page/lock.yaml', `schema_version: 1\ncurrent: ${pin}\nnext: ${'b'.repeat(40)}\n`); unequal.head = unequal.commit(); expect(() => prepareInitialValidation(unequal)).toThrow(/equal bot-pinned/)
  const moved = fixture(); expect(() => prepareInitialValidation({...moved, head: 'f'.repeat(40)})).toThrow(/identity changed/)
})

it('does not require a Guides snapshot for PRs without newly added Guides configurations', () => {
  const f = fixture(); unlinkSync(join(f.dev, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'));
  git(f.dev, 'add', '-u'); git(f.dev, 'commit', '-qm', 'non-guides snapshot');
  expect(prepareInitialValidation({...f, base: f.head, devSha: git(f.dev, 'rev-parse', 'HEAD')})).toMatchObject({fixture: false});
  expect(existsSync(f.out)).toBe(false);
});

it('[git-toc] allows same-PR page.yaml + toc/en/guides onboarding without guides-uat-last-success.json (Design 13 §7.1 Scenario 2)', () => {
  const f = fixture()
  // Register the brand-new page in head:toc/en/guides/ in the SAME PR as page.yaml
  put(f.repository, 'toc/en/guides/index.yaml', 'sections:\n  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }\n')
  put(f.repository, 'toc/en/guides/get-started.yaml', 'pages:\n  - existing\n  - new-page\n')
  f.head = f.commit()
  // Remove guides-uat-last-success.json from dev to simulate pure git-toc dev state
  unlinkSync(join(f.dev, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'))
  git(f.dev, 'add', '-u'); git(f.dev, 'commit', '-qm', 'remove legacy snapshot')
  f.devSha = git(f.dev, 'rev-parse', 'HEAD')

  const result = prepareInitialValidation(f)
  expect(result).toMatchObject({fixture: true, initialPages: ['new-page'], relocatedPages: []})
  expect(readFileSync(join(f.out, 'content/en/guides/tutorials/new-page.mdx'), 'utf8')).toContain('slug: /new-page')
  expect(readFileSync(join(f.out, 'content/en/byoc/tutorials/new-page.mdx'), 'utf8')).toContain('slug: /new-page')
  // Must NOT fabricate guides-uat-last-success.json in git-toc mode
  expect(existsSync(join(f.out, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'))).toBe(false)
  expect(JSON.parse(readFileSync(join(f.out, 'initial-validation.json'), 'utf8'))).toMatchObject({
    publication: false,
    controlPlaneSource: 'git-toc',
  })

  // Still rejects when a dev receipt already exists for the page
  put(f.dev, 'generated/en/manifests/shared-pages/guides/new-page.json', JSON.stringify({schema_version: 1, page: 'new-page'}))
  git(f.dev, 'add', '.'); git(f.dev, 'commit', '-qm', 'add dev receipt')
  f.devSha = git(f.dev, 'rev-parse', 'HEAD')
  expect(() => prepareInitialValidation({...f, out: f.out + '-receipt'})).toThrow(/existing or partially/)

  // Still rejects when the slug already exists on dev at a DIFFERENT path (P1-3)
  unlinkSync(join(f.dev, 'generated/en/manifests/shared-pages/guides/new-page.json'))
  put(f.dev, 'content/en/guides/tutorials/legacy-dir/new-page.mdx', '---\nslug: /new-page\nsidebar_label: New Page\nsidebar_position: 1\n---\n')
  git(f.dev, 'add', '-A'); git(f.dev, 'commit', '-qm', 'add existing dev page at different path')
  f.devSha = git(f.dev, 'rev-parse', 'HEAD')
  expect(() => prepareInitialValidation({...f, out: f.out + '-other-path'})).toThrow(/existing or partially/)
})

it('[git-toc] fabricates in-flight path relocations using head:toc/en/guides without guides-uat-last-success.json', () => {
  const f = fixture({to: 'manage/new-page'})
  put(f.repository, 'toc/en/guides/index.yaml', 'sections:\n  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }\n')
  put(f.repository, 'toc/en/guides/get-started.yaml', 'pages:\n  - existing\n  - new-page\n')
  f.head = f.commit()
  put(f.dev, 'content/en/guides/tutorials/new-page.md', '---\nslug: /new-page\ntitle: New\n---\nExisting bytes.')
  put(f.dev, 'content/en/byoc/tutorials/new-page.mdx', '---\nslug: /new-page\ntitle: New\n---\nByoc bytes.')
  unlinkSync(join(f.dev, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'))
  git(f.dev, 'add', '-A'); git(f.dev, 'commit', '-qm', 'dev without snapshot')
  f.devSha = git(f.dev, 'rev-parse', 'HEAD')

  const result = prepareInitialValidation(f)
  expect(result).toMatchObject({fixture: true, initialPages: [], relocatedPages: ['new-page']})
  expect(readFileSync(join(f.out, 'content/en/guides/manage/new-page.md'), 'utf8')).toContain('Existing bytes.')
  expect(readFileSync(join(f.out, 'content/en/byoc/manage/new-page.mdx'), 'utf8')).toContain('Byoc bytes.')
  expect(existsSync(join(f.out, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'))).toBe(false)
})

it('[git-toc] reads extra_sidebars.releasesSidebar string shorthand when resolving mounted slugs', () => {
  const f = fixture({to: 'manage/new-page'}, ['guides'])
  put(
    f.repository,
    'toc/en/guides/index.yaml',
    'sections:\n  - { group: Get Started, file: get-started.yaml }\nextra_sidebars:\n  releasesSidebar: releases.yaml\n',
  )
  put(f.repository, 'toc/en/guides/get-started.yaml', 'pages:\n  - existing\n')
  put(f.repository, 'toc/en/guides/releases.yaml', 'pages:\n  - new-page\n')
  f.head = f.commit()
  put(f.dev, 'content/en/guides/tutorials/new-page.md', '---\nslug: /new-page\ntitle: New\n---\nRelease bytes.')
  unlinkSync(join(f.dev, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'))
  git(f.dev, 'add', '-A'); git(f.dev, 'commit', '-qm', 'dev without snapshot')
  f.devSha = git(f.dev, 'rev-parse', 'HEAD')

  const result = prepareInitialValidation(f)
  expect(result).toMatchObject({fixture: true, initialPages: [], relocatedPages: ['new-page']})
  expect(readFileSync(join(f.out, 'content/en/guides/manage/new-page.md'), 'utf8')).toContain('Release bytes.')
})

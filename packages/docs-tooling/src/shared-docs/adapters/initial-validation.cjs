'use strict'
// PR-only validation fixture. Never a Base observation or publication input.
// Beyond genuinely new pages, recognizably in-flight path moves are fabricated as
// arrived in the disposable copy: a head-declared path missing on dev while the
// slug sits at exactly one dev location (with the retained Guides record for
// guides manuals) is a contract that leads the dev snapshot. Every other missing
// state (no location, ambiguous locations, occupied destination, missing record)
// stays fail-closed in the generation step, and the live Base rows stay the sole
// routing truth on the Fetch side. Pages are atomic: one mixing an
// already-arrived target with a lagging one is skipped entirely, so a
// single-manual repoint of a paired page still deadlocks the gate today — a
// conservative false-reject, and the most likely next deadlock shape.
const fs = require('node:fs')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const {createHash} = require('node:crypto')
const tooling = path.resolve(__dirname, '../../../../..')
const {loadTypeScript} = require(path.join(tooling, 'scripts/lib/load-typescript'))
const {parsePageConfig} = loadTypeScript(path.join(__dirname, '../core/config'))
const {parseYaml} = loadTypeScript(path.join(__dirname, '../core/yaml'))
const {parseLock} = loadTypeScript(path.join(__dirname, '../core/lock'))
const {loadFeatureCatalog} = loadTypeScript(path.join(__dirname, '../../features/adapters/catalog'))
const {parseTocIndexYaml, parseTocSectionYaml} = loadTypeScript(path.join(__dirname, '../../toc/core/schema'))
const {detectGuidesControlPlaneSource, GUIDES_TOC_DIR} = loadTypeScript(path.join(__dirname, './toc-guides'))
const {DOC_HEADING_TAGS} = loadTypeScript(path.join(tooling, 'packages/docs-ui/src/shared/utils/docHeadingTags'))
const snapshotPath = 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'
const sharedManifestDir = 'generated/en/manifests/shared-pages/guides'
const manuals = ['guides', 'guides-byoc']
const manualRoots = {guides: 'content/en/guides', 'guides-byoc': 'content/en/byoc'}
const pageYamlPattern = /^shared-docs\/guides\/pages\/([a-z0-9]+(?:-[a-z0-9]+)*)\/page\.yaml$/
const frontMatter = /^---[ \t]*\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/
const cloudSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const git = (root, ...args) => execFileSync('git', ['-C', root, ...args], {encoding: 'utf8'}).trim()
const inside = (a, b) => { const r = path.relative(a, b); return r === '' || (!r.startsWith('..' + path.sep) && r !== '..' && !path.isAbsolute(r)) }
/** Front-matter slug of the dev page at a manual-relative path, or null when absent or unreadable. */
function devSlugAt(dev, root, relative) {
  for (const ext of ['.md', '.mdx']) {
    const file = path.join(dev, root, relative + ext)
    if (!fs.existsSync(file)) continue
    const front = frontMatter.exec(fs.readFileSync(file, 'utf8'))
    if (!front) continue
    const parsed = parseYaml(front[1], 'CONFIG_SYNTAX_INVALID', {file: relative + ext})
    if ('errors' in parsed) continue
    const value = parsed.document?.value
    const slug = value && typeof value === 'object' && !Array.isArray(value) ? value.slug : undefined
    return typeof slug === 'string' ? slug.replace(/^\/+/, '') : null
  }
  return null
}
/** Manual-relative page paths per slug, mirroring the dev reader's slug rules. */
function devSlugLocations(dev, root, cache) {
  if (!cache.has(root)) {
    const locations = new Map()
    const baseDir = path.join(dev, root)
    if (!fs.existsSync(baseDir)) {
      cache.set(root, locations)
      return locations
    }
    const walk = prefix => {
      for (const entry of fs.readdirSync(path.join(baseDir, prefix), {withFileTypes: true})) {
        const relative = prefix ? `${prefix}/${entry.name}` : entry.name
        if (entry.isDirectory()) walk(relative)
        else if (entry.isFile() && /\.mdx?$/.test(entry.name)) {
          const slug = devSlugAt(dev, root, relative.replace(/\.(md|mdx)$/, ''))
          if (slug && cloudSlug.test(slug)) locations.set(slug, [...locations.get(slug) ?? [], relative])
        }
      }
    }
    walk('')
    cache.set(root, locations)
  }
  return cache.get(root)
}
function readHeadTocSlugs(repository, head) {
  const indexRaw = git(repository, 'show', `${head}:${GUIDES_TOC_DIR}/index.yaml`)
  const parsedIndex = parseTocIndexYaml(indexRaw, {site: 'en', file: 'index.yaml'})
  if ('errors' in parsedIndex) return new Set()
  const catalog = loadFeatureCatalog(repository, head)
  const slugs = new Set()
  const visitNodes = nodes => {
    for (const node of nodes || []) {
      if (node.kind === 'page' && node.status !== 'hidden') slugs.add(node.page)
      else if (node.kind === 'group') {
        if (typeof node.index === 'string' && node.index) slugs.add(node.index)
        visitNodes(node.pages)
      }
    }
  }
  const files = []
  for (const section of parsedIndex.index.sections) {
    if (typeof section.index === 'string' && section.index) slugs.add(section.index)
    files.push(section.file)
  }
  if (parsedIndex.index.extra_sidebars?.releasesSidebar?.file) {
    files.push(parsedIndex.index.extra_sidebars.releasesSidebar.file)
  }
  for (const file of files) {
    let raw
    try { raw = git(repository, 'show', `${head}:${GUIDES_TOC_DIR}/${file}`) } catch { continue }
    const parsedSection = parseTocSectionYaml(file, raw, {site: 'en', file}, catalog)
    if (!('errors' in parsedSection)) visitNodes(parsedSection.section.pages)
  }
  return slugs
}
function prepareInitialValidation({repository, dev, base, head, devSha, out, source, env}) {
  for (const sha of [base, head, devSha]) if (!/^[a-f0-9]{40}$/.test(sha)) throw new Error('Exact Git identities required')
  repository = fs.realpathSync(repository); dev = fs.realpathSync(dev); out = path.resolve(out)
  if (git(repository, 'rev-parse', 'HEAD') !== head || git(dev, 'rev-parse', 'HEAD') !== devSha) throw new Error('Checkout identity changed')
  if (inside(dev, out) || inside(out, dev) || fs.existsSync(out)) throw new Error('Fixture output must be absent and separate from dev')
  const controlPlaneSource = detectGuidesControlPlaneSource({
    source,
    masterRepository: repository,
    masterCommit: head,
    devRoot: dev,
    env: env ?? process.env,
  })
  const names = execFileSync('git', ['-C', repository, 'diff', '--name-only', '-z', '--diff-filter=A', base, head, '--', 'shared-docs/guides/pages/'], {encoding: 'utf8'}).split('\0').filter(file => pageYamlPattern.test(file))
  const snapshotFile = path.join(dev, snapshotPath)
  const snapshotText = fs.existsSync(snapshotFile) ? fs.readFileSync(snapshotFile, 'utf8') : null
  let snapshot = null
  const readSnapshot = () => {
    if (!snapshot && snapshotText !== null) {
      const parsed = JSON.parse(snapshotText)
      if (!Array.isArray(parsed.records)) throw new Error('Invalid dev snapshot')
      snapshot = parsed
    }
    return snapshot
  }
  let headTocSlugs = null
  const readTocSlugs = () => {
    if (!headTocSlugs) headTocSlugs = readHeadTocSlugs(repository, head)
    return headTocSlugs
  }
  const hasDevReceipt = page => fs.existsSync(path.join(dev, sharedManifestDir, `${page}.json`))
  const hasGuidesRecord = page => controlPlaneSource === 'git-toc'
    ? readTocSlugs().has(page)
    : Boolean(readSnapshot()?.records.some(record => record.slug === page))
  const betaValues = DOC_HEADING_TAGS.filter(tag => tag !== 'BYOC')
  const locationCache = new Map()
  const initial = []
  for (const file of names) {
    const page = pageYamlPattern.exec(file)[1], text = git(repository, 'show', `${head}:${file}`)
    const parsed = parsePageConfig(page, text, {manuals, betaValues})
    if ('errors' in parsed) throw new Error(JSON.stringify(parsed.errors))
    const targets = parsed.config.publish.map(target => ({...target, root: `content/en/${target.manual === 'guides' ? 'guides' : 'byoc'}`}))
    const exists = targets.map(target => ['.md', '.mdx'].some(ext => fs.existsSync(path.join(dev, target.root, target.path + ext))))
    if (exists.every(Boolean)) continue // Ordinary generation validates real existing metadata.
    // In git-toc mode a PR may add page.yaml and register the page in toc/en/guides/*.yaml
    // together (Design 13 §7.1 Scenario 2); determine pre-existence strictly from dev state
    // (content files at target or alternate paths and dev receipts), never from head:toc/en/guides/.
    const devHasSlugAnywhere = controlPlaneSource === 'git-toc'
      && manuals.some(manual => (devSlugLocations(dev, manualRoots[manual], locationCache).get(page)?.length ?? 0) > 0)
    const alreadyExistsOnDev = controlPlaneSource === 'git-toc'
      ? exists.some(Boolean) || hasDevReceipt(page) || devHasSlugAnywhere
      : exists.some(Boolean) || Boolean(readSnapshot()?.records.some(record => record.slug === page))
    if (alreadyExistsOnDev) throw new Error(`Cannot fixture an existing or partially present page: ${page}`)
    const lock = parseLock(git(repository, 'show', `${head}:${path.posix.dirname(file)}/lock.yaml`))
    if ('errors' in lock || lock.lock.current !== lock.lock.next) throw new Error(`Initial page requires equal bot-pinned versions: ${page}`)
    initial.push({page, targets, source: parsed.config.source.file, pin: lock.lock.current})
  }
  // In-flight path moves: head contract paths the dev snapshot has not caught up with yet.
  const relocations = []
  for (const file of execFileSync('git', ['-C', repository, 'ls-tree', '-r', '--name-only', '-z', head, '--', 'shared-docs/guides/pages/'], {encoding: 'utf8'}).split('\0').filter(name => pageYamlPattern.test(name))) {
    if (names.includes(file)) continue
    const page = pageYamlPattern.exec(file)[1]
    const parsed = parsePageConfig(page, git(repository, 'show', `${head}:${file}`), {manuals, betaValues})
    if ('errors' in parsed) continue // Malformed configuration is the generation step's error to report.
    const moves = []
    for (const target of parsed.config.publish) {
      const root = manualRoots[target.manual]
      if (devSlugAt(dev, root, target.path) === page) continue // Dev already publishes the declared path.
      const locations = devSlugLocations(dev, root, locationCache).get(page) ?? []
      if (locations.length !== 1) break // No unambiguous dev location to fabricate the arrival from.
      // Generation requires the control-plane record for both guides-family manuals (build-page isGuidesManual).
      if (!hasGuidesRecord(page)) break
      // An occupant under either extension blocks the arrival; generation reports the collision.
      if (['.md', '.mdx'].some(ext => fs.existsSync(path.join(dev, root, target.path + ext)))) break
      moves.push({manual: target.manual, root, from: locations[0], to: target.path + path.extname(locations[0])})
    }
    if (moves.length === parsed.config.publish.length) relocations.push({page, moves})
  }
  if (!initial.length && !relocations.length) return {dev, fixture: false, initialPages: [], relocatedPages: []}
  fs.mkdirSync(out, {recursive: true})
  if (fs.existsSync(path.join(dev, 'content/en'))) {
    fs.cpSync(path.join(dev, 'content/en'), path.join(out, 'content/en'), {recursive: true})
  }
  if (fs.existsSync(path.join(dev, sharedManifestDir))) {
    fs.cpSync(path.join(dev, sharedManifestDir), path.join(out, sharedManifestDir), {recursive: true})
  }
  const records = controlPlaneSource === 'feishu-snapshot' ? (readSnapshot()?.records ?? []) : []
  for (const item of initial) {
    for (const target of item.targets) {
      const file = path.join(out, target.root, target.path + '.mdx'); fs.mkdirSync(path.dirname(file), {recursive: true})
      fs.writeFileSync(file, `---\nslug: /${item.page}\nsidebar_label: ${JSON.stringify(item.page)}\nsidebar_position: 0\n---\n`)
    }
    if (controlPlaneSource === 'feishu-snapshot') {
      records.push({record_id: `validation-only-${item.page}`, slug: item.page, placement_type: 'canonical', release_channel: 'NEXT',
        publish_targets: item.targets.map(t => t.manual === 'guides' ? 'Zilliz.SaaS' : 'Zilliz.PaaS'),
        output_paths: item.targets.map(t => `${t.root}/${t.path}.mdx`)})
    }
  }
  // Fabricated initial-page records must reach the written snapshot even when dev carries none.
  if (controlPlaneSource === 'feishu-snapshot' && !snapshot && records.length) snapshot = {records}
  for (const {page, moves} of relocations) {
    for (const move of moves) {
      const source = path.join(out, move.root, move.from)
      const destination = path.join(out, move.root, move.to)
      fs.mkdirSync(path.dirname(destination), {recursive: true})
      fs.renameSync(source, destination)
      try { fs.rmdirSync(path.dirname(source)) } catch { /* Older siblings keep the directory. */ }
      if (controlPlaneSource === 'feishu-snapshot') {
        const record = records.find(entry => entry.slug === page)
        if (record?.output_paths) {
          const fromAbsolute = `${move.root}/${move.from.replace(/\.(md|mdx)$/, '')}`
          const toAbsolute = `${move.root}/${move.to.replace(/\.(md|mdx)$/, '')}`
          const retarget = value => typeof value === 'string' && value.startsWith(`${fromAbsolute}.`) ? `${toAbsolute}${value.slice(fromAbsolute.length)}` : value
          record.output_paths = Array.isArray(record.output_paths) ? record.output_paths.map(retarget)
            : Object.fromEntries(Object.entries(record.output_paths).map(([key, value]) => [key, retarget(value)]))
        }
      }
    }
  }
  if (controlPlaneSource === 'feishu-snapshot') {
    fs.mkdirSync(path.dirname(path.join(out, snapshotPath)), {recursive: true})
    fs.writeFileSync(path.join(out, snapshotPath), snapshot ? `${JSON.stringify(snapshot)}\n` : snapshotText ?? '{"records": []}\n')
  }
  const manifest = {kind: 'shared-docs-initial-validation-fixture', publication: false, base, head, devSha, initialPages: initial,
    relocatedPages: relocations.flatMap(({page, moves}) => moves.map(move => ({page, ...move}))),
    ...(controlPlaneSource === 'git-toc' ? {controlPlaneSource: 'git-toc'} : {}),
    ...(snapshotText !== null && controlPlaneSource === 'feishu-snapshot' ? {retainedSnapshotSha256: createHash('sha256').update(snapshotText).digest('hex')} : {})}
  fs.writeFileSync(path.join(out, 'initial-validation.json'), JSON.stringify(manifest, null, 2) + '\n')
  return {dev: out, fixture: true, initialPages: initial.map(item => item.page), relocatedPages: relocations.map(item => item.page)}
}
if (require.main === module) {
  const result = prepareInitialValidation({repository: process.cwd(), dev: process.env.DEV_SNAPSHOT, base: process.env.BASE_SHA, head: process.env.SOURCE_SHA, devSha: process.env.DEV_SHA, out: process.env.VALIDATION_FIXTURE})
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `dev=${result.dev}\n`)
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `Initial-page generation validation: ${JSON.stringify(result)}. Temporary metadata and relocations are not Base/activation evidence.\n`)
}
module.exports = {prepareInitialValidation}

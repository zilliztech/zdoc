'use strict'

// Release-channel gate route derivation for the redirect remediation tools.
//
// The container entrypoint (deploy/runtime/40-zdoc-env.sh) turns the build's
// release-channel-routes.txt into `location = <route> { return 404; }` blocks
// inside the same nginx server block that hosts the static redirect conf, and
// nginx rejects duplicate exact locations at load time. zdoc-release #172
// failed exactly this way: the 2026-11-28 GA4 batch redirected
// /docs/scalar-index-overview, an unreleased NEXT-channel page, so the
// runtime gate and the conf fought over one location and the container never
// started. The redirect tools therefore refuse any rule whose source sits on
// a gated route; this module derives that route set the same way the build
// plugin (apps/docs/plugins/release-channel-routes) does, from the dev branch
// the next release will build:
//   - content front matter `channel: next` / `channel: retire-in-next`
//     (either channel is gated on the deployment it does not target),
//   - the front-matter slug joined onto the site profile's
//     (sourcePath -> routeBasePath) mapping (packages/site-config),
//   - token propagation: every file sharing a gated page's Feishu document
//     token is gated too, so locale copies stay covered between
//     regenerations,
//   - the trailing-slash twins the entrypoint emits and the /ja-JP mirrors
//     the English build generates for its docusaurus-i18n locales.
// The ref must already exist locally (workflows run `git fetch origin dev`
// first); reads fail loudly rather than degrading to an empty set, so a
// caller can never emit conf rules un-checked.

const fs = require('node:fs')
const path = require('node:path')
const {execFileSync} = require('node:child_process')

const PROFILE_DIR = path.join('packages', 'site-config', 'src', 'sites')
// Object-literal pairs inside the profile's `content: [...]` array. The
// profile shape is pinned by packages/site-config/src/schema.ts (sourcePath
// then routeBasePath); parseProfileRoots throws when a profile yields no
// pairs, so a shape change fails the run instead of gating nothing.
const ROOT_PAIR_PATTERN = /sourcePath:\s*'([^']+)'[\s\S]{0,400}?routeBasePath:\s*'([^']+)'/gu
const LOCALIZED_LOCALE_PATTERN = /\{\s*id:\s*'([^']+)',[^}]*?source:\s*'docusaurus-i18n'[^}]*?\}/gu

function runGit(repoRoot, args) {
  try {
    return execFileSync('git', args, {cwd: repoRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024})
  } catch (error) {
    const detail = String(error.stderr || error.message).trim().split('\n')[0]
    throw new Error(`git ${args.join(' ')} failed in ${repoRoot}: ${detail}`)
  }
}

function parseProfileRoots(profileText, profilePath) {
  const roots = []
  for (const match of profileText.matchAll(ROOT_PAIR_PATTERN)) {
    const [, sourcePath, routeBasePath] = match
    if (!sourcePath.startsWith('content/')) {
      throw new Error(`unexpected sourcePath in ${profilePath}: ${sourcePath}`)
    }
    roots.push({sourcePath, routeBasePath: routeBasePath.replace(/^\/+|\/+$/g, '')})
  }
  if (roots.length === 0) {
    throw new Error(`no (sourcePath, routeBasePath) pairs parsed from ${profilePath}; the profile shape changed`)
  }
  return roots
}

function parseLocalizedLocales(profileText) {
  const locales = []
  for (const match of profileText.matchAll(LOCALIZED_LOCALE_PATTERN)) {
    locales.push(match[1])
  }
  return locales
}

function readFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!match) return {}
  const frontmatter = match[1]
  const field = name => {
    const fieldMatch = frontmatter.match(new RegExp(`^${name}:\\s*['"]?([^'"\\r\\n]+)['"]?\\s*$`, 'm'))
    return fieldMatch ? fieldMatch[1].trim() : null
  }
  return {channel: field('channel'), slug: field('slug'), token: field('token')}
}

// routeRelative mirrors the build plugin: front-matter slug wins, otherwise
// the path under the source root with the markdown extension stripped.
function routeRelativeFor(filePath, root) {
  const slug = filePath.slug
  if (slug != null && slug !== '') {
    return `/${root.routeBasePath}/${slug.replace(/^\/+/, '')}`
  }
  const relative = path.relative(root.sourcePath, filePath.path).replace(/\\/g, '/').replace(/\.mdx?$/, '')
  return `/${root.routeBasePath}/${relative}`
}

function collectGateSources({repoRoot, site, ref = 'origin/dev', profilePath, jaLocales} = {}) {
  if (!repoRoot) throw new Error('collectGateSources requires repoRoot')
  if (!site) throw new Error('collectGateSources requires site')
  const profile = profilePath ?? path.join(PROFILE_DIR, `${site}.ts`)
  const profileText = fs.readFileSync(path.join(repoRoot, profile), 'utf8')
  const roots = parseProfileRoots(profileText, profile)
  const localizedLocales = jaLocales ?? parseLocalizedLocales(profileText)

  const rootPaths = roots.map(root => root.sourcePath)
  // Files declaring a gate channel, per root. git grep exits 1 on zero
  // matches, which is a normal empty listing rather than a failure.
  const gatedPaths = new Set()
  for (const sourcePath of rootPaths) {
    let listed
    try {
      listed = execFileSync('git', ['grep', '-l', '-E', '^channel: (next|retire-in-next)\\s*$', ref, '--', sourcePath], {
        cwd: repoRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
      })
    } catch (error) {
      if (error.status === 1) continue
      throw new Error(`git grep for gate channels failed in ${repoRoot}: ${String(error.stderr || error.message).trim().split('\n')[0]}`)
    }
    // Grepping a rev prefixes every hit with `<rev>:`; strip it so the paths
    // match the bare repository-relative shape used everywhere else.
    const refPrefix = `${ref}:`
    for (let filePath of listed.split('\n')) {
      if (filePath === '') continue
      if (filePath.startsWith(refPrefix)) filePath = filePath.slice(refPrefix.length)
      gatedPaths.add(filePath)
    }
  }

  // Front matter of the channel-declaring files: channel, slug, token.
  const fileInfos = new Map()
  for (const filePath of gatedPaths) {
    const text = runGit(repoRoot, ['show', `${ref}:${filePath}`])
    fileInfos.set(filePath, {path: filePath, ...readFrontmatter(text)})
  }

  // Token propagation: any file under the profile's roots sharing a gated
  // token is gated (locale copies may lag the channel front matter). One
  // listing pass builds the token -> paths map.
  const gatedTokens = new Set([...fileInfos.values()].filter(info => info.token).map(info => info.token))
  if (gatedTokens.size > 0) {
    let tokenListing = ''
    try {
      tokenListing = execFileSync('git', ['grep', '-E', '^token: ', ref, '--', ...rootPaths], {
        cwd: repoRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
      })
    } catch (error) {
      if (error.status !== 1) {
        throw new Error(`git grep for tokens failed in ${repoRoot}: ${String(error.stderr || error.message).trim().split('\n')[0]}`)
      }
    }
    for (const line of tokenListing.split('\n')) {
      // git grep emits `<rev>:<path>:<content>` (no line numbers without
      // -n). Paths in this repository never contain colons, so stripping the
      // rev prefix and splitting at the first colon recovers the path and
      // the `token: VALUE` content.
      const stripped = line.replace(/^[^:]+:/, '')
      const separator = stripped.indexOf(':')
      if (separator <= 0) continue
      const filePath = stripped.slice(0, separator)
      const token = stripped.slice(separator + 1).match(/^token:\s*['"]?([^'"\r\n]+)['"]?\s*$/u)?.[1]
      if (!token || fileInfos.has(filePath) || !gatedTokens.has(token)) continue
      const text = runGit(repoRoot, ['show', `${ref}:${filePath}`])
      fileInfos.set(filePath, {path: filePath, ...readFrontmatter(text)})
    }
  }

  // Derive the route family the gate will emit for every gated page.
  const rootBySourcePath = new Map(roots.map(root => [root.sourcePath, root]))
  const gateSources = new Set()
  for (const info of fileInfos.values()) {
    const root = [...rootBySourcePath.values()].find(candidate =>
      info.path === candidate.sourcePath || info.path.startsWith(`${candidate.sourcePath}/`))
    if (!root) continue
    const routeRelative = routeRelativeFor(info, root)
    const shapes = [routeRelative, `${routeRelative}/`]
    for (const locale of localizedLocales) {
      shapes.push(`/${locale}${routeRelative}`, `/${locale}${routeRelative}/`)
    }
    for (const shape of shapes) gateSources.add(shape)
  }
  return gateSources
}

module.exports = {collectGateSources, parseProfileRoots, parseLocalizedLocales, readFrontmatter, routeRelativeFor}

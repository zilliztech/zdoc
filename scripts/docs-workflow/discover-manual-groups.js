#!/usr/bin/env node
'use strict'

// Deterministic discovery of manual-layout shared-docs groups (`shared-docs/*/manual.yaml`).
// Validates every discovered group (or a single `--group <name>` passthrough for
// workflow_dispatch) against the manual-config parser and the authoritative manual
// registry (`packages/docs-tooling/src/manuals/registry.ts`), failing closed on
// unparseable configs or manuals not registered as active shared sources.

const fs = require('node:fs')
const path = require('node:path')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const { loadTypeScript } = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'load-typescript'))
const { manualRegistry } = loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'manuals', 'registry.ts'))
const { parseManualConfig } = loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'shared-docs', 'core', 'manual-config.ts'))
const { parseVariables } = loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'shared-docs', 'core', 'variables.ts'))
const { DOC_HEADING_TAGS } = loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-ui', 'src', 'shared', 'utils', 'docHeadingTags.ts'))

const GROUP_SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/
const BETA_VALUES = DOC_HEADING_TAGS.filter(tag => tag !== 'BYOC')

function usage() {
  return 'Usage: node scripts/docs-workflow/discover-manual-groups.js [--group <name>] [--out <file>] [--shared-docs-root <dir>]'
}

function fail(message) {
  throw new Error(message)
}

function compareAscii(left, right) {
  return left < right ? -1 : left > right ? 1 : 0
}

function sharedManualSources(registry = manualRegistry) {
  const shared = new Map()
  for (const manual of registry) {
    for (const publication of Object.values(manual.publications || {})) {
      if (!publication?.enabled) continue
      const source = manual.sources?.[publication.source]
      if (source?.sourceType === 'shared' && source?.lifecycle === 'active') {
        shared.set(manual.id, source)
        break
      }
    }
  }
  return shared
}

function validateManualGroup(group, sharedDocsRoot, sharedManuals) {
  if (typeof group !== 'string' || !GROUP_SLUG_RE.test(group)) {
    fail(`Invalid shared-docs group name ${JSON.stringify(group)}: must match ${GROUP_SLUG_RE}`)
  }

  const groupDir = path.join(sharedDocsRoot, group)
  let groupStat
  try {
    groupStat = fs.lstatSync(groupDir)
  } catch (error) {
    if (error.code === 'ENOENT') fail(`Shared-docs group directory not found: shared-docs/${group}`)
    throw error
  }
  if (groupStat.isSymbolicLink() || !groupStat.isDirectory()) {
    fail(`Shared-docs group path must be a regular directory: shared-docs/${group}`)
  }

  const manualPath = path.join(groupDir, 'manual.yaml')
  let manualStat
  try {
    manualStat = fs.lstatSync(manualPath)
  } catch (error) {
    if (error.code === 'ENOENT') fail(`Shared-docs group "${group}" is not a manual-layout group (missing shared-docs/${group}/manual.yaml)`)
    throw error
  }
  if (manualStat.isSymbolicLink() || !manualStat.isFile()) {
    fail(`manual.yaml must be a regular file: shared-docs/${group}/manual.yaml`)
  }

  let variablesText = '{}'
  const variablesPath = path.join(groupDir, 'Variables.json')
  try {
    const varStat = fs.lstatSync(variablesPath)
    if (varStat.isSymbolicLink() || !varStat.isFile()) {
      fail(`Variables.json must be a regular file: shared-docs/${group}/Variables.json`)
    }
    variablesText = fs.readFileSync(variablesPath, 'utf8')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }

  const variables = parseVariables(variablesText, { file: `shared-docs/${group}/Variables.json` })
  if ('errors' in variables) {
    fail(`Failed to parse shared-docs/${group}/Variables.json: ${variables.errors.map(error => `line ${error.line} ${error.code}: ${error.message}`).join('; ')}`)
  }

  const manualText = fs.readFileSync(manualPath, 'utf8')
  const registeredSharedIds = [...sharedManuals.keys()].sort(compareAscii)
  const parsed = parseManualConfig(manualText, {
    file: `shared-docs/${group}/manual.yaml`,
    manuals: registeredSharedIds,
    betaValues: BETA_VALUES,
    variables: variables.variables,
  })
  if ('errors' in parsed) {
    const unknownManualError = parsed.errors.find(error => error.code === 'CONFIG_MANUAL_UNKNOWN')
    if (unknownManualError) {
      fail(
        `shared-docs/${group}/manual.yaml: publish.manual is not registered as an active shared-source manual in packages/docs-tooling/src/manuals/registry.ts `
        + `(${unknownManualError.message}; registered shared manuals: ${registeredSharedIds.join(', ') || 'none'})`,
      )
    }
    fail(`Failed to parse shared-docs/${group}/manual.yaml: ${parsed.errors.map(error => `line ${error.line} ${error.code}: ${error.message}`).join('; ')}`)
  }

  const manualId = parsed.config.publish.manual
  const registeredSource = sharedManuals.get(manualId)
  const expectedSourceDir = `shared-docs/${group}`
  if (!registeredSource || registeredSource.sourceDir !== expectedSourceDir) {
    fail(
      `shared-docs/${group}/manual.yaml: publish.manual "${manualId}" is registered with sourceDir `
      + `${JSON.stringify(registeredSource?.sourceDir ?? null)}, expected ${JSON.stringify(expectedSourceDir)}`,
    )
  }

  return group
}

function discoverManualGroups({
  sharedDocsRoot = path.join(REPOSITORY_ROOT, 'shared-docs'),
  group,
  registry = manualRegistry,
  outPath,
} = {}) {
  const sharedManuals = sharedManualSources(registry)
  let groups

  if (group !== undefined) {
    groups = [validateManualGroup(group, sharedDocsRoot, sharedManuals)]
  } else {
    let rootStat
    try {
      rootStat = fs.lstatSync(sharedDocsRoot)
    } catch (error) {
      if (error.code === 'ENOENT') fail(`shared-docs directory not found: ${sharedDocsRoot}`)
      throw error
    }
    if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
      fail(`shared-docs root must be a regular directory: ${sharedDocsRoot}`)
    }

    const discovered = []
    const entries = fs.readdirSync(sharedDocsRoot, { withFileTypes: true })
    for (const entry of entries) {
      if (entry.isSymbolicLink()) {
        fail(`Symbolic link is not allowed under shared-docs/: ${entry.name}`)
      }
      if (!entry.isDirectory()) continue
      const manualPath = path.join(sharedDocsRoot, entry.name, 'manual.yaml')
      try {
        fs.lstatSync(manualPath)
      } catch (error) {
        if (error.code === 'ENOENT') continue
        throw error
      }
      discovered.push(validateManualGroup(entry.name, sharedDocsRoot, sharedManuals))
    }

    const discoveredSet = new Set(discovered)
    const missingRegistered = []
    for (const [manualId, source] of sharedManuals.entries()) {
      const match = /^shared-docs\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(source?.sourceDir || '')
      if (!match) {
        fail(
          `Registered active shared manual "${manualId}" has invalid sourceDir ${JSON.stringify(source?.sourceDir ?? null)} `
          + '(expected "shared-docs/<group>")',
        )
      }
      const expectedGroup = match[1]
      if (!discoveredSet.has(expectedGroup)) {
        missingRegistered.push(`${expectedGroup} (manual "${manualId}", missing shared-docs/${expectedGroup}/manual.yaml)`)
      }
    }
    if (missingRegistered.length > 0) {
      missingRegistered.sort(compareAscii)
      fail(
        `Registered active shared manual(s) not discovered under ${sharedDocsRoot}: ${missingRegistered.join(', ')}`,
      )
    }

    discovered.sort(compareAscii)
    if (discovered.length === 0) {
      fail(`No manual-layout shared-docs groups found under ${sharedDocsRoot}`)
    }
    groups = discovered
  }

  if (outPath !== undefined) {
    if (typeof outPath !== 'string' || !outPath.trim()) fail(usage())
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true })
    fs.writeFileSync(outPath, `${JSON.stringify(groups)}\n`, 'utf8')
  }

  return groups
}

function parseCliArgs(argv) {
  const options = {}
  const allowed = new Set(['group', 'out', 'shared-docs-root'])
  for (let index = 0; index < argv.length; index += 2) {
    const flag = argv[index]
    const value = argv[index + 1]
    if (!flag.startsWith('--') || value === undefined) fail(usage())
    const key = flag.slice(2)
    if (!allowed.has(key) || Object.hasOwn(options, key)) fail(usage())
    options[key] = value
  }
  return {
    group: options.group,
    outPath: options.out,
    sharedDocsRoot: options['shared-docs-root'],
  }
}

function main(argv = process.argv.slice(2)) {
  const options = parseCliArgs(argv)
  const groups = discoverManualGroups(options)
  if (options.outPath === undefined) {
    process.stdout.write(`${JSON.stringify(groups)}\n`)
  }
}

if (require.main === module) {
  try {
    main()
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}

module.exports = {
  discoverManualGroups,
  parseCliArgs,
  sharedManualSources,
  validateManualGroup,
}

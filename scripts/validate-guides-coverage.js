#!/usr/bin/env node
'use strict'

const fs = require('node:fs')
const path = require('node:path')

function collectSidebarIds(sidebar) {
  const ids = new Set()
  function visit(items) {
    for (const item of items || []) {
      if ((item.type === 'doc' || item.type === 'ref') && item.id) ids.add(item.id)
      if (item.link?.type === 'doc' && item.link.id) ids.add(item.link.id)
      if (Array.isArray(item.items)) visit(item.items)
    }
  }
  visit(sidebar)
  return ids
}

function standaloneSidebar(contents) {
  const match = contents.match(/^---\s*\n([\s\S]*?)\n---/)
  if (!match) return false
  const sidebar = match[1].match(/^displayed_sidebar:\s*['"]?([^'"\s]+)['"]?\s*$/m)?.[1]
  return sidebar === 'releasesSidebar'
}

function collectGeneratedDocInventory(outputDir, idPrefix) {
  const ids = new Set()
  const standaloneIds = new Set()
  function visit(relative = '') {
    const directory = path.join(outputDir, relative)
    if (!fs.existsSync(directory)) return
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const child = path.posix.join(relative.replaceAll(path.sep, '/'), entry.name)
      if (entry.isDirectory()) visit(child)
      else if (entry.isFile() && /\.mdx?$/.test(entry.name)) {
        const contents = fs.readFileSync(path.join(outputDir, child), 'utf8')
        const id = path.posix.join(idPrefix, child.replace(/\.mdx?$/, ''))
        ids.add(id)
        if (standaloneSidebar(contents)) standaloneIds.add(id)
      }
    }
  }
  visit()
  return { ids, standaloneIds }
}

function collectGeneratedDocIds(outputDir, idPrefix) {
  return collectGeneratedDocInventory(outputDir, idPrefix).ids
}

function validateGuidesCoverage({ outputDir, idPrefix = 'tutorials', sidebar, extraSidebars = [], ignoredGeneratedIds = [] }) {
  const { ids: generated, standaloneIds } = collectGeneratedDocInventory(outputDir, idPrefix)
  const combinedSidebar = Array.isArray(extraSidebars) && extraSidebars.length > 0
    ? [...(sidebar || []), ...extraSidebars.flatMap(items => (Array.isArray(items) ? items : []))]
    : sidebar
  const sidebarIds = collectSidebarIds(combinedSidebar)
  const ignored = new Set(ignoredGeneratedIds)
  const missingFromSidebar = [...generated].filter(id => !ignored.has(id) && !standaloneIds.has(id) && !sidebarIds.has(id)).sort()
  const missingGeneratedFiles = [...sidebarIds].filter(id => id.startsWith(`${idPrefix}/`) && !generated.has(id)).sort()
  if (missingFromSidebar.length || missingGeneratedFiles.length) {
    throw new Error([
      'Guides coverage mismatch:',
      `generated docs: ${generated.size}`,
      `sidebar docs/refs: ${sidebarIds.size}`,
      `missing from sidebar: ${missingFromSidebar.length}${missingFromSidebar.length ? ` (${missingFromSidebar.slice(0, 5).join(', ')})` : ''}`,
      `missing generated files: ${missingGeneratedFiles.length}${missingGeneratedFiles.length ? ` (${missingGeneratedFiles.slice(0, 5).join(', ')})` : ''}`,
    ].join(' '))
  }
  return { generatedDocs: generated.size, sidebarDocs: sidebarIds.size, missingFromSidebar, missingGeneratedFiles }
}

function coverageConfigs(site) {
  if (!['en', 'zh-CN'].includes(site)) throw new Error(`Unsupported Guides site: ${site}`)
  return [
    {
      outputDir: `content/${site}/guides/tutorials`,
      idPrefix: 'tutorials',
      sidebarPath: `generated/${site}/sidebars/guides.sidebar.js`,
      optionalSidebarPaths: [`generated/${site}/sidebars/releases.sidebar.js`],
      kind: 'cloud',
    },
    { outputDir: `content/${site}/byoc/tutorials`, idPrefix: 'tutorials', sidebarPath: `generated/${site}/sidebars/guides-byoc.sidebar.js`, kind: 'byoc' },
  ]
}

function loadOptionalSidebar(sidebarPath, loadSidebar, checkDiskExistence) {
  if (checkDiskExistence && !fs.existsSync(path.resolve(sidebarPath))) return null
  try {
    const loaded = loadSidebar(sidebarPath)
    return Array.isArray(loaded) ? loaded : null
  } catch (error) {
    if (error?.code === 'MODULE_NOT_FOUND' || error?.code === 'ENOENT') return null
    throw error
  }
}

function validateGuidesSite({ site, configs = coverageConfigs(site), loadSidebar }) {
  const useDefaultLoader = typeof loadSidebar !== 'function'
  const effectiveLoadSidebar = useDefaultLoader
    ? sidebarPath => require(path.resolve(sidebarPath))
    : loadSidebar
  const results = []
  for (const config of configs) {
    const sidebar = effectiveLoadSidebar(config.sidebarPath)
    const extraSidebars = (config.optionalSidebarPaths || [])
      .map(extraPath => loadOptionalSidebar(extraPath, effectiveLoadSidebar, useDefaultLoader))
      .filter(Boolean)
    const ignoredGeneratedIds = config.kind === 'cloud' ? ['tutorials/home'] : []
    const result = validateGuidesCoverage({ ...config, sidebar, extraSidebars, ignoredGeneratedIds })
    if (site === 'zh-CN' && config.kind === 'cloud') {
      const generated = collectGeneratedDocIds(config.outputDir, config.idPrefix)
      const sidebarIds = collectSidebarIds(sidebar)
      if (![...generated].some(id => id.startsWith('tutorials/tools/'))) {
        throw new Error('Chinese Cloud Guides must include Tools content under tutorials/tools')
      }
      if (![...sidebarIds].some(id => id.startsWith('tutorials/tools/'))) {
        throw new Error('Chinese Tools content is unreachable from the Cloud Guides sidebar')
      }
    }
    results.push({ ...config, ...result })
  }
  return results
}

if (require.main === module) {
  try {
    const argv = process.argv.slice(2)
    if (argv.length !== 2 || argv[0] !== '--site') throw new Error('Usage: validate-guides-coverage.js --site <en|zh-CN>')
    for (const result of validateGuidesSite({
      site: argv[1],
      loadSidebar(sidebarPath) {
        delete require.cache[require.resolve(path.resolve(sidebarPath))]
        return require(path.resolve(sidebarPath))
      },
    })) {
      console.log(`[guides-coverage] ${result.sidebarPath}: ${result.generatedDocs} generated docs covered`)
    }
  } catch (error) { console.error(error.message); process.exitCode = 1 }
}

module.exports = { collectSidebarIds, collectGeneratedDocIds, coverageConfigs, validateGuidesCoverage, validateGuidesSite }

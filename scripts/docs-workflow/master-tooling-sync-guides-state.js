'use strict'

const SHA40_RE = /^[0-9a-f]{40}$/u
const PUBLISH_STATE_PATH = 'generated/guides-publish-state.json'
const MASTER_TOOLING_SYNC_CONTRACT_PATH = 'deploy/contracts/master-tooling-sync.json'

function requireSha40(value, label) {
  if (typeof value !== 'string' || !SHA40_RE.test(value)) {
    throw new Error(`${label} must be a lowercase 40-character hexadecimal Git SHA`)
  }
  return value
}

// Check the workflow's repository-relative lists before the pre-install path
// can skip the planner. The planner also rejects non-strings and controls.
function validOwnershipPaths(paths) {
  if (!Array.isArray(paths) || !paths.length) return false
  const seen = new Set()
  for (const entry of paths) {
    if (typeof entry !== 'string' || /[\x00-\x1f\x7f]/u.test(entry)) return false
    const relative = entry.trim().replaceAll('\\', '/').replace(/^\.\//u, '')
    if (relative.startsWith('/') || relative.includes('..')) return false
    const normalized = relative.split('/').filter(part => part && part !== '.').join('/')
    if (!normalized || seen.has(normalized)) return false
    seen.add(normalized)
  }
  return true
}

// Run the same commit reads before dependency setup and in the publisher.
// The caller supplies its Git runner so publication retains its sanitized environment.
function createGuidesStateReader(git) {
  function readGitBlobUtf8(repositoryRoot, commitSha, relativePath) {
    const result = git(repositoryRoot, ['show', `${commitSha}:${relativePath}`], { allowFailure: true })
    if (result.status !== 0) return null
    return result.stdout
  }

  function readPublishStateFromCommit(repositoryRoot, commitSha, { strict = false } = {}) {
    // Only a proven absence may bootstrap. A corrupt blob or failed Git read must
    // never silently move the publication watermark to a tooling sync commit.
    if (strict) {
      const entry = git(repositoryRoot, ['ls-tree', commitSha, '--', PUBLISH_STATE_PATH]).stdout
      if (!entry) return null
      if (!entry.startsWith('100644 blob ')) throw new Error('Invalid Guides publish state file type')
    }
    const raw = strict
      ? git(repositoryRoot, ['show', `${commitSha}:${PUBLISH_STATE_PATH}`]).stdout
      : readGitBlobUtf8(repositoryRoot, commitSha, PUBLISH_STATE_PATH)
    if (!strict && !raw) return null
    try {
      const parsed = JSON.parse(raw)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || parsed.schema_version !== 1) {
        throw new Error('Invalid Guides publish state schema')
      }
      return parsed
    } catch (error) {
      if (strict) throw new Error('Invalid Guides publish state', { cause: error })
      return null
    }
  }

  function isCommitAncestor(repositoryRoot, ancestorSha, descendantSha) {
    if (!SHA40_RE.test(ancestorSha || '') || !SHA40_RE.test(descendantSha || '')) return false
    const exists = git(repositoryRoot, ['cat-file', '-e', `${ancestorSha}^{commit}`], { allowFailure: true })
    if (exists.status !== 0) return false
    const relation = git(repositoryRoot, ['merge-base', '--is-ancestor', ancestorSha, descendantSha], {
      allowFailure: true,
    })
    return relation.status === 0
  }

  function resolveDiffBase({ repositoryRoot, masterSha, devBaselineSha, explicitBaseMasterSha = null, publishState = null }) {
    if (explicitBaseMasterSha) {
      const verified = requireSha40(explicitBaseMasterSha, 'baseMasterSha')
      if (!isCommitAncestor(repositoryRoot, verified, masterSha)) {
        throw new Error(`Explicit baseMasterSha ${verified} is not an ancestor of masterSha ${masterSha}`)
      }
      return {
        baseMasterSha: verified,
        source: 'explicit',
        forceBootstrap: false,
      }
    }
    if (publishState && SHA40_RE.test(publishState.last_published_master_sha || '')) {
      if (isCommitAncestor(repositoryRoot, publishState.last_published_master_sha, masterSha)) {
        return {
          baseMasterSha: publishState.last_published_master_sha,
          source: 'publish_state',
          forceBootstrap: false,
        }
      }
    }
    const mergeBase = git(repositoryRoot, ['merge-base', devBaselineSha, masterSha], { allowFailure: true })
    if (mergeBase.status === 0 && SHA40_RE.test(mergeBase.stdout.trim())) {
      return {
        baseMasterSha: mergeBase.stdout.trim(),
        source: 'merge_base',
        forceBootstrap: false,
      }
    }
    return {
      baseMasterSha: null,
      source: 'bootstrap',
      forceBootstrap: true,
    }
  }

  function productionDiffBase(repositoryRoot, masterSha, devBaselineSha, publishState) {
    if (!isCommitAncestor(repositoryRoot, masterSha, devBaselineSha)) {
      throw new Error('The selected master must first be synchronized into dev')
    }
    if (!publishState) {
      // Sync has already merged master into dev, so a merge-base diff would be
      // empty even if no Guides have ever been published.
      return { baseMasterSha: null, source: 'bootstrap', forceBootstrap: true }
    }
    const baseMasterSha = requireSha40(publishState.last_published_master_sha, 'last_published_master_sha')
    const previousDev = requireSha40(publishState.dev_baseline_sha, 'dev_baseline_sha')
    if (!isCommitAncestor(repositoryRoot, baseMasterSha, masterSha) ||
        !isCommitAncestor(repositoryRoot, baseMasterSha, previousDev) ||
        !isCommitAncestor(repositoryRoot, previousDev, devBaselineSha) ||
        git(repositoryRoot, ['cat-file', '-t', baseMasterSha]).stdout.trim() !== 'commit' ||
        git(repositoryRoot, ['cat-file', '-t', previousDev]).stdout.trim() !== 'commit') {
      throw new Error('Guides publish state is not bound to the selected master and dev history')
    }
    const sites = [publishState.sites?.en, publishState.sites?.['zh-CN']]
    if (!['guides-only', 'mixed'].includes(publishState.route) ||
        typeof publishState.updated_at !== 'string' || !Number.isFinite(Date.parse(publishState.updated_at)) ||
        !sites.some(site => site?.affected) ||
        sites.some(site => typeof site?.affected !== 'boolean' || typeof site?.published !== 'boolean' ||
          (site.affected
            ? typeof site.toc_tree_sha256 !== 'string' || !/^[a-f0-9]{64}$/u.test(site.toc_tree_sha256)
            : site.published))) {
      throw new Error('Invalid Guides publish state metadata')
    }
    return { baseMasterSha, source: 'publish_state', forceBootstrap: false }
  }

  function loadOwnershipContractFromCommit(repositoryRoot, masterSha) {
    const raw = readGitBlobUtf8(repositoryRoot, masterSha, MASTER_TOOLING_SYNC_CONTRACT_PATH)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    return {
      devOwnedPaths: Array.isArray(parsed.devOwnedPaths) ? parsed.devOwnedPaths : undefined,
      masterAuthoritativePaths: Array.isArray(parsed.masterAuthoritativePaths)
        ? parsed.masterAuthoritativePaths
        : undefined,
    }
  }

  function readBaseline({ repositoryRoot, masterSha, devBaselineSha, production, explicitBaseMasterSha }) {
    const previousState = readPublishStateFromCommit(repositoryRoot, devBaselineSha, { strict: production })
    const diffBase = production
      ? productionDiffBase(repositoryRoot, masterSha, devBaselineSha, previousState)
      : resolveDiffBase({ repositoryRoot, masterSha, devBaselineSha, explicitBaseMasterSha, publishState: previousState })
    return { previousState, diffBase }
  }

  function requireProductionOwnership(repositoryRoot, masterSha) {
    const ownership = loadOwnershipContractFromCommit(repositoryRoot, masterSha)
    if (!validOwnershipPaths(ownership?.devOwnedPaths) || !validOwnershipPaths(ownership?.masterAuthoritativePaths)) {
      throw new Error('Production Guides require the selected master ownership contract')
    }
    return ownership
  }

  return { readBaseline, requireProductionOwnership, readPublishStateFromCommit, resolveDiffBase, loadOwnershipContractFromCommit }
}

module.exports = { PUBLISH_STATE_PATH, requireSha40, createGuidesStateReader }

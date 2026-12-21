import { existsSync } from 'node:fs'
import {
  loadTocGuidesControlPlane,
  loadTocGuidesControlPlaneFromGit,
  type LoadedTocGuidesControlPlane,
} from '../../toc/adapters/control-plane'
import {
  toGuidesRecords,
  type GuidesControlPlaneSource,
} from '../../toc/core/control-plane'
import { createGuidesSnapshot } from './guides-snapshot'
import {
  detectGuidesControlPlaneSource,
  GUIDES_SHARED_ACTIVE_PATH,
  GUIDES_TOC_DIR,
  GUIDES_TOC_EXPORT_ROOTS,
  GUIDES_TOC_INDEX_PATH,
  loadTocGuidesControlPlaneFromStore,
  tocBaseAppToken,
  tocRecordId,
  tocTableId,
  type DetectGuidesControlPlaneSourceOptions,
  type LoadTocGuidesControlPlaneFromStoreOptions,
  type TocBlobStoreLike,
} from './toc-guides-store'
import type { GuidesBase, GuidesRecord } from './types'

export type {
  DetectGuidesControlPlaneSourceOptions,
  GuidesControlPlaneSource,
  LoadedTocGuidesControlPlane,
  LoadTocGuidesControlPlaneFromStoreOptions,
  TocBlobStoreLike,
}
export {
  detectGuidesControlPlaneSource,
  GUIDES_SHARED_ACTIVE_PATH,
  GUIDES_TOC_DIR,
  GUIDES_TOC_EXPORT_ROOTS,
  GUIDES_TOC_INDEX_PATH,
  loadTocGuidesControlPlaneFromStore,
  tocBaseAppToken,
  tocRecordId,
  tocTableId,
}

export interface GuidesControlPlaneAdapter extends GuidesBase {
  readonly source: GuidesControlPlaneSource
  loadControlPlane(): Promise<LoadedTocGuidesControlPlane | null>
}

export interface CreateGuidesControlPlaneAdapterOptions {
  readonly source?: string
  readonly repositoryRoot?: string
  readonly devRoot: string
  readonly masterCommit?: string
  readonly devCommit?: string
  readonly env?: NodeJS.ProcessEnv
  readonly checkOrphans?: boolean
}

/**
 * Create a lazy, cached `GuidesBase` adapter backed by either the Git TOC control plane
 * (`toc/en/guides/*.yaml`) or the legacy Feishu snapshot (`guides-uat-last-success.json`).
 */
export function createGuidesControlPlaneAdapter(
  options: CreateGuidesControlPlaneAdapterOptions,
): GuidesControlPlaneAdapter {
  const {
    source: explicitSource,
    repositoryRoot,
    devRoot,
    masterCommit,
    devCommit,
    env = process.env,
    checkOrphans = false,
  } = options

  const source = detectGuidesControlPlaneSource({
    source: explicitSource,
    repositoryRoot,
    devRoot,
    ...(masterCommit && repositoryRoot ? { masterRepository: repositoryRoot, masterCommit } : {}),
    ...(devCommit ? { devRepository: devRoot, devCommit } : {}),
    env,
  })

  if (source === 'feishu-snapshot') {
    let snapshotBase: GuidesBase | null = null
    return {
      source,
      async loadControlPlane() {
        return null
      },
      async getRecords(): Promise<GuidesRecord[]> {
        if (!snapshotBase) snapshotBase = createGuidesSnapshot(devRoot)
        return snapshotBase.getRecords()
      },
    }
  }

  let loadedPromise: Promise<LoadedTocGuidesControlPlane> | null = null
  let recordsPromise: Promise<GuidesRecord[]> | null = null

  const loadControlPlane = async (): Promise<LoadedTocGuidesControlPlane> => {
    if (!loadedPromise) {
      if (!repositoryRoot) {
        throw new Error('GUIDES_TOC_SOURCE=git requires repositoryRoot containing toc/en/guides/')
      }
      loadedPromise = masterCommit
        ? loadTocGuidesControlPlaneFromGit({
            site: 'en',
            masterRepository: repositoryRoot,
            masterCommit,
            ...(devCommit ? { devRepository: devRoot, devCommit } : {}),
            ...(existsSync(devRoot) ? { devRoot } : {}),
            checkOrphans,
          })
        : loadTocGuidesControlPlane({
            site: 'en',
            repositoryRoot,
            ...(existsSync(devRoot) ? { devRoot, baselineActiveRoot: devRoot } : {}),
            checkOrphans,
          })
    }
    return loadedPromise
  }

  return {
    source,
    loadControlPlane,
    async getRecords(): Promise<GuidesRecord[]> {
      if (!recordsPromise) {
        recordsPromise = loadControlPlane().then(loaded =>
          toGuidesRecords(loaded.view).map(record => ({
            ...record,
            publish_targets: [...record.publish_targets],
            output_paths: { ...record.output_paths },
          })),
        )
      }
      return structuredClone(await recordsPromise)
    },
  }
}

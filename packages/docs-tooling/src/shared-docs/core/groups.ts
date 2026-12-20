/** Shared-docs groups the whole pipeline accepts, from the engine gate through
 *  handoff validation to the production Lark lanes. One authority: a group here
 *  must have a seeded `shared-docs/<group>/` overlay, and every consumer below
 *  (adapters, lark scripts, receipt validation) derives its behavior from this
 *  list instead of a local literal. */
export const SHARED_DOC_GROUPS: readonly string[] = Object.freeze(['guides', 'node', 'rust', 'cpp', 'go', 'java', 'python'])
export function isSharedDocGroup(group: string): boolean {
  return SHARED_DOC_GROUPS.includes(group)
}

/** Groups whose published manual is not backed by an SDK source repository. `guides` is a
 * page-layout group with Lark sources, so there is no tree for cloud discovery to scan. */
const NON_SDK_GROUPS = new Set(['guides'])

/** Repository names that break the `milvus-sdk-<group>` convention. Everything else resolves
 * by convention, so a new manual group gets discovery with no registration beyond its manual. */
const SDK_REPOSITORY_OVERRIDES: Readonly<Record<string, string>> = Object.freeze({
  python: 'milvus-io/pymilvus',
  // The standalone milvus-sdk-go repository is deprecated (no cloud surface, dormant since
  // 2025-03); the living Go SDK is the client subtree of the Milvus monorepo. Discovery
  // clones the monorepo but scans only the subtree named by `sdkSourceSubpathFor`, so the
  // scan caps stay meaningful against a monorepo-sized checkout.
  go: 'milvus-io/milvus',
})

/** Monorepo-style SDKs need their scan narrowed to the subtree that actually is the SDK.
 * `undefined` means "the checkout root is the SDK" (scan it whole). */
const SDK_SOURCE_SUBPATHS: Readonly<Record<string, string>> = Object.freeze({
  go: 'client',
})

/**
 * The SDK repository a manual group's cloud-only pages describe.
 *
 * Discovery must work for a group that has no `cloud-source.yaml` yet, so the repository cannot
 * come from that file. The convention keeps future groups automatic; an override is only for a
 * name the convention cannot derive. `undefined` means "no source-side scan", never "scan the
 * docs repository": the docs tree says nothing about cloud-only code.
 */
export function sdkRepositoryFor(group: string): string | undefined {
  if (!isSharedDocGroup(group) || NON_SDK_GROUPS.has(group)) return undefined
  return SDK_REPOSITORY_OVERRIDES[group] ?? `milvus-io/milvus-sdk-${group}`
}

/** The checkout-relative subtree a group's SDK scan is narrowed to, when the repository is a
 * monorepo rather than a standalone SDK checkout. */
export function sdkSourceSubpathFor(group: string): string | undefined {
  if (!isSharedDocGroup(group) || NON_SDK_GROUPS.has(group)) return undefined
  return SDK_SOURCE_SUBPATHS[group]
}

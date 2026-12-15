import type { TocCompiledPageBinding, TocExpectedChannelRoutes } from './types.ts'

export interface ChannelRoutesOptions {
  /** Additional non-default locales (for example ['ja-JP']) to expand gated paths for. */
  includeLocales?: readonly string[]
}

function normalizeRoute(route: string): string {
  const trimmed = route.trim().replace(/\/+/g, '/').replace(/\/+$/, '')
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`
}

/**
 * Derive the exact expected `release-channel-routes.txt` (NEXT) and
 * `release-channel-retired-routes.txt` (RETIRE-IN-NEXT) route sets from compiled
 * TOC page bindings.
 *
 * Semantics mirror `apps/docs/plugins/release-channel-routes/index.js` and
 * `packages/docs-tooling/src/lark/larkDocWriter.js`:
 * - A hidden page emits no route and is excluded from both lists.
 * - A route with a `current` binding is live on both CURRENT and NEXT deployments.
 * - A same-route `retire-in-next` + `next` pair keeps the route 200 OK on both
 *   CURRENT (served by `retire-in-next`) and NEXT (served by `next`), so it
 *   appears in neither gate file (`navOnly` hides only the retired sidebar entry).
 * - A `retire-in-next` binding with `navOnly: true` (e.g. referenced by a NEXT
 *   shortcut link) stays 200 OK on NEXT and is excluded from `retiredRoutes`.
 */
export function deriveExpectedChannelRoutes(
  bindings: readonly TocCompiledPageBinding[],
  options: ChannelRoutesOptions = {},
): TocExpectedChannelRoutes {
  const active = bindings.filter(binding => !binding.hidden)
  const routeGroups = new Map<string, TocCompiledPageBinding[]>()

  for (const binding of active) {
    const route = normalizeRoute(binding.route)
    const group = routeGroups.get(route)
    if (group) group.push(binding)
    else routeGroups.set(route, [binding])
  }

  const nextSet = new Set<string>()
  const retiredSet = new Set<string>()

  for (const [route, group] of routeGroups) {
    const hasCurrent = group.some(item => item.channel === 'current')
    const hasNext = group.some(item => item.channel === 'next')
    const hasRetire = group.some(item => item.channel === 'retire-in-next')
    const hasNonNavOnlyRetire = group.some(item => item.channel === 'retire-in-next' && !item.navOnly)

    // Gate on CURRENT only when the route exists exclusively on NEXT.
    if (hasNext && !hasCurrent && !hasRetire) {
      nextSet.add(route)
    }

    // Gate on NEXT only when the route is retiring without any live NEXT/CURRENT
    // counterpart or navOnly keep-alive.
    if (hasNonNavOnlyRetire && !hasCurrent && !hasNext) {
      retiredSet.add(route)
    }
  }

  const locales = (options.includeLocales ?? []).filter(Boolean)
  const expandLocales = (routes: ReadonlySet<string>): string[] => {
    const expanded = new Set<string>()
    for (const route of routes) {
      expanded.add(route)
      for (const locale of locales) {
        const cleanLocale = locale.replace(/^\/+|\/+$/g, '')
        if (cleanLocale) {
          expanded.add(`/${cleanLocale}${route}`)
        }
      }
    }
    return [...expanded].sort()
  }

  return {
    nextRoutes: expandLocales(nextSet),
    retiredRoutes: expandLocales(retiredSet),
  }
}

export function formatChannelRoutesFile(routes: readonly string[]): string {
  return routes.length > 0 ? `${routes.join('\n')}\n` : ''
}

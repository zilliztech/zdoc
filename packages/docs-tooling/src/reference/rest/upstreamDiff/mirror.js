// Structure-mirror support for the 2026-10-30 merge model (design:
// tmp/2026-10-30-pr964-review-and-refresh-policy-fix.md): structure follows the
// upstream spec wholesale, prose follows the fragments. One implementation is
// shared by all three consumers so the merge is computed exactly once and can
// be VERIFIED BY RECOMPUTATION:
//   - diff.js   embeds the deep-resolved upstream subtree on mirror/added-field
//               entries (change.after) so no downstream step needs the spec
//   - assembler.js merges fragment prose into that subtree (the change-set value)
//   - applier.js  recomputes the same merge from the live fragment and fails
//                 closed unless the submitted value matches it exactly

const {isDeepStrictEqual} = require('node:util')

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

function isPlainObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// Doc-owned keys: the fragment side wins these wherever a matching node exists.
// Everything else in a mirrored subtree is upstream API truth.
const DOC_OWNED_KEYS = new Set(['description', 'example', 'summary'])
const isDocOwnedKey = key => DOC_OWNED_KEYS.has(key) || key.startsWith('x-')

// Opaque containers (the Go extractor's x-milvus-opaque marker) are extractor
// blind spots: generic maps forward their entries to gRPC verbatim (params.
// enableDynamicField, elementTypeParams.max_length) and interface{}/
// json.RawMessage accept arbitrary JSON, so the skeleton asserts nothing
// about their content. The fragment's hand-authored documentation is the
// authority below an opaque node — a mirror must never retire it as
// upstream-deleted. overlayOpaque substitutes the local subtree wherever the
// upstream is blind: comparisons see equal content below the boundary, the
// retirement walkers stop there, and produced mirror values carry the local
// documentation. Subtree positions the local side does not have keep the
// upstream shape (the marker is stripped before a value rides into a
// fragment).
const OPAQUE_KEY = 'x-milvus-opaque'
// Grounding-evidence marker (the extractor's captured Go field comment): the
// diff harvests it onto its entries before anything else sees the subtree, and
// stripOpaqueMarkers keeps stripping it defensively so no tooling marker ever
// rides into a fragment even if a future caller forgets to harvest first.
const UPSTREAM_COMMENT_KEY = 'x-upstream-comment'
// Entry-level sibling marker (the extractor's verbatim validation literals
// from the request struct's receiver methods). The skeleton attaches it to
// the operation's bare $ref request-schema node, which reference resolution
// would swallow — so its harvest walks the RAW upstream node, and the same
// defensive stripping applies.
const UPSTREAM_VALIDATION_KEY = 'x-upstream-validation'
// Comparison-only terminal markers for the safe resolver. They exist only in
// in-memory diff views (never in a fragment or a change-set value): a recursive
// reference cannot be inlined into a self-contained mirror, but the diff still
// has to answer whether the two recursive shapes drifted. `$cycle` records the
// reference a resolution path re-entered; `$depth` is the pathological-depth
// backstop. comparisonProjection canonicalises true cycles (their targets were
// compared where the recursion re-entered) while keeping depth markers at the
// depth they hit, so two oversized subtrees only compare equal at the same depth.
const COMPARISON_CYCLE_KEY = '$cycle'
const COMPARISON_DEPTH_KEY = '$depth'

function overlayOpaque(upstreamNode, localNode) {
    if (Array.isArray(upstreamNode)) {
        return upstreamNode.map((member, index) => overlayOpaque(member, Array.isArray(localNode) ? localNode[index] : undefined))
    }
    if (!isPlainObject(upstreamNode)) return upstreamNode
    if (upstreamNode[OPAQUE_KEY] === true) {
        return isPlainObject(localNode) ? structuredClone(localNode) : structuredClone(upstreamNode)
    }
    const result = {}
    for (const [key, child] of Object.entries(upstreamNode)) {
        if (key === 'properties' && isPlainObject(child)) {
            const localProperties = isPlainObject(localNode?.properties) ? localNode.properties : {}
            result[key] = Object.fromEntries(Object.entries(child).map(([name, property]) => [name, overlayOpaque(property, localProperties[name])]))
        } else if ((key === 'items' || key === 'additionalProperties') && isPlainObject(child)) {
            const localChild = isPlainObject(localNode?.[key]) ? localNode[key] : undefined
            result[key] = overlayOpaque(child, localChild)
        } else if ((key === 'oneOf' || key === 'anyOf' || key === 'prefixItems' || key === 'allOf') && Array.isArray(child)) {
            const localMembers = Array.isArray(localNode?.[key]) ? localNode[key] : []
            result[key] = child.map((member, index) => overlayOpaque(member, localMembers[index]))
        } else {
            result[key] = child
        }
    }
    return result
}

function stripOpaqueMarkers(node) {
    if (Array.isArray(node)) return node.map(stripOpaqueMarkers)
    if (!isPlainObject(node)) return node
    const result = {}
    for (const [key, child] of Object.entries(node)) {
        if (key === OPAQUE_KEY || key === UPSTREAM_COMMENT_KEY || key === UPSTREAM_VALIDATION_KEY) continue
        // Comparison-only terminal markers: the fallback views are the only
        // place they exist, and nothing should ever route those views into a
        // fragment, but stripping them here keeps that guarantee defensive
        // rather than incidental.
        if (key === COMPARISON_CYCLE_KEY || key === COMPARISON_DEPTH_KEY) continue
        result[key] = stripOpaqueMarkers(child)
    }
    return result
}

// API-truth projection: the subtree with every doc-owned key stripped at every
// depth. Two properties with equal projections carry identical structure and
// constraints; any difference (a type, a nested items/properties swap, a new
// nested field, a required member) is structural and must mirror.
function apiProjection(value) {
    if (Array.isArray(value)) return value.map(apiProjection)
    if (!isPlainObject(value)) return value
    const result = {}
    for (const [key, child] of Object.entries(value)) {
        if (isDocOwnedKey(key)) continue
        result[key] = apiProjection(child)
    }
    return result
}

// required is a membership set, not an array: JSON Schema says nothing about
// its order, and the extractor emits it alphabetically while fragments follow
// the prose's reading order. Sorting it before comparison keeps an order-only
// difference from proposing (or re-proposing) a mirror; the mirrored value
// itself keeps the upstream order.
function sortRequiredMembers(value) {
    if (Array.isArray(value)) return value.map(sortRequiredMembers)
    if (!isPlainObject(value)) return value
    const result = {}
    for (const [key, child] of Object.entries(value)) {
        result[key] = key === 'required' && Array.isArray(child)
            ? [...child].sort()
            : sortRequiredMembers(child)
    }
    return result
}

// A true cycle is a terminal state of the comparison, not a value: two
// recursive subtrees that re-enter at the same position have already had the
// re-entered node's shape compared one level up, so the target name itself
// carries no additional truth (fragments may model recursion through their own
// component names). Depth markers stay distinguishable by depth.
function canonicalizeComparisonMarkers(value) {
    if (Array.isArray(value)) return value.map(canonicalizeComparisonMarkers)
    if (!isPlainObject(value)) return value
    if (COMPARISON_CYCLE_KEY in value) return {[COMPARISON_CYCLE_KEY]: true}
    const result = {}
    for (const [key, child] of Object.entries(value)) result[key] = canonicalizeComparisonMarkers(child)
    return result
}

// The equality view for a mirror decision. apiProjection drops doc-owned keys;
// structure-only sources additionally drop scalar constraints the extractor
// cannot speak to. required is compared as a set, and comparison-only cycle
// markers are canonicalised so recursive subtrees can be compared at all.
function comparisonProjection(value, {structureOnly = false} = {}) {
    const normalized = structureOnly ? stripScalarConstraints(value) : value
    return canonicalizeComparisonMarkers(sortRequiredMembers(apiProjection(normalized)))
}

// Deep-resolve $ref (and allOf merges) at every node of a subtree so a mirror
// value is self-contained: it must survive copy into a fragment without
// dragging upstream component references along. Recursive upstream shapes
// (self-referential components — milvus nested struct fields, sub-aggregations)
// have no finite inlined form, so a reference that re-enters its own resolution
// path fails closed deterministically; the depth limit stays as the backstop
// for pathological finite chains.
//
// A one-member oneOf/anyOf admits exactly what its member admits, so it is
// the same wrapper as a one-member allOf — fragments use either to document a
// referenced schema beside its own description — and merges the same way.
// Left unmerged, a wrapped parameter never equals the upstream's plain object
// and the diff proposes a mirror on every run. Scenario branches always carry
// two or more members and stay arrays.
function resolveSchemaDeep(document, schema, depth = 0, resolving = new Set()) {
    if (depth > 16) fail('REST_UPSTREAM_MIRROR_REF_CYCLE', 'mirror subtree exceeds the reference depth limit')
    if (Array.isArray(schema)) return schema.map(item => resolveSchemaDeep(document, item, depth + 1, resolving))
    if (!isPlainObject(schema)) return schema
    let effective = schema
    let onPath = false
    if (typeof schema.$ref === 'string') {
        if (!schema.$ref.startsWith('#/')) fail('REST_UPSTREAM_MIRROR_REF_UNSUPPORTED', schema.$ref)
        if (resolving.has(schema.$ref)) fail('REST_UPSTREAM_MIRROR_REF_CYCLE', `recursive reference ${schema.$ref} cannot be inlined into a self-contained mirror value`)
        let target = document
        for (const token of schema.$ref.slice(2).split('/').map(token => token.replace(/~1/g, '/').replace(/~0/g, '~'))) {
            target = target === null || typeof target !== 'object' ? undefined : Array.isArray(target) ? target[Number(token)] : target[token]
        }
        if (target === undefined) fail('REST_UPSTREAM_MIRROR_REF_DANGLING', schema.$ref)
        const {$ref, ...siblings} = schema
        effective = {...(isPlainObject(target) ? target : {}), ...siblings}
        resolving.add(schema.$ref)
        onPath = true
    }
    try {
        for (const combinator of ['oneOf', 'anyOf']) {
            const members = effective[combinator]
            if (Array.isArray(members) && members.length === 1 && isPlainObject(members[0])) {
                const {[combinator]: single, ...rest} = effective
                effective = {...rest, allOf: [...(Array.isArray(rest.allOf) ? rest.allOf : []), ...single]}
            }
        }
        if (Array.isArray(effective.allOf)) {
            const merged = {...effective}
            delete merged.allOf
            for (const member of effective.allOf) {
                const resolvedMember = resolveSchemaDeep(document, member, depth + 1, resolving)
                if (!isPlainObject(resolvedMember)) continue
                for (const [key, value] of Object.entries(resolvedMember)) {
                    if (key === 'properties' && isPlainObject(merged.properties) && isPlainObject(value)) {
                        merged.properties = {...value, ...merged.properties}
                    } else if (key === 'required' && Array.isArray(merged.required) && Array.isArray(value)) {
                        merged.required = [...new Set([...value, ...merged.required])]
                    } else if (!(key in merged)) {
                        merged[key] = value
                    }
                }
            }
            effective = merged
        }
        const result = {}
        for (const [key, child] of Object.entries(effective)) {
            if (key === 'allOf') continue
            if (key === 'properties' && isPlainObject(child)) {
                result[key] = Object.fromEntries(Object.entries(child).map(([name, property]) => [name, resolveSchemaDeep(document, property, depth + 1, resolving)]))
            } else if ((key === 'items' || key === 'additionalProperties') && isPlainObject(child)) {
                result[key] = resolveSchemaDeep(document, child, depth + 1, resolving)
            } else if ((key === 'oneOf' || key === 'anyOf' || key === 'prefixItems') && Array.isArray(child)) {
                result[key] = child.map(member => resolveSchemaDeep(document, member, depth + 1, resolving))
            } else {
                result[key] = child
            }
        }
        return result
    } finally {
        if (onPath) resolving.delete(schema.$ref)
    }
}

// The comparison-only mirror of resolveSchemaDeep: the same inlining rules
// (one-member combinator merge, allOf merge, $ref expansion) but a recursive
// reference becomes a terminal marker instead of failing the whole subtree.
// Used only when the real deep resolution hit a cycle — the mirror value stays
// null (no finite inlined form exists), but the drift question is still
// answerable: the two sides resolve with identical rules, so a recursion that
// re-enters at the same position compares as an equal marker, while a
// reference that terminates one level earlier than its counterpart stays a
// visible structural difference.
function resolveSchemaDeepSafe(document, schema, depth = 0, resolving = new Set(), shared = null) {
    if (depth > 16) return {[COMPARISON_DEPTH_KEY]: depth}
    if (Array.isArray(schema)) return schema.map(item => resolveSchemaDeepSafe(document, item, depth + 1, resolving, shared))
    if (!isPlainObject(schema)) return schema
    let effective = schema
    let onPath = false
    if (typeof schema.$ref === 'string') {
        if (!schema.$ref.startsWith('#/')) fail('REST_UPSTREAM_MIRROR_REF_UNSUPPORTED', schema.$ref)
        if (resolving.has(schema.$ref)) return {[COMPARISON_CYCLE_KEY]: schema.$ref}
        let target = document
        for (const token of schema.$ref.slice(2).split('/').map(token => token.replace(/~1/g, '/').replace(/~0/g, '~'))) {
            target = target === null || typeof target !== 'object' ? undefined : Array.isArray(target) ? target[Number(token)] : target[token]
        }
        if (target === undefined && shared) {
            target = shared
            for (const token of schema.$ref.slice(2).split('/').map(token => token.replace(/~1/g, '/').replace(/~0/g, '~'))) {
                target = target === null || typeof target !== 'object' ? undefined : Array.isArray(target) ? target[Number(token)] : target[token]
            }
        }
        if (target === undefined) fail('REST_UPSTREAM_MIRROR_REF_DANGLING', schema.$ref)
        const {$ref, ...siblings} = schema
        effective = {...(isPlainObject(target) ? target : {}), ...siblings}
        resolving.add(schema.$ref)
        onPath = true
    }
    try {
        for (const combinator of ['oneOf', 'anyOf']) {
            const members = effective[combinator]
            if (Array.isArray(members) && members.length === 1 && isPlainObject(members[0])) {
                const {[combinator]: single, ...rest} = effective
                effective = {...rest, allOf: [...(Array.isArray(rest.allOf) ? rest.allOf : []), ...single]}
            }
        }
        if (Array.isArray(effective.allOf)) {
            const merged = {...effective}
            delete merged.allOf
            for (const member of effective.allOf) {
                const resolvedMember = resolveSchemaDeepSafe(document, member, depth + 1, resolving, shared)
                if (!isPlainObject(resolvedMember)) continue
                for (const [key, value] of Object.entries(resolvedMember)) {
                    if (key === 'properties' && isPlainObject(merged.properties) && isPlainObject(value)) {
                        merged.properties = {...value, ...merged.properties}
                    } else if (key === 'required' && Array.isArray(merged.required) && Array.isArray(value)) {
                        merged.required = [...new Set([...value, ...merged.required])]
                    } else if (!(key in merged)) {
                        merged[key] = value
                    }
                }
            }
            effective = merged
        }
        const result = {}
        for (const [key, child] of Object.entries(effective)) {
            if (key === 'allOf') continue
            if (key === 'properties' && isPlainObject(child)) {
                result[key] = Object.fromEntries(Object.entries(child).map(([name, property]) => [name, resolveSchemaDeepSafe(document, property, depth + 1, resolving, shared)]))
            } else if ((key === 'items' || key === 'additionalProperties') && isPlainObject(child)) {
                result[key] = resolveSchemaDeepSafe(document, child, depth + 1, resolving, shared)
            } else if ((key === 'oneOf' || key === 'anyOf' || key === 'prefixItems') && Array.isArray(child)) {
                result[key] = child.map(member => resolveSchemaDeepSafe(document, member, depth + 1, resolving, shared))
            } else {
                result[key] = child
            }
        }
        return result
    } finally {
        if (onPath) resolving.delete(schema.$ref)
    }
}

// Scenario branches narrow a shared structure on purpose: create-collection's
// custom setup documents the collection schema without the external-collection
// fields its external-setup sibling carries. A nested node that this branch's
// local view omits while a sibling branch documents it at the same position is
// such a deliberate omission — the nested counterpart of the branch-level rule
// that keeps per-branch omissions silent — so the branch's mirror must neither
// compare against it nor re-add it. A node that no branch documents is a
// genuine upstream addition and stays.
function pruneSiblingCoveredOmissions(upstreamNode, localNode, siblingNodes) {
    const siblings = siblingNodes.filter(isPlainObject)
    if (!isPlainObject(upstreamNode) || siblings.length === 0) return upstreamNode
    const local = isPlainObject(localNode) ? localNode : {}
    const result = {...upstreamNode}
    if (isPlainObject(upstreamNode.properties)) {
        const localProperties = isPlainObject(local.properties) ? local.properties : {}
        const siblingProperties = siblings.map(sibling => (isPlainObject(sibling.properties) ? sibling.properties : {}))
        const pruned = new Set()
        const properties = {}
        for (const [name, child] of Object.entries(upstreamNode.properties)) {
            if (!Object.hasOwn(localProperties, name) && siblingProperties.some(candidate => Object.hasOwn(candidate, name))) {
                pruned.add(name)
                continue
            }
            properties[name] = pruneSiblingCoveredOmissions(child, localProperties[name], siblingProperties.map(candidate => candidate[name]))
        }
        result.properties = properties
        if (pruned.size > 0 && Array.isArray(upstreamNode.required)) {
            const required = upstreamNode.required.filter(name => !pruned.has(name))
            if (required.length > 0) result.required = required
            else delete result.required
        }
    }
    for (const key of ['items', 'additionalProperties']) {
        if (isPlainObject(upstreamNode[key])) {
            result[key] = pruneSiblingCoveredOmissions(upstreamNode[key], local[key], siblings.map(sibling => sibling[key]))
        }
    }
    return result
}

// The mirror merge: upstream structure with the fragment's doc-owned keys
// preserved at every node that still exists on both sides (matched by property
// name through properties, positionally through items/oneOf/anyOf). Nodes that
// only exist upstream keep the upstream prose (and any upstream x-i18n); nodes
// that only exist locally are dropped by construction (the diff reports them
// as droppedLocalFields).
function mergeMirrorProse(upstreamNode, localNode, options = {}) {
    if (Array.isArray(upstreamNode)) {
        return upstreamNode.map((member, index) => mergeMirrorProse(member, Array.isArray(localNode) ? localNode[index] : undefined, options))
    }
    if (!isPlainObject(upstreamNode)) return upstreamNode
    const local = isPlainObject(localNode) ? localNode : {}
    const result = {}
    for (const [key, child] of Object.entries(upstreamNode)) {
        if (isDocOwnedKey(key) && key in local && local[key] !== undefined) {
            result[key] = local[key]
            continue
        }
        if (key === 'properties' && isPlainObject(child)) {
            const localProperties = isPlainObject(local.properties) ? local.properties : {}
            result[key] = Object.fromEntries(Object.entries(child).map(([name, property]) => [name, mergeMirrorProse(property, localProperties[name], options)]))
            continue
        }
        if (key === 'items' && isPlainObject(child)) {
            result[key] = mergeMirrorProse(child, isPlainObject(local.items) ? local.items : undefined, options)
            continue
        }
        if ((key === 'oneOf' || key === 'anyOf') && Array.isArray(child)) {
            const localMembers = Array.isArray(local[key]) ? local[key] : []
            result[key] = child.map((member, index) => {
                const localMember = localMembers[index]
                const label = typeof member?.['x-tab-label'] === 'string'
                    ? member['x-tab-label']
                    : null
                const localByLabel = label === null ? null : localMembers.find(candidate => isPlainObject(candidate) && candidate['x-tab-label'] === label)
                return mergeMirrorProse(member, localByLabel ?? localMember, options)
            })
            continue
        }
        result[key] = child
    }
    // Local-only doc keys on a surviving node (e.g. x-admonition the upstream
    // lacks) must not silently disappear with the mirrored structure.
    for (const [key, value] of Object.entries(local)) {
        if (key in result) continue
        if (isDocOwnedKey(key)) {
            result[key] = value
            continue
        }
        // A constraint the upstream node does not state is not a deletion: an
        // absent `enum`/`maxLength`/`required` means the generator said nothing
        // about it, not that the API has none. Structure-only sources cannot
        // speak to scalar constraints at all; a spec-file source may simply
        // omit them per field (springdoc emits no `required` for a DTO without
        // @NotNull, and no `enum` unless the field carries @SchemaEnum). Keep
        // the fragment's value in both cases — an explicit upstream statement
        // still wins because it is already in `result`.
        if (options.preserveLocalScalarConstraints && key !== 'type' && SCALAR_CONSTRAINT_KEYS.has(key)) {
            result[key] = value
            continue
        }
        if (options.preserveLocalRequired && key === 'required' && Array.isArray(value)) {
            // A member whose property this same mirror retires must not
            // survive: `required ⊆ properties` is a schema invariant, and the
            // comparison strips the silent array, so a phantom member would
            // never be reported again.
            if (!isPlainObject(result.properties)) {
                // Keep it verbatim only when the local node also stated no
                // properties; otherwise every property the array could name
                // was retired by this mirror (a property-less upstream node).
                if (!isPlainObject(local.properties)) result[key] = value
                continue
            }
            const surviving = value.filter(member => Object.hasOwn(result.properties, member))
            if (surviving.length > 0) result[key] = surviving
        }
    }
    return result
}

// Pair a combinator member with its counterpart the same way mergeMirrorProse
// does: by x-tab-label when both sides carry one, positionally otherwise. The
// silence walkers must pair exactly like the merge, or a reordered combinator
// would strip/keep a different member than the one the mirror rewrites.
function pairedMember(member, candidates, index) {
    const label = isPlainObject(member) && typeof member['x-tab-label'] === 'string' ? member['x-tab-label'] : null
    if (label !== null) {
        const byLabel = candidates.find(candidate => isPlainObject(candidate) && candidate['x-tab-label'] === label)
        if (byLabel) return byLabel
    }
    return candidates[index]
}

// Local `required` arrays (and local-only scalar-constraint keys) that the
// upstream counterpart does not state, at any depth of the paired subtree. The
// comparison strips exactly these before mirroring: they are preserved by the
// merge, so leaving them in the equality view would re-propose the same mirror
// on every run.
function stripLocalOnlyTruth(upstreamNode, localNode) {
    const walk = (upstream, local) => {
        if (!isPlainObject(local) || !isPlainObject(upstream)) return local
        const result = {}
        for (const [key, child] of Object.entries(local)) {
            if (key === 'required' && Array.isArray(child) && !Array.isArray(upstream.required)) continue
            if (key !== 'type' && SCALAR_CONSTRAINT_KEYS.has(key) && !(key in upstream)) continue
            if (key === 'properties' && isPlainObject(child) && isPlainObject(upstream.properties)) {
                result[key] = Object.fromEntries(Object.entries(child).map(([name, property]) => [
                    name,
                    isPlainObject(upstream.properties[name]) ? walk(upstream.properties[name], property) : property,
                ]))
                continue
            }
            if (key === 'items' && isPlainObject(child) && isPlainObject(upstream.items)) {
                result[key] = walk(upstream.items, child)
                continue
            }
            if ((key === 'oneOf' || key === 'anyOf') && Array.isArray(child) && Array.isArray(upstream[key])) {
                result[key] = child.map((member, index) => {
                    const counterpart = pairedMember(member, upstream[key], index)
                    return isPlainObject(counterpart) ? walk(counterpart, member) : member
                })
                continue
            }
            result[key] = child
        }
        return result
    }
    return walk(upstreamNode, localNode)
}

// Local-only required members the merge preserves when the upstream node is
// silent. Used to decide the mirror entry's preserveLocalRequired flag.
function silentRequiredMembers(upstreamNode, localNode, prefix = '') {
    const silent = []
    const walk = (upstream, local, path) => {
        if (!isPlainObject(local) || !isPlainObject(upstream)) return
        if (Array.isArray(local.required) && !Array.isArray(upstream.required)) silent.push(path || '(root)')
        if (isPlainObject(local.properties) && isPlainObject(upstream.properties)) {
            for (const [name, child] of Object.entries(local.properties)) {
                if (!isPlainObject(upstream.properties[name])) continue
                walk(upstream.properties[name], child, path ? `${path}.${name}` : name)
            }
        }
        if (isPlainObject(local.items) && isPlainObject(upstream.items)) walk(upstream.items, local.items, path ? `${path}[]` : '[]')
        for (const combinator of ['oneOf', 'anyOf']) {
            if (!Array.isArray(local[combinator]) || !Array.isArray(upstream[combinator])) continue
            local[combinator].forEach((member, index) => {
                const counterpart = pairedMember(member, upstream[combinator], index)
                if (isPlainObject(counterpart)) walk(counterpart, member, path ? `${path}/${index}` : `/${index}`)
            })
        }
    }
    walk(upstreamNode, localNode, prefix)
    return silent
}

// A field whose value is a plain `{$ref: '#/components/schemas/X'}` documents a
// shared component: the mirror writes the component definition (the field keeps
// its reference) and the prose merge must read the resolved component, not the
// bare ref node. Returns the JSON pointer, the parent/leaf to write, and the
// target node; null for inline nodes and for refs with sibling keys.
function refTargetOf(document, node) {
    if (!isPlainObject(node) || typeof node.$ref !== 'string' || !node.$ref.startsWith('#/')) return null
    if (Object.keys(node).length !== 1) return null
    const tokens = node.$ref.slice(2).split('/').map(token => token.replace(/~1/g, '/').replace(/~0/g, '~'))
    let parent = document
    for (const token of tokens.slice(0, -1)) parent = parent?.[token]
    const leaf = tokens[tokens.length - 1]
    const target = parent?.[leaf]
    if (!isPlainObject(target) || Array.isArray(target)) return null
    const pointer = `/${tokens.map(token => String(token).replace(/~/g, '~0').replace(/\//g, '~1')).join('/')}`
    return {pointer, parent, leaf, node: target}
}

// The local side of the mirror merge: a `$ref` field is deep-resolved so local
// prose at every component node survives; cyclic local components (no finite
// inlined form) fall back to the raw node — the merge then keeps upstream prose
// at those nodes instead of failing the whole refresh.
function mirrorLocalView(document, node) {
    if (!refTargetOf(document, node)) return node
    try {
        return resolveSchemaDeep(document, node)
    } catch {
        return node
    }
}

// Property-name paths that exist in the local subtree but not upstream — the
// content a mirror retires, for the deletion-review list. Name-based: array
// members and unnamed slots have nothing to report.
function droppedLocalFieldPaths(upstreamNode, localNode, prefix = '') {
    const dropped = []
    const walk = (upstream, local, path) => {
        if (!isPlainObject(local)) return
        if (!isPlainObject(upstream)) {
            if (path) dropped.push(path)
            return
        }
        if (isPlainObject(local.properties)) {
            const upstreamNames = new Set(Object.keys(isPlainObject(upstream.properties) ? upstream.properties : {}))
            for (const [name, child] of Object.entries(local.properties)) {
                const childPath = path ? `${path}.${name}` : name
                if (!upstreamNames.has(name)) {
                    dropped.push(childPath)
                    continue
                }
                walk(upstream.properties[name], child, childPath)
            }
        }
        if (isPlainObject(local.items)) walk(upstream.items ?? {}, local.items, path)
        for (const combinator of ['oneOf', 'anyOf']) {
            if (!Array.isArray(local[combinator])) continue
            const upstreamMembers = Array.isArray(upstream[combinator]) ? upstream[combinator] : []
            local[combinator].forEach((member, index) => {
                const counterpart = pairedMember(member, upstreamMembers, index)
                walk(isPlainObject(counterpart) ? counterpart : {}, member, path)
            })
        }
    }
    walk(upstreamNode, localNode, prefix)
    return dropped
}

// Scalar constraint keys the upstream subtree lacks where the local subtree has
// them — mirrored fields retire these too (the merge keeps only doc-owned
// local keys), so they ride the same deletion-review list as retired fields.
// `example` is NOT here: it is a doc-owned key the merge always preserves.
const SCALAR_CONSTRAINT_KEYS = new Set([
    'format', 'minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum', 'minLength',
    'maxLength', 'pattern', 'minItems', 'maxItems', 'uniqueItems', 'enum', 'default',
    'nullable', 'deprecated',
])

function droppedLocalKeys(upstreamNode, localNode, prefix = '') {
    const dropped = []
    const walk = (upstream, local, path) => {
        if (!isPlainObject(local)) return
        if (!isPlainObject(upstream)) return
        for (const key of SCALAR_CONSTRAINT_KEYS) {
            if (key in local && !(key in upstream)) dropped.push(path ? `${path}(${key})` : key)
        }
        if (isPlainObject(local.properties) && isPlainObject(upstream.properties)) {
            for (const [name, child] of Object.entries(local.properties)) {
                if (!isPlainObject(upstream.properties[name])) continue
                walk(upstream.properties[name], child, path ? `${path}.${name}` : name)
            }
        }
        if (isPlainObject(local.items) && isPlainObject(upstream.items)) walk(upstream.items, local.items, `${path}[]`)
        for (const combinator of ['oneOf', 'anyOf']) {
            if (!Array.isArray(local[combinator]) || !Array.isArray(upstream[combinator])) continue
            local[combinator].forEach((member, index) => {
                const counterpart = pairedMember(member, upstream[combinator], index)
                if (isPlainObject(counterpart)) walk(counterpart, member, `${path}/${index}`)
            })
        }
    }
    walk(upstreamNode, localNode, prefix)
    return dropped
}

// Required members the local subtree requires at NESTED nodes that the upstream
// subtree explicitly drops — a mirror would relax them (decision 9's
// suspected-generator-loss class). An upstream node with NO `required` array
// has said nothing about membership; that is silence, not a relaxation, and the
// merge preserves the fragment's array (see preserveLocalRequired and
// stripLocalOnlyTruth). The top-level membership is handled by the diff's
// requiredMembership; this walker covers everything beneath it.
function relaxedRequiredMembers(upstreamNode, localNode, prefix = '') {
    const relaxed = []
    const walk = (upstream, local, path) => {
        if (!isPlainObject(local) || !isPlainObject(upstream)) return
        if (Array.isArray(local.required) && Array.isArray(upstream.required)) {
            const upstreamMembers = upstream.required
            for (const member of local.required) {
                if (typeof member === 'string' && !upstreamMembers.includes(member)) {
                    relaxed.push(path ? `${path}(${member})` : member)
                }
            }
        }
        if (isPlainObject(local.properties) && isPlainObject(upstream.properties)) {
            for (const [name, child] of Object.entries(local.properties)) {
                if (!isPlainObject(upstream.properties[name])) continue
                walk(upstream.properties[name], child, path ? `${path}.${name}` : name)
            }
        }
        if (isPlainObject(local.items) && isPlainObject(upstream.items)) walk(upstream.items, local.items, `${path}[]`)
        for (const combinator of ['oneOf', 'anyOf']) {
            if (!Array.isArray(local[combinator]) || !Array.isArray(upstream[combinator])) continue
            local[combinator].forEach((member, index) => {
                const counterpart = pairedMember(member, upstream[combinator], index)
                if (isPlainObject(counterpart)) walk(counterpart, member, `${path}/${index}`)
            })
        }
    }
    walk(upstreamNode, localNode, prefix)
    return relaxed
}

// The applier recomputes the merge from the live fragment and requires the
// change-set value to match it exactly — with TWO sanctioned overlays, both
// additive-only on prose the merge itself could not supply:
//   - the describe stage may add `description` on schema nodes where the
//     merged subtree carried none (fields fresh from an upstream that has no
//     prose — the Go extractor's structural skeleton);
//   - the translation stage may add x-i18n {zh-CN, ja-JP} descriptions on
//     description-bearing nodes where the merged subtree had none (local
//     prose the fragments never translated).
// Anything else — a changed constraint, a dropped or added property, a
// rewritten description — refuses the value.
function isTranslationOverlay(node) {
    if (!isPlainObject(node)) return false
    return Object.entries(node).every(([lang, entry]) => ['zh-CN', 'ja-JP'].includes(lang)
        && isPlainObject(entry)
        && typeof entry.description === 'string'
        && Object.keys(entry).every(key => key === 'description' || key.startsWith('x-')))
}

const hasDescription = node => typeof node?.description === 'string' && node.description.trim().length > 0

// The describe overlay: `description` added on a node the merge left
// prose-less. Only ADDITIONS are sanctioned — a node the merge DID describe
// (upstream or local prose) must keep that text verbatim.
const isDescribeOverlay = (expected, description) =>
    !hasDescription(expected) && typeof description === 'string' && description.trim().length > 0

function mirrorValueMatches(expected, value) {
    if (isDeepStrictEqual(expected, value)) return true
    // Arrays recurse element-wise so members inside oneOf/anyOf/items get the
    // same translation-overlay tolerance as object nodes — the translate stage
    // writes x-i18n there too, and a strict array compare would deadlock the
    // entry between the translation gate and this binding.
    if (Array.isArray(expected) || Array.isArray(value)) {
        if (!Array.isArray(expected) || !Array.isArray(value) || expected.length !== value.length) return false
        return expected.every((member, index) => mirrorValueMatches(member, value[index]))
    }
    if (!isPlainObject(expected) || !isPlainObject(value)) return false
    for (const [key, expectedChild] of Object.entries(expected)) {
        if (!(key in value)) return false
        if (key === 'x-i18n') {
            if (!isTranslationSuperset(expectedChild, value[key])) return false
            continue
        }
        // Expected prose that is empty may have been filled by the describe
        // overlay (the fill lives in `value`, checked as an extra below);
        // non-empty prose falls through to the verbatim comparison.
        if (key === 'description' && isDescribeOverlay(expected, value[key])) continue
        if (!mirrorValueMatches(expectedChild, value[key])) return false
    }
    for (const [key, valueChild] of Object.entries(value)) {
        if (key in expected) continue
        if (key === 'x-i18n' && isTranslationOverlay(valueChild) && (typeof expected.description === 'string' || hasDescription(value))) continue
        if (key === 'description' && isDescribeOverlay(expected, valueChild)) continue
        return false
    }
    return true
}

// The translation stage may ADD zh-CN/ja-JP to an upstream x-i18n that only
// carried one language; every language the upstream did carry must survive
// byte-identically.
function isTranslationSuperset(expectedNode, valueNode) {
    if (!isPlainObject(expectedNode) || !isPlainObject(valueNode)) return false
    for (const [lang, entry] of Object.entries(expectedNode)) {
        if (!isDeepStrictEqual(entry, valueNode[lang])) return false
    }
    const extra = Object.keys(valueNode).filter(lang => !(lang in expectedNode))
    return extra.every(lang => ['zh-CN', 'ja-JP'].includes(lang) && isPlainObject(valueNode[lang])
        && typeof valueNode[lang].description === 'string'
        && Object.keys(valueNode[lang]).every(key => key === 'description' || key.startsWith('x-')))
}

function assertMirrorValueBound(entry, cited, currentSubtree) {
    const expected = mergeMirrorProse(cited.change.after, currentSubtree, {
        ...(cited.preserveLocalScalarConstraints ? {preserveLocalScalarConstraints: true} : {}),
        ...(cited.preserveLocalRequired ? {preserveLocalRequired: true} : {}),
    })
    if (!mirrorValueMatches(expected, entry.value)) {
        fail('REST_UPSTREAM_APPLY_VALUE_UNBOUND', `${entry.diffEntryId}: mirror value differs from the recomputed upstream-structure/local-prose merge; mirrors are assembled, never hand-written`)
    }
    return expected
}

// Every description-bearing node of a change-set value, flattened. Shared by
// the translation stage (address space for the model) and the applier
// (completeness gate). x-i18n is never descended into: the translations inside
// it are output, not source prose.
function proseNodes(value) {
    const nodes = []
    const walk = node => {
        if (Array.isArray(node)) {
            node.forEach(walk)
            return
        }
        if (!node || typeof node !== 'object') return
        if (typeof node.description === 'string' && node.description.trim()) nodes.push(node)
        for (const [key, child] of Object.entries(node)) {
            if (key.startsWith('x-')) continue
            walk(child)
        }
    }
    walk(value)
    return nodes
}

const hasLanguage = (node, lang) => Boolean((node['x-i18n']?.[lang]?.description ?? '').trim())

// Collect the extractor's grounding comments off an upstream subtree into a
// path-keyed map, using EXACTLY the path grammar of undescribedNodes so the
// describe stage can correlate a change-set node with its upstream comment by
// construction. The subtree itself is expected to still carry the markers (the
// diff harvests before stripOpaqueMarkers removes them).
function harvestUpstreamComments(node) {
    const comments = {}
    const walk = (current, path) => {
        if (Array.isArray(current)) {
            current.forEach(member => walk(member, path))
            return
        }
        if (!isPlainObject(current)) return
        if (typeof current[UPSTREAM_COMMENT_KEY] === 'string' && current[UPSTREAM_COMMENT_KEY].trim()) {
            comments[path] = current[UPSTREAM_COMMENT_KEY].trim()
        }
        for (const [key, child] of Object.entries(current)) {
            if (key.startsWith('x-')) continue
            if (key === 'properties' && isPlainObject(child)) {
                for (const [name, property] of Object.entries(child)) walk(property, path ? `${path}.${name}` : name)
            } else if (key === 'items' && isPlainObject(child)) {
                walk(child, `${path}[]`)
            } else if (key === 'additionalProperties' && isPlainObject(child)) {
                walk(child, `${path}{}`)
            } else if ((key === 'oneOf' || key === 'anyOf') && Array.isArray(child)) {
                child.forEach(member => walk(member, `${path}/${key}[]`))
            } else if (isPlainObject(child) || Array.isArray(child)) {
                walk(child, path)
            }
        }
    }
    walk(node, '')
    return comments
}

// The inverse of proseNodes for the describe stage and the assembler's
// missing-description report lane: every ADDRESSABLE schema node of a
// change-set value that carries no description. Addressability follows the
// documentation shape — a node is addressable when reached through the schema
// vocabulary (properties members, items, oneOf/anyOf members, the value root
// itself), not by key sniffing, so opaque `{}` properties and enum-only leaves
// count too. Parameter objects (name+in) are one addressable row whose inner
// schema is only the type label and is never descended.
function undescribedNodes(value) {
    const nodes = []
    const walk = (node, path, addressable) => {
        if (Array.isArray(node)) {
            node.forEach(member => walk(member, path, addressable))
            return
        }
        if (!isPlainObject(node)) return
        const isParameter = typeof node.name === 'string' && typeof node.in === 'string'
        if (addressable && !hasDescription(node)) nodes.push({node, path})
        if (isParameter) return
        for (const [key, child] of Object.entries(node)) {
            if (key.startsWith('x-')) continue
            if (key === 'properties' && isPlainObject(child)) {
                for (const [name, property] of Object.entries(child)) walk(property, path ? `${path}.${name}` : name, true)
            } else if (key === 'items' && isPlainObject(child)) {
                walk(child, `${path}[]`, true)
            } else if (key === 'additionalProperties' && isPlainObject(child)) {
                walk(child, `${path}{}`, true)
            } else if ((key === 'oneOf' || key === 'anyOf') && Array.isArray(child)) {
                child.forEach(member => walk(member, `${path}/${key}[]`, true))
            } else if (isPlainObject(child) || Array.isArray(child)) {
                walk(child, path, false)
            }
        }
    }
    walk(value, '', true)
    return nodes
}

// Per-locale prose invariant (PR-9 / H13-H14): a mirror/addition subtree must
// carry zh-CN before anything lands (the zh gate is the fail-closed primary);
// ja-JP is produced in the same translation stage run but stays an independent
// locale — its pending keys are reported per locale and never block a zh
// landing. Call with no locale (or `null`) to require both, which keeps the
// legacy three-locale invariant available to publish-time checks.
function isTranslationComplete(value, locale = null) {
    if (locale === 'zh-CN') return proseNodes(value).every(node => hasLanguage(node, 'zh-CN'))
    if (locale === 'ja-JP') return proseNodes(value).every(node => hasLanguage(node, 'ja-JP'))
    return proseNodes(value).every(node => hasLanguage(node, 'zh-CN') && hasLanguage(node, 'ja-JP'))
}

// Shape gate (2026-10-30, the PR #964 monster class): a schema node's shape
// keys must agree with its type — object+items, scalar+items, scalar+properties
// and array+properties can never reach a fragment. Checked on every written
// mirror/addition subtree after apply.
const SCALAR_TYPES = new Set(['string', 'number', 'integer', 'boolean', 'null'])
function assertSchemaShape(node, label, trail = '') {
    if (Array.isArray(node)) {
        node.forEach((member, index) => assertSchemaShape(member, label, `${trail}[${index}]`))
        return
    }
    if (!isPlainObject(node)) return
    const type = node.type
    if (type === 'object' && node.items !== undefined) fail('REST_UPSTREAM_APPLY_SHAPE_INVALID', `${label}: ${trail || 'schema'} is type object but carries items`)
    if (type === 'array' && node.properties !== undefined) fail('REST_UPSTREAM_APPLY_SHAPE_INVALID', `${label}: ${trail || 'schema'} is type array but carries properties`)
    if (SCALAR_TYPES.has(type)) {
        if (node.items !== undefined) fail('REST_UPSTREAM_APPLY_SHAPE_INVALID', `${label}: ${trail || 'schema'} is scalar ${type} but carries items`)
        if (node.properties !== undefined) fail('REST_UPSTREAM_APPLY_SHAPE_INVALID', `${label}: ${trail || 'schema'} is scalar ${type} but carries properties`)
    }
    for (const [key, child] of Object.entries(node)) {
        if (key === 'properties' && isPlainObject(child)) {
            for (const [name, property] of Object.entries(child)) assertSchemaShape(property, label, trail ? `${trail}.properties.${name}` : name)
        } else if (key === 'items') {
            assertSchemaShape(child, label, `${trail}.items`)
        } else if (key === 'oneOf' || key === 'anyOf' || key === 'prefixItems' || key === 'allOf') {
            assertSchemaShape(child, label, `${trail}.${key}`)
        }
    }
}

// Deep-strip the scalar constraint keys (structure-only sources: the extractor
// vocabulary cannot speak to them, so they must not trigger mirrors — the
// fragment's doc-extrapolated formats/lengths stay and the leaf lanes report).
function stripScalarConstraints(value) {
    if (Array.isArray(value)) return value.map(stripScalarConstraints)
    if (!isPlainObject(value)) return value
    const result = {}
    for (const [key, child] of Object.entries(value)) {
        if (key !== 'type' && SCALAR_CONSTRAINT_KEYS.has(key)) continue
        result[key] = stripScalarConstraints(child)
    }
    return result
}

// Entry-level harvest for the extractor's validation literals: flatten every
// marker array in the RAW (pre-resolution) upstream subtree, document order,
// deduped. Unlike the per-node comment harvest this is not path-keyed — the
// lines describe the request struct's validation behavior as a whole.
function harvestUpstreamValidation(node) {
    const seen = new Set()
    const lines = []
    const walk = current => {
        if (Array.isArray(current)) {
            current.forEach(walk)
            return
        }
        if (!isPlainObject(current)) return
        if (Array.isArray(current[UPSTREAM_VALIDATION_KEY])) {
            for (const line of current[UPSTREAM_VALIDATION_KEY]) {
                const trimmed = typeof line === 'string' ? line.trim() : ''
                if (trimmed && !seen.has(trimmed)) {
                    seen.add(trimmed)
                    lines.push(trimmed)
                }
            }
        }
        for (const child of Object.values(current)) {
            if (child !== null && typeof child === 'object') walk(child)
        }
    }
    walk(node)
    return lines
}

module.exports = {apiProjection, comparisonProjection, resolveSchemaDeep, resolveSchemaDeepSafe, pruneSiblingCoveredOmissions, mergeMirrorProse, refTargetOf, mirrorLocalView, droppedLocalFieldPaths, droppedLocalKeys, relaxedRequiredMembers, silentRequiredMembers, stripLocalOnlyTruth, stripScalarConstraints, overlayOpaque, stripOpaqueMarkers, harvestUpstreamComments, harvestUpstreamValidation, assertMirrorValueBound, mirrorValueMatches, isDocOwnedKey, proseNodes, undescribedNodes, hasDescription, isTranslationComplete, assertSchemaShape}

import {createHash, randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';

// `git ls-files -z` on a dev-sized checkout exceeds Node's 1 MiB spawn default
// (measured 1.6 MiB on origin/dev); a plain 64 MiB ceiling keeps every git
// inventory call away from ENOBUFS regardless of branch size.
const GIT_MAX_BUFFER = 64 * 1024 * 1024;
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {
  assertNoInputPathCollisions,
  compareBinary,
  isExcludedInputPath,
  isInputPath,
  parseLocalizationInputInventory,
  pathInRoot,
  releaseInputDefinition,
} from '../../packages/docs-tooling/src/validation/localizationInputInventory.mjs';

export {assertNoInputPathCollisions};

export function assertNoRetiredManifestInputs(relativePaths) {
  for (const relativePath of relativePaths) {
    if (RETIRED_MANIFEST_INPUTS.has(relativePath)) {
      throw new Error(`Retired publication manifest must not become a provenance input: ${relativePath}`);
    }
  }
}

const provenanceFile = 'build-provenance.json';
const externalSnapshotWorktree = 'external-snapshot';
export const localizationInputInventoryFile = 'deploy/contracts/localization-inputs.inventory.json';
const toolRepositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const requireFromApp = createRequire(path.join(toolRepositoryRoot, 'apps/docs/package.json'));
const jiti = requireFromApp('jiti')(fileURLToPath(import.meta.url), {interopDefault: true});
const {SiteProfileSchema, resolveSiteProfile} = jiti(
  path.join(toolRepositoryRoot, 'packages/site-config/src/index.ts'),
);
const {resolveTranslationTarget, translationTargets} = jiti(
  path.join(toolRepositoryRoot, 'packages/docs-tooling/src/translation/targets.ts'),
);
const {restDerivationManifestTargets, cliDerivationManifestTargets} = jiti(
  path.join(toolRepositoryRoot, 'packages/docs-tooling/src/publication/diagnostics.ts'),
);
const {retiredPublicationManifestPaths} = jiti(
  path.join(toolRepositoryRoot, 'packages/docs-tooling/src/publication/retiredManifests.ts'),
);
const RETIRED_MANIFEST_INPUTS = new Set(retiredPublicationManifestPaths());
const restDerivationValidator = createRequire(path.join(toolRepositoryRoot, 'packages/docs-tooling/package.json'))(
  './src/reference/rest/restDerivationManifest.js',
);
const cliDerivationValidator = createRequire(path.join(toolRepositoryRoot, 'packages/docs-tooling/package.json'))(
  './src/reference/cli/cliDerivationManifest.js',
);
const allowedEnvironmentFields = Object.freeze([
  'BUILD_ID',
  'BUILD_NUMBER',
  'CI',
  'GIT_BRANCH',
  'GIT_COMMIT',
  'JENKINS_URL',
  'NODE_ENV',
]);

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value).sort(compareBinary).map(key => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function canonicalJson(value) {
  return `${JSON.stringify(canonicalize(value), null, 2)}\n`;
}

function hashBytes(value) {
  return createHash('sha256').update(value).digest('hex');
}

function hashCanonical(value) {
  return hashBytes(canonicalJson(value));
}

function validateJsonSafe(value, location = 'profile', ancestors = new Set()) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`${location} must contain only JSON-safe finite numbers`);
    return;
  }
  if (typeof value !== 'object') {
    throw new Error(`${location} contains non-JSON-safe ${typeof value}`);
  }
  if (ancestors.has(value)) throw new Error(`${location} contains a JSON-unsafe cycle`);
  const prototype = Object.getPrototypeOf(value);
  if (!Array.isArray(value) && prototype !== Object.prototype && prototype !== null) {
    throw new Error(`${location} contains a non-plain JSON-unsafe object`);
  }
  ancestors.add(value);
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) {
      validateJsonSafe(value[index], `${location}[${index}]`, ancestors);
    }
  } else {
    if (Object.getOwnPropertySymbols(value).length > 0) {
      throw new Error(`${location} contains a non-JSON-safe symbol key`);
    }
    for (const [key, entry] of Object.entries(value)) {
      validateJsonSafe(entry, `${location}.${key}`, ancestors);
    }
  }
  ancestors.delete(value);
}

function normalizeRelativePath(relativePath) {
  return relativePath.split(path.sep).join('/');
}

function resolveRepositoryRoot(repositoryRoot) {
  const resolved = fs.realpathSync(path.resolve(repositoryRoot));
  const stat = fs.lstatSync(resolved);
  if (!stat.isDirectory()) throw new Error(`Repository root is not a directory: ${repositoryRoot}`);
  return resolved;
}

function confinedPath(repositoryRoot, relativePath, label) {
  if (typeof relativePath !== 'string' || relativePath.length === 0 || path.isAbsolute(relativePath)) {
    throw new Error(`${label} must be a non-empty repository-relative path`);
  }
  const normalized = path.posix.normalize(relativePath.replaceAll('\\', '/'));
  if (normalized === '..' || normalized.startsWith('../')) {
    throw new Error(`${label} escapes the repository: ${relativePath}`);
  }
  const resolved = path.resolve(repositoryRoot, normalized);
  const prefix = `${path.resolve(repositoryRoot)}${path.sep}`;
  if (!resolved.startsWith(prefix)) {
    throw new Error(`${label} escapes the repository: ${relativePath}`);
  }
  return resolved;
}

function assertSafePathChain(repositoryRoot, absolutePath, label) {
  const relativePath = path.relative(repositoryRoot, absolutePath);
  if (relativePath === '..' || relativePath.startsWith(`..${path.sep}`) || path.isAbsolute(relativePath)) {
    throw new Error(`${label} escapes the real repository root`);
  }
  let current = repositoryRoot;
  for (const segment of relativePath.split(path.sep).filter(Boolean)) {
    current = path.join(current, segment);
    let stat;
    try {
      stat = fs.lstatSync(current);
    } catch (error) {
      if (error?.code === 'ENOENT') throw new Error(`Missing required ${label}: ${normalizeRelativePath(relativePath)}`);
      throw error;
    }
    if (stat.isSymbolicLink()) {
      throw new Error(`${label} path must not contain a symbolic link: ${normalizeRelativePath(path.relative(repositoryRoot, current))}`);
    }
  }
  const realPath = fs.realpathSync(absolutePath);
  const prefix = `${repositoryRoot}${path.sep}`;
  if (realPath !== repositoryRoot && !realPath.startsWith(prefix)) {
    throw new Error(`${label} real path escapes the repository root`);
  }
  return fs.lstatSync(absolutePath);
}

function secureReadRegularFile(repositoryRoot, relativePath, label) {
  const absolutePath = confinedPath(repositoryRoot, relativePath, label);
  const preStat = assertSafePathChain(repositoryRoot, absolutePath, label);
  const noFollow = typeof fs.constants.O_NOFOLLOW === 'number' ? fs.constants.O_NOFOLLOW : 0;
  const descriptor = fs.openSync(absolutePath, fs.constants.O_RDONLY | noFollow);
  try {
    const stat = fs.fstatSync(descriptor);
    if (!stat.isFile()) throw new Error(`${label} must be a regular file: ${relativePath}`);
    if (preStat.dev !== stat.dev || preStat.ino !== stat.ino) {
      throw new Error(`${label} changed before it could be read safely: ${relativePath}`);
    }
    const bytes = fs.readFileSync(descriptor);
    const postStat = assertSafePathChain(repositoryRoot, absolutePath, label);
    if (postStat.dev !== stat.dev || postStat.ino !== stat.ino) {
      throw new Error(`${label} changed while it was being read: ${relativePath}`);
    }
    return {bytes, mode: stat.mode & 0o777, nlink: stat.nlink};
  } finally {
    fs.closeSync(descriptor);
  }
}

function trackedFiles(repositoryRoot) {
  return execFileSync('git', ['ls-files', '-z'], {
    maxBuffer: GIT_MAX_BUFFER,
    cwd: repositoryRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
    .split('\0').filter(Boolean);
}

function headTrackedFiles(repositoryRoot) {
  return execFileSync('git', ['ls-tree', '-rz', '--name-only', 'HEAD'], {
    maxBuffer: GIT_MAX_BUFFER,
    cwd: repositoryRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).split('\0').filter(Boolean);
}

function gitPathList(repositoryRoot, args) {
  return execFileSync('git', args, {
    maxBuffer: GIT_MAX_BUFFER,
    cwd: repositoryRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).split('\0').filter(Boolean);
}

function dirtyFiles(repositoryRoot) {
  return [...new Set([
    ...gitPathList(repositoryRoot, ['diff', '--name-only', '-z', '--no-renames', 'HEAD', '--']),
    ...gitPathList(repositoryRoot, ['ls-files', '--others', '--exclude-standard', '-z']),
  ])].sort(compareBinary);
}

function walkReleaseInputRoot(repositoryRoot, relativeRoot, files = []) {
  const absoluteRoot = confinedPath(repositoryRoot, relativeRoot, 'localization input root');
  if (!fs.existsSync(absoluteRoot)) return files;
  const rootStat = assertSafePathChain(repositoryRoot, absoluteRoot, 'localization input root');
  if (!rootStat.isDirectory()) throw new Error(`Localization input root must be a directory: ${relativeRoot}`);
  const visit = (current) => {
    for (const child of fs.readdirSync(current).sort(compareBinary)) {
      const absolutePath = path.join(current, child);
      const relativePath = normalizeRelativePath(path.relative(repositoryRoot, absolutePath));
      const stat = fs.lstatSync(absolutePath);
      if (stat.isSymbolicLink()) throw new Error(`Localization input must not be a symbolic link: ${relativePath}`);
      if (stat.isDirectory()) visit(absolutePath);
      else if (stat.isFile()) files.push(relativePath);
      else throw new Error(`Localization input contains an unsupported entry: ${relativePath}`);
    }
  };
  visit(absoluteRoot);
  return files;
}

function translationTargetInputDefinition(target) {
  if (target.id === 'ja-JP') {
    return {
      site: target.sourceSite,
      roots: target.mappings.map(mapping => mapping.targetRoot),
      required: [target.state.path, ...(target.candidateState ? [target.candidateState.path] : [])],
    };
  }
  return {
    site: target.targetSite,
    roots: [target.targetRoot],
    required: [target.state.path],
  };
}

function discoverInputDefinitionPaths(repositoryRoot, definition) {
  return [...new Set([
    ...definition.roots.flatMap(root => walkReleaseInputRoot(repositoryRoot, root)),
    ...definition.required.filter(relativePath => fs.existsSync(confinedPath(
      repositoryRoot,
      relativePath,
      'translation target input',
    ))),
  ])]
    .filter(relativePath => !isExcludedInputPath(relativePath, definition))
    .sort(compareBinary);
}

function resolveCandidateWorkspace(environment, site, externalSnapshot) {
  const raw = {
    target: String(environment.ZDOC_PROVENANCE_CANDIDATE_TARGET ?? ''),
    toolingSha: String(environment.ZDOC_PROVENANCE_CANDIDATE_TOOLING_SHA ?? ''),
    sourceSha: String(environment.ZDOC_PROVENANCE_CANDIDATE_SOURCE_SHA ?? ''),
  };
  if (Object.values(raw).every(value => value === '')) return undefined;
  if (['target', 'toolingSha', 'sourceSha'].some(key => raw[key] === '')) {
    throw new Error('Candidate workspace provenance requires target, tooling SHA, and source SHA');
  }
  if (externalSnapshot) {
    throw new Error('Candidate workspace provenance is forbidden for external snapshots');
  }
  if (!/^[0-9a-f]{40}$/u.test(raw.toolingSha) || !/^[0-9a-f]{40}$/u.test(raw.sourceSha)) {
    throw new Error('Candidate workspace provenance identities must be 40-character lowercase Git SHAs');
  }
  let target;
  try {
    target = resolveTranslationTarget(raw.target);
  } catch (error) {
    throw new Error(`Candidate workspace translation target is invalid: ${raw.target}`, {cause: error});
  }
  const definition = translationTargetInputDefinition(target);
  if (definition.site !== site) {
    throw new Error(`Candidate workspace translation target ${target.id} does not belong to site ${site}`);
  }
  return {...raw, definition};
}

export function localizationInputInventoryPaths(repositoryRoot) {
  const definitions = [releaseInputDefinition('en'), releaseInputDefinition('zh-CN')];
  return [...new Set(trackedFiles(repositoryRoot).filter(relativePath =>
    definitions.some(definition => isInputPath(relativePath, definition))))]
    .sort(compareBinary);
}

function readLocalizationInputInventory(repositoryRoot, relativePath) {
  const {bytes} = secureReadRegularFile(repositoryRoot, relativePath, 'localization tracked inventory');
  let inventory;
  try {
    inventory = JSON.parse(bytes.toString('utf8'));
  } catch {
    throw new Error(`Localization tracked inventory is not valid JSON: ${relativePath}`);
  }
  return parseLocalizationInputInventory(inventory);
}

function hashLocalizationInputs(repositoryRoot, site, {trackedInputInventory, candidateWorkspace} = {}) {
  const definition = releaseInputDefinition(site);
  const discovered = [
    ...definition.roots.flatMap(root => walkReleaseInputRoot(repositoryRoot, root)),
    ...definition.required,
  ];
  const actual = [...new Set(discovered)]
    .filter(relativePath => !isExcludedInputPath(relativePath, definition))
    .sort(compareBinary);
  const tracked = new Set(trackedInputInventory
    ? readLocalizationInputInventory(repositoryRoot, trackedInputInventory)
    : trackedFiles(repositoryRoot));
  let candidateActual = [];
  let candidateDirty = [];
  let candidateDeleted = [];
  let candidateEnglishSidebars = [];
  const isCandidateEnglishSidebar = relativePath =>
    /^generated\/en\/sidebars\/[a-z0-9-]+\.(?:sidebar|items)\.js$/u.test(relativePath);
  if (candidateWorkspace) {
    const targetDefinitions = translationTargets.map(target => ({
      target,
      definition: translationTargetInputDefinition(target),
    }));
    if (candidateWorkspace.target === 'zh-CN-reference') {
      const [referenceState] = candidateWorkspace.definition.required;
      if (!fs.existsSync(confinedPath(repositoryRoot, referenceState, 'candidate workspace required input'))) {
        throw new Error(`Missing required candidate workspace input: ${referenceState}`);
      }
    }
    candidateActual = discoverInputDefinitionPaths(repositoryRoot, candidateWorkspace.definition);
    const dirty = dirtyFiles(repositoryRoot);
    const targetOwnedTracked = [...new Set([...tracked, ...headTrackedFiles(repositoryRoot)])].filter(relativePath => targetDefinitions.some(
      entry => isInputPath(relativePath, entry.definition),
    ));
    const localizationDefinitions = [
      {label: site === 'en' ? 'English release' : 'Chinese release', definition},
      ...targetDefinitions.map(({target, definition: targetDefinition}) => ({
        label: target.id,
        definition: targetDefinition,
      })).filter(entry => entry.definition.site === site),
    ];
    const unrelated = dirty.map(relativePath => ({
      relativePath,
      owner: localizationDefinitions.find(entry => isInputPath(relativePath, entry.definition)),
    })).find(({relativePath, owner}) => owner &&
      !isInputPath(relativePath, candidateWorkspace.definition) &&
      !(owner.label === 'English release' && isCandidateEnglishSidebar(relativePath)));
    if (unrelated) {
      throw new Error(`Candidate workspace ${candidateWorkspace.target} cannot accept dirty ${unrelated.owner.label} input: ${unrelated.relativePath}`);
    }
    candidateDirty = dirty.filter(relativePath => isInputPath(relativePath, candidateWorkspace.definition));
    if (site === 'en') {
      candidateEnglishSidebars = dirty.filter(relativePath =>
        isCandidateEnglishSidebar(relativePath) && isInputPath(relativePath, definition));
    }
    const candidateActualSet = new Set(candidateActual);
    candidateDeleted = targetOwnedTracked
      .filter(relativePath => isInputPath(relativePath, candidateWorkspace.definition))
      .filter(relativePath => !candidateActualSet.has(relativePath))
      .sort(compareBinary);
    assertNoInputPathCollisions([...new Set([...targetOwnedTracked, ...candidateActual])]);
  }
  const allowedCandidates = new Set(candidateDirty);
  const allowedCandidateSidebars = new Set(candidateEnglishSidebars);
  const candidateDeletedSet = new Set(candidateDeleted);
  const selected = [...new Set([
    ...[...tracked].filter(relativePath =>
      isInputPath(relativePath, definition) && !candidateDeletedSet.has(relativePath)),
    ...actual.filter(relativePath => allowedCandidates.has(relativePath) || allowedCandidateSidebars.has(relativePath)),
  ])].sort(compareBinary);
  assertNoInputPathCollisions(selected);
  assertNoRetiredManifestInputs([...selected, ...candidateDirty, ...candidateDeleted]);
  const actualSet = new Set(actual);
  const untracked = actual.filter(relativePath =>
    !tracked.has(relativePath) && !allowedCandidates.has(relativePath) && !allowedCandidateSidebars.has(relativePath));
  if (untracked.length > 0) {
    throw new Error(`Localization input must be tracked: ${untracked[0]}`);
  }
  const missing = selected.filter(relativePath => !actualSet.has(relativePath));
  if (missing.length > 0) throw new Error(`Missing tracked localization input: ${missing[0]}`);
  for (const required of definition.required) {
    if (!selected.includes(required)) throw new Error(`Missing required localization input: ${required}`);
  }
  const records = selected.map(relativePath => {
    const {bytes, mode, nlink} = secureReadRegularFile(repositoryRoot, relativePath, 'localization input');
    if (candidateWorkspace && (allowedCandidates.has(relativePath) || allowedCandidateSidebars.has(relativePath)) && nlink !== 1) {
      throw new Error(`Candidate workspace localization input must not be a hard link: ${relativePath}`);
    }
    return {path: relativePath, mode, sha256: hashBytes(bytes)};
  });
  return {
    records,
    candidateRecords: candidateWorkspace
      ? candidateDirty
        .filter(relativePath => !candidateDeletedSet.has(relativePath))
        .map(relativePath => {
          const {bytes, mode, nlink} = secureReadRegularFile(repositoryRoot, relativePath, 'candidate workspace input');
          if (nlink !== 1) throw new Error(`Candidate workspace localization input must not be a hard link: ${relativePath}`);
          return {path: relativePath, mode, sha256: hashBytes(bytes)};
        })
      : undefined,
    candidateDeleted: candidateWorkspace ? candidateDeleted : undefined,
  };
}

function hashRequiredFile(repositoryRoot, relativePath, label) {
  return hashBytes(secureReadRegularFile(repositoryRoot, relativePath, label).bytes);
}

function hashRestDerivationEvidence(repositoryRoot, site) {
  const publication = site === 'en'
    ? {
        contentRoot: 'content/en/reference',
        outputDir: 'content/en/reference/api/restful/restful',
        sidebarPath: 'generated/en/sidebars/restful.sidebar.js',
      }
    : {
        contentRoot: 'content/zh-CN/reference',
        outputDir: 'content/zh-CN/reference/api/restful/restful',
        sidebarPath: 'generated/zh-CN/sidebars/restful.sidebar.js',
      };
  const targets = restDerivationManifestTargets(site, publication);
  if (targets.length === 0) return undefined;
  const fragmentRoot = path.join(repositoryRoot, 'packages/docs-tooling/src/reference/rest/meta/openapi');
  const records = targets.map(target => {
    const manifestBytes = secureReadRegularFile(repositoryRoot, target.manifestPath, 'REST derivation manifest').bytes;
    let manifest;
    try { manifest = JSON.parse(manifestBytes.toString('utf8')); } catch {
      throw new Error(`REST derivation manifest is not valid JSON: ${target.manifestPath}`);
    }
    const validated = restDerivationValidator.validateRestDerivationManifest({fragmentRoot, manifestPath: path.join(repositoryRoot, target.manifestPath), locale: target.locale});
    if (validated.toolingSha !== manifest.toolingSha) throw new Error(`REST derivation manifest tooling SHA mismatch: ${target.manifestPath}`);
    return {locale: target.locale, manifestPath: target.manifestPath, sha256: hashBytes(manifestBytes), toolingSha: validated.toolingSha, fragmentCount: Object.keys(validated.fragmentHashes).length};
  });
  const toolingShas = new Set(records.map(record => record.toolingSha));
  if (toolingShas.size !== 1) throw new Error('REST derivation manifests must use one tooling SHA');
  return {records};
}

function hashCliDerivationEvidence(repositoryRoot, site) {
  const publication = site === 'en'
    ? {
        contentRoot: 'content/en/reference',
        outputDir: 'content/en/reference/cli/cli',
        sidebarPath: 'generated/en/sidebars/cli.sidebar.js',
      }
    : {
        contentRoot: 'content/zh-CN/reference',
        outputDir: 'content/zh-CN/reference/cli/cli',
        sidebarPath: 'generated/zh-CN/sidebars/cli.sidebar.js',
      };
  const targets = cliDerivationManifestTargets(site, publication);
  if (targets.length === 0) return undefined;
  const fragmentRoot = path.join(repositoryRoot, 'packages/docs-tooling/src/reference/cli/meta/commands');
  const records = targets.map(target => {
    const manifestBytes = secureReadRegularFile(repositoryRoot, target.manifestPath, 'CLI derivation manifest').bytes;
    let manifest;
    try { manifest = JSON.parse(manifestBytes.toString('utf8')); } catch {
      throw new Error(`CLI derivation manifest is not valid JSON: ${target.manifestPath}`);
    }
    const validated = cliDerivationValidator.validateCliDerivationManifest({fragmentRoot, manifestPath: path.join(repositoryRoot, target.manifestPath), locale: target.locale});
    if (validated.toolingSha !== manifest.toolingSha) throw new Error(`CLI derivation manifest tooling SHA mismatch: ${target.manifestPath}`);
    return {locale: target.locale, manifestPath: target.manifestPath, sha256: hashBytes(manifestBytes), toolingSha: validated.toolingSha, fragmentCount: Object.keys(validated.fragmentHashes).length};
  });
  const toolingShas = new Set(records.map(record => record.toolingSha));
  if (toolingShas.size !== 1) throw new Error('CLI derivation manifests must use one tooling SHA');
  return {records};
}

function assertExactKeys(value, expected, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} must be an object`);
  }
  const actual = Object.keys(value).sort(compareBinary);
  const wanted = [...expected].sort(compareBinary);
  if (JSON.stringify(actual) !== JSON.stringify(wanted)) {
    throw new Error(`${label} must contain exactly: ${wanted.join(', ')}`);
  }
}

function validateContentManifest(bytes, content, site, relativePath) {
  let manifest;
  try {
    manifest = JSON.parse(bytes.toString('utf8'));
  } catch (error) {
    throw new Error(`Content manifest is not valid JSON: ${relativePath}`);
  }
  assertExactKeys(manifest, ['schemaVersion', 'site', 'plugin', 'source', 'inventory'], 'content manifest');
  if (manifest.schemaVersion !== 1) throw new Error(`Content manifest schemaVersion must be 1: ${relativePath}`);
  if (manifest.site !== site) throw new Error(`Content manifest site must be ${site}: ${relativePath}`);
  if (manifest.plugin !== content.id) {
    throw new Error(`Content manifest plugin must be ${content.id}: ${relativePath}`);
  }
  assertExactKeys(manifest.source, ['repository', 'legacyPath', 'commit', 'treeId'], 'content manifest source');
  if (typeof manifest.source.repository !== 'string' || manifest.source.repository.length === 0) {
    throw new Error(`Content manifest source repository is invalid: ${relativePath}`);
  }
  const legacyPath = manifest.source.legacyPath;
  if (
    typeof legacyPath !== 'string' || legacyPath.length === 0 || legacyPath.startsWith('/') ||
    legacyPath.includes('\\') || legacyPath.split('/').some(segment => !segment || segment === '.' || segment === '..')
  ) {
    throw new Error(`Content manifest legacyPath is invalid: ${relativePath}`);
  }
  if (!/^[0-9a-f]{40}$/u.test(manifest.source.commit)) {
    throw new Error(`Content manifest source commit is invalid: ${relativePath}`);
  }
  if (!/^[0-9a-f]{40}$/u.test(manifest.source.treeId)) {
    throw new Error(`Content manifest source treeId is invalid: ${relativePath}`);
  }
  assertExactKeys(manifest.inventory, ['trackedFileCount', 'gitLsTreeSha256'], 'content manifest inventory');
  if (!Number.isSafeInteger(manifest.inventory.trackedFileCount) || manifest.inventory.trackedFileCount < 0) {
    throw new Error(`Content manifest inventory trackedFileCount is invalid: ${relativePath}`);
  }
  if (!/^[0-9a-f]{64}$/u.test(manifest.inventory.gitLsTreeSha256)) {
    throw new Error(`Content manifest inventory gitLsTreeSha256 is invalid: ${relativePath}`);
  }
}

function hashContentManifests(repositoryRoot, manifests, profile, tracked = new Set(trackedFiles(repositoryRoot))) {
  const expected = new Map(profile.content.map(content => [
    `${content.sourcePath}/content-manifest.json`,
    content,
  ]));
  const counts = new Map();
  for (const relativePath of manifests) {
    const normalized = normalizeRelativePath(relativePath);
    assertSafePathChain(
      repositoryRoot,
      confinedPath(repositoryRoot, normalized, 'content manifest'),
      'content manifest',
    );
    counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
  }
  for (const [relativePath, content] of expected) {
    if (counts.get(relativePath) !== 1) {
      throw new Error(`Content plugin ${content.id} at ${content.sourcePath} requires exactly one tracked root content manifest`);
    }
  }
  for (const relativePath of counts.keys()) {
    if (!expected.has(relativePath)) {
      throw new Error(`Content manifest is not the declared root manifest of a profile content plugin: ${relativePath}`);
    }
  }
  return [...counts.keys()].sort(compareBinary).map(relativePath => {
    const normalized = normalizeRelativePath(relativePath);
    confinedPath(repositoryRoot, normalized, 'content manifest');
    const {bytes, mode} = secureReadRegularFile(repositoryRoot, normalized, 'content manifest');
    if (!tracked.has(normalized)) {
      throw new Error(`Content manifest must be a checked-in file: ${relativePath}`);
    }
    validateContentManifest(bytes, expected.get(normalized), profile.id, normalized);
    return {
      path: normalized,
      mode,
      sha256: hashBytes(bytes),
    };
  });
}

function routeForHtml(relativePath) {
  const normalized = normalizeRelativePath(relativePath);
  if (normalized === 'index.html') return '/';
  if (normalized.endsWith('/index.html')) return `/${normalized.slice(0, -'/index.html'.length)}`;
  return `/${normalized.slice(0, -'.html'.length)}`;
}

function routeInventories(site, routes, repositoryRoot) {
  if (site === 'en') {
    return {
      en: routes.filter(route => !pathInRoot(route, '/ja-JP')),
      jaJP: routes.filter(route => pathInRoot(route, '/ja-JP')),
    };
  }
  const toolsRoot = 'content/zh-CN/guides/tutorials/tools';
  const toolFiles = walkReleaseInputRoot(repositoryRoot, toolsRoot)
    .filter(relativePath => /\.mdx?$/u.test(relativePath));
  const sidebarPath = 'generated/zh-CN/sidebars/tools.sidebar.js';
  const sidebarAbsolute = confinedPath(repositoryRoot, sidebarPath, 'Tools sidebar');
  secureReadRegularFile(repositoryRoot, sidebarPath, 'Tools sidebar');
  const resolvedSidebar = requireFromApp.resolve(sidebarAbsolute);
  delete requireFromApp.cache[resolvedSidebar];
  const loaded = requireFromApp(resolvedSidebar);
  const sidebar = loaded?.default ?? loaded;
  const sidebarDocIds = new Set();
  const visitSidebar = value => {
    if (Array.isArray(value)) {
      for (const child of value) visitSidebar(child);
      return;
    }
    if (!value || typeof value !== 'object') return;
    if (value.type === 'doc' && typeof value.id === 'string') sidebarDocIds.add(value.id);
    if (value.type === 'category' && value.link?.type === 'doc' && typeof value.link.id === 'string') {
      sidebarDocIds.add(value.link.id);
    }
    visitSidebar(value.items);
  };
  visitSidebar(sidebar);
  if ([...sidebarDocIds].some(id => id === 'docs-agents' || id.startsWith('docs-agents/'))) {
    throw new Error('Chinese Tools sidebar must not contain a docs-agents node');
  }
  const routeSet = new Set(routes);
  if (routes.some(route => route === '/docs-agents' || route.startsWith('/docs-agents/'))) {
    throw new Error('Chinese build must not contain a docs-agents route');
  }
  const tools = toolFiles.map(relativePath => {
    const text = secureReadRegularFile(repositoryRoot, relativePath, 'Chinese Tools document').bytes.toString('utf8');
    const frontmatter = /^---\s*\n([\s\S]*?)\n---(?:\s*\n|$)/u.exec(text)?.[1] ?? '';
    const rawSlug = /^slug:\s*['"]?([^'"\n]+)['"]?\s*$/mu.exec(frontmatter)?.[1]?.trim();
    const docId = relativePath.slice('content/zh-CN/guides/'.length).replace(/\.mdx?$/u, '');
    if (!sidebarDocIds.has(docId)) throw new Error(`Chinese Tools document is not reachable from the composed sidebar: ${relativePath}`);
    const slug = rawSlug ? rawSlug.replace(/^\/+|\/+$/gu, '') : docId;
    const route = `/docs/${slug}`.replace(/\/{2,}/gu, '/');
    if (!routeSet.has(route)) throw new Error(`Chinese Tools document route is missing from the final build: ${route}`);
    return route;
  }).sort(compareBinary);
  return {tools, toolsSidebarReachable: [...tools]};
}

function walkArtifactTree(repositoryRoot, root, current = root, records = [], routeSources = new Map()) {
  const relative = path.relative(root, current);
  const stat = assertSafePathChain(repositoryRoot, current, 'artifact tree');
  if (relative && normalizeRelativePath(relative) !== provenanceFile) {
    const record = {path: normalizeRelativePath(relative), mode: stat.mode & 0o777, type: stat.isDirectory() ? 'directory' : 'file'};
    if (stat.isFile()) {
      const repositoryRelative = normalizeRelativePath(path.relative(repositoryRoot, current));
      record.hash = hashBytes(secureReadRegularFile(repositoryRoot, repositoryRelative, 'artifact file').bytes);
      if (relative.endsWith('.html')) {
        const route = routeForHtml(relative);
        const existing = routeSources.get(route);
        if (existing && existing !== record.path) {
          throw new Error(`Route collision for ${route}: ${existing} and ${record.path}`);
        }
        routeSources.set(route, record.path);
      }
    } else if (!stat.isDirectory()) {
      throw new Error(`Artifact tree contains unsupported entry: ${record.path}`);
    }
    records.push(record);
  }
  if (stat.isDirectory()) {
    for (const child of fs.readdirSync(current).sort(compareBinary)) {
      if (!relative && child === provenanceFile) continue;
      walkArtifactTree(repositoryRoot, root, path.join(current, child), records, routeSources);
    }
  }
  return {records, routes: [...routeSources.keys()].sort(compareBinary)};
}

function resolveBuildDirectory(repositoryRoot, site, buildDirectory) {
  if (site !== 'en' && site !== 'zh-CN') throw new Error(`Unsupported site: ${site}`);
  const expected = path.resolve(repositoryRoot, 'build', site);
  const actual = path.resolve(buildDirectory);
  if (actual !== expected) {
    throw new Error(`Build directory must be confined to build/${site}`);
  }
  const stat = assertSafePathChain(repositoryRoot, actual, 'build directory');
  if (!stat.isDirectory()) throw new Error(`Build path is not a directory: build/${site}`);
  return actual;
}

function secureWriteProvenance(repositoryRoot, buildRoot, bytes) {
  assertSafePathChain(repositoryRoot, buildRoot, 'build directory');
  const outputPath = path.join(buildRoot, provenanceFile);
  const temporaryPath = path.join(
    buildRoot,
    `.${provenanceFile}.${process.pid}.${randomUUID()}.tmp`,
  );
  const noFollow = typeof fs.constants.O_NOFOLLOW === 'number' ? fs.constants.O_NOFOLLOW : 0;
  let descriptor;
  try {
    descriptor = fs.openSync(
      temporaryPath,
      fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | noFollow,
      0o600,
    );
    const stat = fs.fstatSync(descriptor);
    if (!stat.isFile()) throw new Error('Build provenance output must be a regular file');
    fs.writeFileSync(descriptor, bytes);
    fs.fsyncSync(descriptor);
    fs.fchmodSync(descriptor, 0o644);
    fs.closeSync(descriptor);
    descriptor = undefined;
    assertSafePathChain(repositoryRoot, buildRoot, 'build directory');
    fs.renameSync(temporaryPath, outputPath);

    let directoryDescriptor;
    try {
      directoryDescriptor = fs.openSync(buildRoot, fs.constants.O_RDONLY);
      fs.fsyncSync(directoryDescriptor);
    } catch (error) {
      if (!['EINVAL', 'ENOTSUP', 'EISDIR'].includes(error?.code)) throw error;
    } finally {
      if (directoryDescriptor !== undefined) fs.closeSync(directoryDescriptor);
    }
  } finally {
    if (descriptor !== undefined) fs.closeSync(descriptor);
    try {
      fs.unlinkSync(temporaryPath);
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }
  }
  assertSafePathChain(repositoryRoot, outputPath, 'build provenance output');
  return outputPath;
}

function git(repositoryRoot, args) {
  return execFileSync('git', args, {
    maxBuffer: GIT_MAX_BUFFER,
    cwd: repositoryRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function resolveExternalSnapshot(environment) {
  const hasCommit = Object.hasOwn(environment, 'ZDOC_PROVENANCE_COMMIT');
  const hasWorktree = Object.hasOwn(environment, 'ZDOC_PROVENANCE_WORKTREE');
  if (!hasCommit && !hasWorktree) return undefined;
  if (!hasCommit || !hasWorktree) {
    throw new Error('External snapshot provenance requires both commit and worktree mode');
  }
  const commit = String(environment.ZDOC_PROVENANCE_COMMIT);
  const workingTree = String(environment.ZDOC_PROVENANCE_WORKTREE);
  if (workingTree !== externalSnapshotWorktree) {
    throw new Error(`External snapshot provenance worktree mode must be ${externalSnapshotWorktree}`);
  }
  if (!/^[0-9a-f]{40}$/u.test(commit)) {
    throw new Error('External snapshot provenance commit must be a 40-character lowercase Git SHA');
  }
  const trackedInputInventory = String(environment.ZDOC_PROVENANCE_TRACKED_INPUTS ?? '');
  if (!trackedInputInventory) {
    throw new Error('External snapshot provenance requires a localization tracked inventory');
  }
  return {commit, workingTree, trackedInputInventory};
}

function declaredContentManifests(profile) {
  return profile.content
    .map(content => `${content.sourcePath}/content-manifest.json`)
    .sort(compareBinary);
}

export function writeBuildProvenance({
  repositoryRoot,
  site,
  buildDirectory,
  profile,
  contentManifests,
  environment = process.env,
  pnpmVersion,
}) {
  const requestedRoot = path.resolve(repositoryRoot);
  const root = resolveRepositoryRoot(requestedRoot);
  validateJsonSafe(profile);
  const parsedProfile = SiteProfileSchema.parse(profile);
  if (parsedProfile.id !== site) {
    throw new Error(`Resolved profile site ${parsedProfile.id} does not match requested site ${site}`);
  }
  if (parsedProfile.outputDir !== `build/${site}`) {
    throw new Error(`Resolved profile outputDir must be build/${site}`);
  }
  const externalSnapshot = resolveExternalSnapshot(environment);
  const candidateWorkspace = resolveCandidateWorkspace(environment, site, externalSnapshot);
  const requestedBuildRelative = path.relative(requestedRoot, path.resolve(buildDirectory));
  const buildRoot = resolveBuildDirectory(root, site, path.resolve(root, requestedBuildRelative));
  const selectionMode = contentManifests === undefined
    ? (externalSnapshot ? 'profile-declared' : 'discovered')
    : 'explicit';
  const selectedContentManifests = contentManifests ?? (
    externalSnapshot ? declaredContentManifests(parsedProfile) : discoverContentManifests(root, parsedProfile)
  );
  const snapshotDeclaredManifests = externalSnapshot
    ? new Set(declaredContentManifests(parsedProfile))
    : undefined;
  const contentManifestRecords = hashContentManifests(
    root,
    selectedContentManifests,
    parsedProfile,
    snapshotDeclaredManifests,
  );
  const {records: artifactRecords, routes} = walkArtifactTree(root, buildRoot);
  const {records: localizationInputRecords, candidateRecords, candidateDeleted} = hashLocalizationInputs(root, site, {
    trackedInputInventory: externalSnapshot?.trackedInputInventory,
    candidateWorkspace,
  });
  const localizationInputs = {
    records: localizationInputRecords,
    ...(candidateWorkspace ? {
      candidateWorkspace: {
        target: candidateWorkspace.target,
        toolingSha: candidateWorkspace.toolingSha,
        sourceSha: candidateWorkspace.sourceSha,
        records: candidateRecords,
        deleted: candidateDeleted,
      },
    } : {}),
  };
  const finalRouteInventories = routeInventories(site, routes, root);
  const restDerivation = hashRestDerivationEvidence(root, site);
  const cliDerivation = hashCliDerivationEvidence(root, site);
  const selectedEnvironment = Object.fromEntries(
    allowedEnvironmentFields
      .filter(name => environment[name] !== undefined)
      .map(name => [name, String(environment[name])]),
  );
  const commit = externalSnapshot?.commit ?? git(root, ['rev-parse', 'HEAD']);
  if (!/^[0-9a-f]{40}$/u.test(commit)) throw new Error(`Git returned an invalid commit: ${commit}`);
  const workingTree = externalSnapshot?.workingTree ?? (
    git(root, ['status', '--porcelain', '--untracked-files=normal']).length === 0 ? 'clean' : 'dirty'
  );

  const manifest = {
    schemaVersion: 1,
    repository: 'zdoc',
    commit,
    workingTree,
    site,
    contentManifests: {
      mode: selectionMode,
      records: contentManifestRecords,
    },
    localizationInputs,
    ...(restDerivation ? {restDerivation} : {}),
    ...(cliDerivation ? {cliDerivation} : {}),
    routeInventories: finalRouteInventories,
    componentHashes: {
      profile: hashCanonical(parsedProfile),
      lockfile: hashRequiredFile(root, 'pnpm-lock.yaml', 'pnpm lockfile'),
      dependencies: hashRequiredFile(root, 'migration/dependencies.json', 'dependency ledger'),
      legacyFiles: hashRequiredFile(root, 'migration/legacy-files.json', 'legacy file ledger'),
      contentManifests: hashCanonical(contentManifestRecords),
      localizationInputs: hashCanonical(localizationInputs),
      ...(restDerivation ? {restDerivation: hashCanonical(restDerivation)} : {}),
      ...(cliDerivation ? {cliDerivation: hashCanonical(cliDerivation)} : {}),
      routes: hashCanonical(routes),
      routeInventories: hashCanonical(finalRouteInventories),
      environment: hashCanonical(selectedEnvironment),
    },
    environmentFields: Object.keys(selectedEnvironment).sort(),
    routes,
    toolchain: {
      node: process.versions.node,
      pnpm: pnpmVersion ?? execFileSync('pnpm', ['--version'], {cwd: root, encoding: 'utf8'}).trim(),
    },
    artifactHash: hashCanonical(artifactRecords),
  };
  const outputPath = secureWriteProvenance(root, buildRoot, canonicalJson(manifest));
  return {manifest: canonicalize(manifest), outputPath};
}

function parseArguments(argv) {
  const options = {contentManifests: []};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const value = argv[index + 1];
    if (argument === '--site') options.site = value;
    else if (argument === '--build') options.buildDirectory = value;
    else if (argument === '--content-manifest') options.contentManifests.push(value);
    else throw new Error(`Unknown argument: ${argument}`);
    if (value === undefined) throw new Error(`Missing value for ${argument}`);
    index += 1;
  }
  if (!options.site) throw new Error('Missing required --site');
  if (!options.buildDirectory) throw new Error('Missing required --build');
  return options;
}

export function discoverContentManifests(repositoryRoot, profile) {
  const tracked = new Set(trackedFiles(repositoryRoot));
  return profile.content
    .map(content => `${content.sourcePath}/content-manifest.json`)
    .filter(relativePath => tracked.has(relativePath))
    .sort(compareBinary);
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  const repositoryRoot = toolRepositoryRoot;
  const profile = resolveSiteProfile(options.site);
  writeBuildProvenance({
    repositoryRoot,
    site: options.site,
    buildDirectory: path.resolve(process.cwd(), options.buildDirectory),
    profile,
    contentManifests: options.contentManifests.length > 0 ? options.contentManifests : undefined,
  });
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : undefined;
if (invokedPath === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}

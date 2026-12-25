'use strict';

const {execFileSync} = require('node:child_process');
const {setTimeout: pauseFor} = require('node:timers/promises');
const {inspectSync} = require('./master-tooling-sync');

const MAX_COMMITS = 16;
const SHA = /^[0-9a-f]{40}$/;
const ZH = /^localized-docs\/zh-CN\/guides\/pages\/[a-z0-9]+(?:-[a-z0-9]+)*\/(?:source\.md|\.baseline\.json)$/;
const EN = /^cloud-docs\/guides\/pages\/[a-z0-9]+(?:-[a-z0-9]+)*\/source\.md$/;

function git(cwd, ...args) {
  return execFileSync('git', ['--no-replace-objects', ...args], {cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024});
}

function refresh(cwd) {
  git(cwd, 'fetch', '--no-tags', 'origin', 'master', 'dev');
  const [master, dev] = git(cwd, 'rev-parse', 'origin/master', 'origin/dev').trim().split('\n');
  return {master, dev};
}

// Check every new commit (including merged topic commits) so a revert cannot
// hide a tooling change. The selected master must stay on the first-parent line.
function batchLocale(cwd, base, tip, pinned) {
  const list = git(cwd, 'rev-list', '--parents', '--max-count=' + (MAX_COMMITS + 1), base + '..' + tip).trim();
  const rows = list.split('\n');
  if (!list || rows.length > MAX_COMMITS) return null;
  const parents = new Map();
  let locale;
  for (const row of rows) {
    const [commit, first, , extra] = row.split(' ');
    if (!first || extra) return null;
    parents.set(commit, first);
    const raw = git(cwd, 'diff-tree', '-r', '--no-renames', '--no-abbrev', '--no-commit-id', '--raw', '-z', first, commit);
    if (!raw) return null;
    const entries = raw.slice(0, -1).split('\0');
    for (let i = 0; i < entries.length; i += 2) {
      if (!/^:100644 100644 [0-9a-f]{40} [0-9a-f]{40} M$/.test(entries[i])) return null;
      const file = entries[i + 1];
      const site = ZH.test(file) ? 'zh-CN' : EN.test(file) ? 'en' : null;
      if (!site || (locale && locale !== site)) return null;
      locale = site;
    }
  }
  let found = false;
  for (let cursor = tip; cursor !== base; cursor = parents.get(cursor)) {
    if (!parents.has(cursor)) return null;
    if (cursor === pinned) found = true;
  }
  return found ? locale : null;
}

async function selectBatch({
  cwd = process.cwd(), environment = process.env, devSha = environment.DEV_SHA, toolingSha = environment.TOOLING_SHA,
  readRefs = () => refresh(cwd), pause = pauseFor,
} = {}) {
  if (environment.GITHUB_EVENT_NAME !== 'push' || environment.GUIDES_PUBLISH_MODE !== 'git' ||
      environment.GUIDES_TOC_SOURCE !== 'git' || environment.GITHUB_REF !== 'refs/heads/master' ||
      environment.GITHUB_REF_PROTECTED !== 'true' || environment.GITHUB_RUN_ATTEMPT !== '1') return toolingSha;
  if (!SHA.test(toolingSha) || !SHA.test(devSha)) throw new Error('Invalid sync pins');
  const base = git(cwd, 'merge-base', devSha, toolingSha).trim();
  const site = batchLocale(cwd, base, toolingSha, toolingSha);
  if (!site) return toolingSha;
  function next(previous) {
    const {master, dev} = readRefs();
    if (dev !== devSha) throw new Error('The dev baseline moved during candidate setup');
    if (!SHA.test(master) || git(cwd, 'merge-base', previous, master).trim() !== previous) {
      throw new Error('The master history moved backwards or diverged during candidate setup');
    }
    if (master === toolingSha || git(cwd, 'merge-base', devSha, master).trim() !== base ||
        batchLocale(cwd, base, master, toolingSha) !== site) return toolingSha;
    return master;
  }
  const first = next(toolingSha);
  if (first === toolingSha) return toolingSha;

  // A real burst arrived during dependency setup. Give it one short window,
  // then pin once. Ordinary pushes have no timer and a long burst cannot starve sync.
  await pause(10000);
  const latest = next(first);
  if (latest === toolingSha || !inspectSync({cwd, devSha, toolingSha: latest}).needsSync) return toolingSha;
  return latest;
}

if (require.main === module) {
  selectBatch().then(sha => process.stdout.write(sha + '\n')).catch(error => {
    console.error('Could not refresh the sync candidate:', error.message);
    process.exitCode = 1;
  });
}

module.exports = {selectBatch};

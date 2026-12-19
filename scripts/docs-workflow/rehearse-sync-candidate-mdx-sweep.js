#!/usr/bin/env node
'use strict';

// Step four of the sync-candidate rehearsal pipeline (rehearse-sync-candidate.js):
// after compose → regenerate → verify, compile every Markdown page the
// candidate-derived content groups regenerated. The sync's dispatched site
// validation is otherwise the first real MDX compile in the pipeline: the
// 2026-12-19 #2460 sync failed there because the new CMEK descriptions carry
// `https://<vault-name>.vault.azure.net/keys/<key-name>` and MDX parsed the
// bare `<key-name>` as a JSX element ("Expected a closing tag"), while the
// rehearsal and the PR gates only ever check structure (parity compares
// names/types/flags, the contract verifies inventories — prose is a narrative
// input neither consumes). This sweep moves that first compile onto the pull
// request.
//
// Scope is deliberately the contract's content-prefixed candidateDerivedPaths
// — exactly the trees the candidate regenerated and the only trees a
// tooling-side change can alter. Dev-authored prose is out of scope by
// design: it is not regenerated here and production fetch/build owns it.
//
// Front matter: every page in scope is generator-emitted with single-line
// quoted YAML values, so an anchored regex strip (the same content gray-matter
// would return) is sufficient before compiling. Compilation uses
// `@mdx-js/mdx` from the candidate's own `apps/docs` dependency tree, with no
// Docusaurus remark plugins: plugin features (GFM tables, admonition
// directives) degrade to plain markdown instead of erroring, while the target
// class — JSX parse failures — still surfaces.

const fs = require('node:fs');
const path = require('node:path');

const {loadContract} = require('./master-tooling-sync');

const FRONT_MATTER = /^---\r?\n[\s\S]*?\r?\n---\r?\n/;
const MAX_REPORTED_FAILURES = 10;

function selectContentTargets({cwd, contract}) {
  const targets = [];
  for (const derived of [...contract.candidateDerivedPaths].sort((left, right) => left.localeCompare(right, 'en'))) {
    if (!derived.startsWith('content/')) continue;
    const root = path.join(cwd, derived);
    if (!fs.existsSync(root)) continue;
    targets.push({root, relative: derived});
  }
  return targets;
}

function walkMarkdownFiles(root) {
  const files = [];
  const visit = directory => {
    for (const entry of fs.readdirSync(directory, {withFileTypes: true}).sort((left, right) => left.name.localeCompare(right.name, 'en'))) {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (entry.name.endsWith('.md')) files.push(full);
    }
  };
  visit(root);
  return files;
}

async function compileContentTree({cwd, contract, compile, log = () => {}}) {
  const targets = selectContentTargets({cwd, contract});
  const failures = [];
  let total = 0;
  for (const target of targets) {
    const files = walkMarkdownFiles(target.root);
    for (const file of files) {
      total += 1;
      const body = fs.readFileSync(file, 'utf8').replace(FRONT_MATTER, '');
      try {
        await compile(body);
      } catch (error) {
        failures.push({
          file: path.relative(cwd, file),
          group: target.relative,
          message: String(error.message).split('\n')[0],
        });
      }
    }
    log(`[sync-candidate-mdx-sweep] ${target.relative}: ${files.length} pages`);
  }
  return Object.freeze({total, failures, targets: targets.map(target => target.relative)});
}

function failureSummary(failures, total, maxReported = MAX_REPORTED_FAILURES) {
  const listed = failures.slice(0, maxReported);
  return [
    `SYNC_CANDIDATE_MDX_INVALID: ${failures.length} of ${total} regenerated Markdown pages failed MDX compilation`,
    ...listed.map(failure => `- ${failure.file}: ${failure.message}`),
    ...(failures.length > listed.length ? [`… and ${failures.length - listed.length} more`] : []),
  ].join('\n');
}

async function main() {
  const cwd = process.cwd();
  const contract = loadContract({cwd});
  const compile = require(require.resolve('@mdx-js/mdx', {paths: [path.join(cwd, 'apps/docs')]})).compile;
  const {total, failures, targets} = await compileContentTree({cwd, contract, compile, log: message => process.stdout.write(`${message}\n`)});
  process.stdout.write(`[sync-candidate-mdx-sweep] compiled ${total} pages across ${targets.length} candidate-derived content groups\n`);
  if (failures.length) {
    console.error(failureSummary(failures, total));
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(`sync-candidate-mdx-sweep failed: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = {compileContentTree, failureSummary, selectContentTargets, walkMarkdownFiles};

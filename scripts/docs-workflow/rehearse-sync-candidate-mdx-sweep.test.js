'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {loadContract} = require('./master-tooling-sync');
const {compileContentTree, failureSummary, selectContentTargets} = require('./rehearse-sync-candidate-mdx-sweep');

const repositoryRoot = path.resolve(__dirname, '../..');
const contract = loadContract({cwd: repositoryRoot});

function fixture({contract: contractOverride} = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zdoc-mdx-sweep-'));
  // Directories always mirror the real (imported) contract; a test that wants
  // an extra contract entry keeps it directory-less to prove existence filtering.
  for (const derived of contract.candidateDerivedPaths) {
    if (!derived.startsWith('content/')) continue;
    fs.mkdirSync(path.join(root, derived), {recursive: true});
  }
  return {root, contract: contractOverride ?? contract};
}

function write(root, relative, contents) {
  const target = path.join(root, relative);
  fs.mkdirSync(path.dirname(target), {recursive: true});
  fs.writeFileSync(target, contents);
}

const GOOD_PAGE = `---
title: "zillizcloud_example (Resource) | Cloud"
slug: /terraform/resources/zillizcloud_example
---

# zillizcloud_example (Resource)

Body prose with a \\\` fenced block:

\`\`\`terraform
resource "zillizcloud_example" "example" {
  key_url = "https://<vault-name>.vault.azure.net/keys/<key-name>"
}
\`\`\`
`;

// A generator-emitted description carrying the pseudo-tag class from the
// 2026-12-19 #2460 sync failure (run 50506283296).
const BAD_PAGE = `---
title: "bad | Cloud"
---

Key URL (https://<vault-name>.vault.azure.net/keys/<key-name>).
`;

test('selectContentTargets keeps only existing content-prefixed contract entries, sorted', () => {
  const {root} = fixture();
  const targets = selectContentTargets({cwd: root, contract});
  const expected = contract.candidateDerivedPaths
    .filter(derived => derived.startsWith('content/'))
    .sort((left, right) => left.localeCompare(right, 'en'));
  assert.deepEqual(targets.map(target => target.relative), expected);
  for (const target of targets) assert.equal(fs.existsSync(target.root), true);
  // A contract entry whose directory is absent from the checkout is skipped.
  const missing = fixture({contract: {
    ...contract,
    candidateDerivedPaths: [...contract.candidateDerivedPaths, 'content/en/reference/absent-group'],
  }});
  assert.equal(
    selectContentTargets({cwd: missing.root, contract: missing.contract})
      .some(target => target.relative === 'content/en/reference/absent-group'),
    false,
  );
});

test('compileContentTree compiles good pages and fences, and reports failing pseudo-tags with capped listings', async () => {
  const {root} = fixture();
  const terraformDir = 'content/en/reference/terraform/resources';
  write(root, `${terraformDir}/good.md`, GOOD_PAGE);
  write(root, `${terraformDir}/bad.md`, BAD_PAGE);

  const realCompile = require(require.resolve('@mdx-js/mdx', {paths: [path.join(repositoryRoot, 'apps/docs')]})).compile;
  const {total, failures} = await compileContentTree({
    cwd: root,
    contract,
    compile: realCompile,
    log: () => {},
  });

  assert.equal(total, 2);
  assert.equal(failures.length, 1);
  assert.equal(failures[0].file, `${terraformDir}/bad.md`);
  assert.match(failures[0].message, /Expected a closing tag/);
  assert.equal(failures[0].group, 'content/en/reference/terraform');

  const summary = failureSummary(failures, total);
  assert.match(summary, /SYNC_CANDIDATE_MDX_INVALID: 1 of 2/);
  assert.match(summary, /bad\.md: Expected a closing tag/);
});

test('compileContentTree keeps front matter out of the compiler and aggregates capped failure reports', async () => {
  const {root} = fixture();
  const groupDir = 'content/en/reference/terraform/resources';
  // Braces in the front matter must never reach the MDX compiler.
  write(root, `${groupDir}/frontmatter.md`, '---\ntitle: "weird { brace | Cloud"\n---\n\nPlain body.\n');
  // Good page without front matter edge cases.
  write(root, `${groupDir}/plain.md`, '# Plain\n\nBody.\n');
  const many = Array.from({length: 14}, (_, index) => `---\ntitle: "bad ${index} | Cloud"\n---\n\nBad <tag-${index}> page.\n`);
  many.forEach((contents, index) => write(root, `${groupDir}/bad-${String(index).padStart(2, '0')}.md`, contents));

  const realCompile = require(require.resolve('@mdx-js/mdx', {paths: [path.join(repositoryRoot, 'apps/docs')]})).compile;
  const {total, failures} = await compileContentTree({
    cwd: root,
    contract,
    compile: realCompile,
    log: () => {},
  });

  assert.equal(total, 16);
  // frontmatter.md compiles (front matter stripped); the 14 pseudo-tag pages fail.
  assert.equal(failures.length, 14);
  assert.equal(failures.some(failure => failure.file.endsWith('frontmatter.md')), false);

  const summary = failureSummary(failures, total);
  assert.match(summary, /SYNC_CANDIDATE_MDX_INVALID: 14 of 16/);
  assert.equal(summary.split('\n').length, 1 + 10 + 1, 'summary lists at most 10 failures plus header and overflow line');
  assert.match(summary, /… and 4 more/);
});

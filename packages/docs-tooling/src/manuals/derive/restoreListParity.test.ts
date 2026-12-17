import {readFileSync} from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';

import {referenceSidebars} from './workflowUnits';

// scripts/restore-generated-state.sh manages a hand-maintained list of
// generated sidebars and runs in lanes without installed dependencies, so it
// cannot derive from the registry. This parity check lives under manuals/ so
// it runs on every registry-touching PR (the manual-registry-and-workflow-units
// selector runs the manuals vitest suite) — a lagging shell list fails the PR
// instead of the production fetch readiness gate (the #1515 -> #1595 outage
// pattern this guards against).
// Sidebars the shell list must restore that are NOT reference-manual sidebars:
// the TOC control-plane workstream (its own registry) publishes the English
// release-notes sidebar, and the restore list is the only place that knows it.
const EXTRA_MANAGED_SIDEBARS = [
  'generated/en/sidebars/releases.sidebar.js',
];

const expectedManagedSidebars = [
  'generated/en/sidebars/guides.sidebar.js',
  'generated/en/sidebars/guides-byoc.sidebar.js',
  ...EXTRA_MANAGED_SIDEBARS,
  ...referenceSidebars().map((sidebar) => `generated/en/sidebars/${sidebar}.sidebar.js`),
];

describe('restore-generated-state shell list parity', () => {
  it('keeps the managed per-manual sidebar entries aligned with the registry', () => {
    const script = readFileSync(path.resolve(__dirname, '../../../../../scripts/restore-generated-state.sh'), 'utf8');
    const listMatch = script.match(/paths=\(\n(?:\s+"[^"\n]+"\n)+\)/);
    expect(listMatch, 'restore-generated-state.sh must keep its managed paths= list').toBeTruthy();
    const managed = (listMatch![0].match(/"([^"]+)"/g) ?? []).map((entry) => entry.slice(1, -1));
    const sidebarEntries = managed.filter((entry) => /^generated\/en\/sidebars\/[^/]+\.sidebar\.js$/.test(entry));
    expect(sidebarEntries).toEqual(expectedManagedSidebars);
  });
});

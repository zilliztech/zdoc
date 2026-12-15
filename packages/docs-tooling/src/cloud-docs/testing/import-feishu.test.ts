// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_CLOUD_BETA_VALUES } from '../adapters/fs-reader.ts'
import { parseCloudPageConfig } from '../core/config.ts'
import { importSingleFeishuPage } from '../core/import-feishu.ts'

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 })

const repoRoot = resolve(import.meta.dirname, '../../../../..')
const cliEntry = resolve(repoRoot, 'scripts/docs-tooling.js')

function runCli(args: string[]) {
  return spawnSync(process.execPath, [cliEntry, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: process.env,
  })
}

function buildSyntheticDevTree(baseDir: string, options: { includeUnresolvedLink?: boolean; includeLocalImage?: boolean } = {}) {
  const devDir = join(baseDir, 'dev-checkout')
  const guidesRel = 'tutorials/management/access-control/privilege-reference/platform-privileges.md'
  const byocRel = 'tutorials/management/access-control/privilege-reference/platform-privileges.md'
  const faqAccountRel = 'tutorials/get-started/faqs/faq-account.md'
  const faqClusterRel = 'tutorials/get-started/faqs/faq-cluster.md'
  const otherRel = 'tutorials/get-started/email-accounts.md'

  mkdirSync(join(devDir, 'packages/docs-tooling/src/lark/meta/snapshots'), { recursive: true })
  mkdirSync(join(devDir, 'generated/en/manifests/shared-pages/guides'), { recursive: true })
  mkdirSync(join(devDir, 'generated/en/sidebars'), { recursive: true })
  mkdirSync(join(devDir, 'content/en/guides/tutorials/management/access-control/privilege-reference'), { recursive: true })
  mkdirSync(join(devDir, 'content/en/byoc/tutorials/management/access-control/privilege-reference'), { recursive: true })
  mkdirSync(join(devDir, 'content/en/guides/tutorials/get-started/faqs'), { recursive: true })
  mkdirSync(join(devDir, 'content/en/byoc/tutorials/get-started/faqs'), { recursive: true })

  const snapshot = {
    schema_version: 3,
    manual: 'guides',
    records: [
      {
        record_id: 'recShared1',
        table_id: 'tblDev',
        table_name: 'Development',
        placement_type: 'canonical',
        title: 'Snapshots',
        slug: 'snapshots',
        source_kind: 'shared-page',
        shared_page: { group: 'guides', page: 'snapshots' },
        publish_targets: ['Zilliz.SaaS'],
        output_paths: ['content/en/guides/tutorials/development/snapshots/snapshots.md'],
      },
      {
        record_id: 'recPriv',
        table_id: 'tblMgmt',
        table_name: 'Management',
        placement_type: 'canonical',
        title: 'Platform Privileges',
        slug: 'platform-privileges',
        doc_token: 'GsofwhPKqi0Bfkkk7YqcRzndnah',
        node_token: 'GsofwhPKqi0Bfkkk7YqcRzndnah',
        origin_node_token: 'GsofwhPKqi0Bfkkk7YqcRzndnah',
        obj_token: 'V03XdWYDQoD8HAxL0n7cuTnNnpb',
        publish_targets: ['Zilliz.SaaS', 'Zilliz.PaaS'],
        output_paths: [`content/en/guides/${guidesRel}`, `content/en/byoc/${byocRel}`],
      },
      {
        record_id: 'recEmail',
        table_id: 'tblStart',
        table_name: 'Get Started',
        placement_type: 'canonical',
        title: 'Email Accounts',
        slug: 'email-accounts',
        doc_token: 'EmailDocToken1234567890',
        node_token: 'EmailNodeToken1234567890',
        origin_node_token: 'EmailOrigToken1234567890',
        obj_token: 'EmailObjToken1234567890',
        publish_targets: ['Zilliz.SaaS', 'Zilliz.PaaS'],
        output_paths: [`content/en/guides/${otherRel}`, `content/en/byoc/${otherRel}`],
      },
      {
        record_id: 'recDualDiff',
        table_id: 'tblMgmt',
        table_name: 'Management',
        placement_type: 'canonical',
        title: 'Network Access',
        slug: 'network-access',
        doc_token: 'NetDocToken1234567890',
        publish_targets: ['Zilliz.SaaS', 'Zilliz.PaaS'],
        output_paths: [
          'content/en/guides/tutorials/management/network-access.md',
          'content/en/byoc/tutorials/management/network-access.md',
        ],
      },
      {
        record_id: 'recFaqs',
        table_id: 'tblStart',
        table_name: 'Get Started',
        placement_type: 'canonical',
        title: 'FAQs',
        slug: 'faqs',
        doc_token: 'EV41wG08BiOWW8kbo9xcTGoPnKd',
        publish_targets: ['Zilliz.SaaS', 'Zilliz.PaaS'],
        output_paths: [],
      },
    ],
    navigation_records: [
      {
        record_id: 'recFaqs',
        table_id: 'tblStart',
        table_name: 'Get Started',
        placement_type: 'canonical',
        parent_record_ids: [],
        order: 10,
        title: 'FAQs',
        slug: 'faqs',
        doc_token: 'EV41wG08BiOWW8kbo9xcTGoPnKd',
      },
    ],
  }

  writeFileSync(
    join(devDir, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'),
    JSON.stringify(snapshot, null, 2),
  )

  writeFileSync(
    join(devDir, 'generated/en/manifests/shared-pages/guides/active.json'),
    JSON.stringify({
      pages: [
        {
          page: 'email-accounts',
          record: 'recEmail',
          feishu_token: 'EmailNodeToken1234567890',
          anchors: { doxcnUpdateEmailBlock12345: 'update-account-email-address' },
        },
      ],
    }),
  )

  writeFileSync(
    join(devDir, 'generated/en/sidebars/guides.sidebar.js'),
    `module.exports = ${JSON.stringify([
      { type: 'doc', id: 'tutorials/management/access-control/privilege-reference/platform-privileges' },
      { type: 'doc', id: 'tutorials/management/network-access' },
      { type: 'doc', id: 'tutorials/get-started/email-accounts' },
      {
        type: 'category',
        label: 'FAQs',
        key: 'category:tutorials/get-started/faqs',
        items: [
          { type: 'doc', id: 'tutorials/get-started/faqs/faq-account' },
          { type: 'doc', id: 'tutorials/get-started/faqs/faq-cluster' },
        ],
      },
    ])};`,
  )
  writeFileSync(
    join(devDir, 'generated/en/sidebars/guides-byoc.sidebar.js'),
    `module.exports = ${JSON.stringify([
      { type: 'doc', id: 'tutorials/management/access-control/privilege-reference/platform-privileges' },
      { type: 'doc', id: 'tutorials/management/network-access' },
      { type: 'doc', id: 'tutorials/get-started/email-accounts' },
      {
        type: 'category',
        label: 'FAQs',
        key: 'category:tutorials/get-started/faqs',
        items: [{ type: 'doc', id: 'tutorials/get-started/faqs/faq-account' }],
      },
    ])};`,
  )

  const privBody = (suffix: 'Cloud' | 'BYOC') => `---
title: "Platform Privileges | ${suffix}"
slug: /platform-privileges
sidebar_label: "Platform Privileges"
beta: PUBLIC
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Lists platform privileges for Zilliz Cloud. | ${suffix}"
type: origin
token: GsofwhPKqi0Bfkkk7YqcRzndnah
sidebar_position: 1
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';

# Platform Privileges

Lists platform privileges for Zilliz Cloud.

<Admonition type="info" icon="📘" title="Notes">

See [Email Accounts](https://zilliverse.feishu.cn/wiki/EmailObjToken1234567890#doxcnUpdateEmailBlock12345) before updating roles.${
    options.includeUnresolvedLink
      ? '\n\nBroken link: [Unmapped](https://zilliverse.feishu.cn/wiki/UnmappedToken9876543210).'
      : ''
  }${
    options.includeLocalImage ? '\n\n![Local](./assets/local.png)' : ''
  }

</Admonition>

## Role Matrix\\{#role-matrix}

| Resource | Org Owner | Project Admin | Read-Only |
| --- | --- | --- | --- |
| Project | Full | Manage | Read |

![Privileges Matrix](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef.png)
`

  writeFileSync(join(devDir, 'content/en/guides', guidesRel), privBody('Cloud'))
  writeFileSync(join(devDir, 'content/en/byoc', byocRel), privBody('BYOC'))

  writeFileSync(
    join(devDir, 'content/en/guides', otherRel),
    `---
title: "Email Accounts | Cloud"
slug: /email-accounts
beta: FALSE
description: "Manage email accounts. | Cloud"
type: origin
token: EmailNodeToken1234567890
displayed_sidebar: default
---

# Email Accounts

Manage email accounts.

## Update account email address\\{#update-account-email-address}

Steps to update.
`,
  )
  writeFileSync(
    join(devDir, 'content/en/byoc', otherRel),
    `---
title: "Email Accounts | BYOC"
slug: /email-accounts
beta: FALSE
description: "Manage email accounts. | BYOC"
type: origin
token: EmailNodeToken1234567890
displayed_sidebar: default
---

# Email Accounts

Manage email accounts.

## Update account email address\\{#update-account-email-address}

Steps to update.
`,
  )

  writeFileSync(
    join(devDir, 'content/en/guides/tutorials/management/network-access.md'),
    `---
title: "Network Access | Cloud"
slug: /network-access
beta: FALSE
description: "Configure network access. | Cloud"
type: origin
token: NetDocToken1234567890
displayed_sidebar: default
---

# Network Access

Configure network access.

Serverless clusters use managed PrivateLink endpoints.
`,
  )
  writeFileSync(
    join(devDir, 'content/en/byoc/tutorials/management/network-access.md'),
    `---
title: "Network Access | BYOC"
slug: /network-access
beta: FALSE
description: "Configure network access. | BYOC"
type: origin
token: NetDocToken1234567890
displayed_sidebar: default
---

# Network Access

Configure network access.

BYOC deployments run inside your own cloud VPC.
`,
  )

  // FAQs (including container faqs.md that must be excluded)
  writeFileSync(join(devDir, 'content/en/guides/tutorials/get-started/faqs/faqs.md'), '# FAQs Container')
  const faqAccountMdx = (suffix: 'CLOUD' | 'BYOC') => `---
title: "FAQ: Account | ${suffix}"
slug: /faq-account
sidebar_label: "FAQ: Account"
beta: FALSE
description: "Common account questions. | ${suffix}"
type: origin
token: EV41wG08BiOWW8kbo9xcTGoPnKd
sidebar_position: 1
displayed_sidebar: default
---

# FAQ: Account

Common account questions.

## Contents

- [How do I change email?](#custom-change-email)

## FAQs

### How do I change email?\\{#custom-change-email}

See [Email Accounts](./email-accounts#update-account-email-address).
`
  writeFileSync(join(devDir, 'content/en/guides', faqAccountRel), faqAccountMdx('CLOUD'))
  writeFileSync(join(devDir, 'content/en/byoc', faqAccountRel), faqAccountMdx('BYOC'))
  writeFileSync(
    join(devDir, 'content/en/guides', faqClusterRel),
    `---
title: "FAQ: Cluster | CLOUD"
slug: /faq-cluster
sidebar_label: "FAQ: Cluster"
beta: FALSE
description: "Common cluster questions. | CLOUD"
type: origin
token: EV41wG08BiOWW8kbo9xcTGoPnKd
sidebar_position: 2
displayed_sidebar: default
---

# FAQ: Cluster

Common cluster questions.

## Contents

- [How to scale a cluster?](#scale-cluster-custom)

## FAQs

### How to scale a cluster?\\{#scale-cluster-custom}

Scale from the console.
`,
  )

  return devDir
}

describe('import-feishu and verify-migration', () => {
  it('strips shell, site suffixes (| Cloud / | BYOC / | PRIVATE), mid-body DocCardList import, and emits valid page.yaml', () => {
    const rawCloud = `---
title: "Private Feature Guide | PRIVATE"
slug: /private-feature-guide
sidebar_label: "Private Feature"
sidebar_position: 2
token: doxcnPrivToken123
custom_edit_url: "https://feishu.cn/..."
type: origin
displayed_sidebar: default
beta: PRIVATE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Feature summary. | PRIVATE"
keywords:
  - private preview
---

import Admonition from '@theme/Admonition';

# Private Feature Guide

Feature summary.

<NextChannel action="include">
Preview note.
</NextChannel>

import DocCardList from '@theme/DocCardList';

<DocCardList />
`

    const imported = importSingleFeishuPage({
      pageId: 'private-feature-guide',
      docToken: 'doxcnPrivToken123',
      migratedFromDevSha: 'c'.repeat(40),
      manuals: [
        {
          manual: 'guides',
          path: 'tutorials/management/private-feature-guide',
          rawMdx: rawCloud,
        },
      ],
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
    })

    expect('errors' in imported).toBe(false)
    if ('errors' in imported) return

    expect(imported.sourceMdText).toContain('title: "Private Feature Guide"')
    expect(imported.sourceMdText).toContain('description: "Feature summary."')
    expect(imported.sourceMdText).not.toContain('| PRIVATE')
    expect(imported.sourceMdText).not.toContain('import Admonition')
    expect(imported.sourceMdText).not.toContain('import DocCardList')
    expect(imported.sourceMdText).toContain('<NextChannel action="include">')
    expect(imported.sourceMdText).toContain('<DocCardList />')

    const parsedConfig = parseCloudPageConfig('private-feature-guide', imported.pageYamlText, {
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
    })
    expect('errors' in parsedConfig).toBe(false)
    if ('errors' in parsedConfig) return
    expect(parsedConfig.config.metadata?.beta).toBe('PRIVATE')
    expect(parsedConfig.config.legacy_feishu).toEqual({
      doc_token: 'doxcnPrivToken123',
      migrated_from_dev_sha: 'c'.repeat(40),
    })
  })

  it('runs cloud-docs import-feishu and verify-migration end-to-end on dual-manual, substantive diff, and faqs pages against a local dir and a git ref', () => {
    const workspace = realpathSync(mkdtempSync(join(tmpdir(), 'cloud-import-e2e-')))
    try {
      const devDir = buildSyntheticDevTree(workspace)
      const targetRepo = join(workspace, 'target-repo')
      const outRoot = join(targetRepo, 'cloud-docs/guides')
      const configDir = join(targetRepo, 'config/guides/en')
      const sharedPageDir = join(targetRepo, 'shared-docs/guides/pages/snapshots')
      mkdirSync(configDir, { recursive: true })
      mkdirSync(sharedPageDir, { recursive: true })
      writeFileSync(join(configDir, 'Variables.json'), JSON.stringify({ product_name: 'Zilliz Cloud' }))
      writeFileSync(join(sharedPageDir, 'page.yaml'), 'schema_version: 1\n')

      // Commit devDir to a temporary git repository so we test git show <ref>:<path> too!
      const gitEnv = {
        ...process.env,
        GIT_AUTHOR_NAME: 'Test',
        GIT_AUTHOR_EMAIL: 'test@example.com',
        GIT_COMMITTER_NAME: 'Test',
        GIT_COMMITTER_EMAIL: 'test@example.com',
      }
      spawnSync('git', ['init'], { cwd: devDir, env: gitEnv, encoding: 'utf8' })
      spawnSync('git', ['add', '.'], { cwd: devDir, env: gitEnv, encoding: 'utf8' })
      const commitRes = spawnSync('git', ['commit', '-m', 'seed dev snapshot'], {
        cwd: devDir,
        env: gitEnv,
        encoding: 'utf8',
      })
      expect(commitRes.status, commitRes.stderr).toBe(0)
      const devSha = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: devDir, encoding: 'utf8' }).stdout.trim()

      // 1. Refuse explicit import of a shared-docs page
      const sharedRefuse = runCli([
        'cloud-docs',
        'import-feishu',
        '--dev-ref',
        devDir,
        '--pages',
        'snapshots',
        '--out-root',
        outRoot,
        '--repository-root',
        targetRepo,
        '--json',
      ])
      expect(sharedRefuse.status).toBe(1)
      expect(JSON.parse(sharedRefuse.stdout).errors[0].code).toBe('IMPORT_SHARED_PAGE_FORBIDDEN')

      // 2. Refuse partial FAQ subpage cutover
      const partialFaqRefuse = runCli([
        'cloud-docs',
        'import-feishu',
        '--dev-ref',
        devDir,
        '--pages',
        'faq-account',
        '--out-root',
        outRoot,
        '--repository-root',
        targetRepo,
        '--json',
      ])
      expect(partialFaqRefuse.status).toBe(1)
      expect(JSON.parse(partialFaqRefuse.stdout).errors[0].code).toBe('IMPORT_FAQ_PARTIAL_UNSUPPORTED')

      // 3. Batch import all (auto-excludes shared-docs/guides/pages/snapshots, imports platform-privileges, email-accounts, network-access, and splits faqs)
      const reportFile = join(workspace, 'import-report.json')
      const importAllRes = runCli([
        'cloud-docs',
        'import-feishu',
        '--dev-ref',
        devDir,
        '--pages',
        'all',
        '--out-root',
        outRoot,
        '--repository-root',
        targetRepo,
        '--report-out',
        reportFile,
        '--json',
      ])
      expect(importAllRes.status, `${importAllRes.stdout}\n${importAllRes.stderr}`).toBe(0)
      const report = JSON.parse(readFileSync(reportFile, 'utf8'))
      expect(report.ok).toBe(true)
      expect(report.migratedFromDevSha).toBe(devSha)
      expect(report.excludedSharedPages).toEqual(['snapshots'])
      expect(report.needsManualReviewPages).toEqual(['network-access'])
      expect(report.faqsCutover).toMatchObject({
        containerRecordId: 'recFaqs',
        targetPlacementType: 'section',
        childCount: 2,
      })
      expect(existsSync(join(outRoot, 'pages/faqs'))).toBe(false)
      expect(existsSync(join(outRoot, 'pages/faq-account/source.md'))).toBe(true)
      expect(existsSync(join(outRoot, 'pages/faq-cluster/source.md'))).toBe(true)
      expect(existsSync(join(outRoot, 'pages/snapshots'))).toBe(false)

      // Check rewritten Feishu link & legacy image inventory
      const privSource = readFileSync(join(outRoot, 'pages/platform-privileges/source.md'), 'utf8')
      expect(privSource).toContain('./email-accounts#update-account-email-address')
      expect(privSource).not.toContain('feishu.cn')
      expect(report.imageInventory['platform-privileges']).toEqual([
        'https://zdoc-images.s3.us-west-2.amazonaws.com/shared/0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef.png',
      ])

      // Check substantive diff kept both SaaS and BYOC without overwriting BYOC
      const netSource = readFileSync(join(outRoot, 'pages/network-access/source.md'), 'utf8')
      expect(netSource).toContain('<include target="saas">')
      expect(netSource).toContain('<include target="paas">')
      expect(netSource).toContain('BYOC deployments run inside your own cloud VPC.')

      // 4. Test verify-migration directly via CLI against git ref inside devDir
      const verifyOk = runCli([
        'cloud-docs',
        'verify-migration',
        '--dev-ref',
        devDir,
        '--root',
        outRoot,
        '--repository-root',
        targetRepo,
        '--json',
      ])
      expect(verifyOk.status, verifyOk.stdout).toBe(0)
      expect(JSON.parse(verifyOk.stdout).ok).toBe(true)

      // 5. Tamper a body prose line in exported source.md and verify verify-migration catches and fails with unified diff
      writeFileSync(
        join(outRoot, 'pages/platform-privileges/source.md'),
        privSource.replace('\nLists platform privileges for Zilliz Cloud.', '\nTampered line!'),
      )
      const verifyTampered = runCli([
        'cloud-docs',
        'verify-migration',
        '--dev-ref',
        devDir,
        '--root',
        outRoot,
        '--pages',
        'platform-privileges',
        '--repository-root',
        targetRepo,
        '--json',
      ])
      expect(verifyTampered.status).toBe(1)
      const tamperedJson = JSON.parse(verifyTampered.stdout)
      expect(tamperedJson.ok).toBe(false)
      expect(tamperedJson.pages[0].failures.some((f: { axis: string }) => f.axis === 'body-prose')).toBe(true)

      // 6. Test unresolved Feishu link failure via CLI
      const brokenDev = buildSyntheticDevTree(join(workspace, 'broken'), { includeUnresolvedLink: true })
      const brokenOut = join(workspace, 'broken-out/cloud-docs/guides')
      const unresolvedRes = runCli([
        'cloud-docs',
        'import-feishu',
        '--dev-ref',
        brokenDev,
        '--pages',
        'platform-privileges',
        '--out-root',
        brokenOut,
        '--shared-config',
        configDir,
        '--json',
      ])
      expect(unresolvedRes.status).toBe(1)
      expect(JSON.parse(unresolvedRes.stdout).errors[0].code).toBe('IMPORT_UNRESOLVED_FEISHU_LINK')
    } finally {
      rmSync(workspace, { recursive: true, force: true })
    }
  })

  it('reads origin/dev snapshot and MDX directly via git show <git-ref>:<exact-path> without scanning full git history', () => {
    const workspace = realpathSync(mkdtempSync(join(tmpdir(), 'cloud-import-gitref-')))
    try {
      const devDir = buildSyntheticDevTree(workspace)
      const gitEnv = {
        ...process.env,
        GIT_AUTHOR_NAME: 'Test',
        GIT_AUTHOR_EMAIL: 'test@example.com',
        GIT_COMMITTER_NAME: 'Test',
        GIT_COMMITTER_EMAIL: 'test@example.com',
      }
      spawnSync('git', ['init'], { cwd: devDir, env: gitEnv })
      spawnSync('git', ['add', '.'], { cwd: devDir, env: gitEnv })
      spawnSync('git', ['commit', '-m', 'dev snapshot'], { cwd: devDir, env: gitEnv })
      const devSha = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: devDir, encoding: 'utf8' }).stdout.trim()

      // Use devDir as --repository-root and a branch ref ("HEAD") as --dev-ref (not a directory path!)
      const outRoot = join(workspace, 'out/cloud-docs/guides')
      const configDir = join(workspace, 'cfg')
      mkdirSync(configDir, { recursive: true })
      writeFileSync(join(configDir, 'Variables.json'), '{}')

      const res = runCli([
        'cloud-docs',
        'import-feishu',
        '--dev-ref',
        'HEAD',
        '--pages',
        'platform-privileges',
        '--out-root',
        outRoot,
        '--repository-root',
        devDir,
        '--shared-config',
        configDir,
        '--json',
      ])
      expect(res.status, `${res.stdout}\n${res.stderr}`).toBe(0)
      const parsed = JSON.parse(res.stdout)
      expect(parsed.ok).toBe(true)
      expect(parsed.migratedFromDevSha).toBe(devSha)

      const yamlText = readFileSync(join(outRoot, 'pages/platform-privileges/page.yaml'), 'utf8')
      expect(yamlText).toContain(`migrated_from_dev_sha: "${devSha}"`)
    } finally {
      rmSync(workspace, { recursive: true, force: true })
    }
  })

  it('quotes numeric lifecycle metadata strings and coerces unquoted dev numbers so parseCloudPageConfig succeeds', () => {
    const res = importSingleFeishuPage({
      pageId: 'lifecycle-numeric-page',
      docToken: 'LifeDocToken1234567890',
      migratedFromDevSha: 'deadbeef01',
      manuals: [
        {
          manual: 'guides',
          path: 'tutorials/lifecycle-numeric-page',
          rawMdx: `---
title: "Lifecycle Numeric Page | Cloud"
slug: /lifecycle-numeric-page
beta: FALSE
added_since: 2.5
last_modified: "20260101"
deprecate_since: "2.6"
description: "Lifecycle numeric metadata test. | Cloud"
type: origin
token: LifeDocToken1234567890
---

# Lifecycle Numeric Page

Lifecycle numeric metadata test.
`,
        },
      ],
      variables: {},
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
    })

    expect('errors' in res).toBe(false)
    if ('errors' in res) return
    expect(res.pageYamlText).toContain('added_since: "2.5"')
    expect(res.pageYamlText).toContain('last_modified: "20260101"')
    expect(res.pageYamlText).toContain('deprecate_since: "2.6"')

    const parsed = parseCloudPageConfig('lifecycle-numeric-page', res.pageYamlText, {
      file: 'cloud-docs/guides/pages/lifecycle-numeric-page/page.yaml',
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
    })
    expect('errors' in parsed, 'errors' in parsed ? JSON.stringify(parsed.errors) : '').toBe(false)
    if ('errors' in parsed) return
    expect(parsed.config.metadata).toMatchObject({
      added_since: '2.5',
      last_modified: '20260101',
      deprecate_since: '2.6',
    })
  })

  it('routes faqs container record_id or doc_token passed via --pages to splitFaqSubpages', () => {
    const workspace = realpathSync(mkdtempSync(join(tmpdir(), 'cloud-import-faqs-id-')))
    try {
      const devDir = buildSyntheticDevTree(workspace)
      const configDir = join(workspace, 'config/guides/en')
      mkdirSync(configDir, { recursive: true })
      writeFileSync(join(configDir, 'Variables.json'), '{}')
      const outRoot = join(workspace, 'out/cloud-docs/guides')

      const res = runCli([
        'cloud-docs',
        'import-feishu',
        '--dev-ref',
        devDir,
        '--pages',
        'EV41wG08BiOWW8kbo9xcTGoPnKd',
        '--out-root',
        outRoot,
        '--shared-config',
        configDir,
        '--json',
      ])
      expect(res.status, `${res.stdout}\n${res.stderr}`).toBe(0)
      const parsed = JSON.parse(res.stdout)
      expect(parsed.ok).toBe(true)
      expect(existsSync(join(outRoot, 'pages/faq-account/page.yaml'))).toBe(true)
      expect(existsSync(join(outRoot, 'pages/faq-cluster/page.yaml'))).toBe(true)
      expect(existsSync(join(outRoot, 'pages/faqs/page.yaml'))).toBe(false)
    } finally {
      rmSync(workspace, { recursive: true, force: true })
    }
  })

  it('preserves non-default displayed_sidebar (releasesSidebar), omits default, and normalizes indented headings while ignoring indented fenced code blocks', () => {
    const releaseNoteDevMdx = `---
title: "December 2026 Release Notes | Cloud"
slug: /release-notes-2612
sidebar_label: "Dec, 2026"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "(placeholder) | Cloud"
type: origin
token: Z4Oqw0A5sixJf9k8T0zc4B8vnfc
sidebar_position: 2
displayed_sidebar: releasesSidebar

---

import Grid from '@site/src/components/Grid';

# December 2026 Release Notes

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026-12-07**

    </div>

    <div>

        ## Manage Service Accounts\\{#manage-service-accounts}

        Overview paragraph.

        ## Custom Entry Title\\{#custom-entry-anchor}

        Custom anchor paragraph.

        \`\`\`markdown
        ## Fenced Backtick Heading\\{#keep-verbatim-backtick}
        \`\`\`

        ~~~markdown
        ## Fenced Tilde Heading\\{#keep-verbatim-tilde}
        ~~~

    </div>

</Grid>
`

    const imported = importSingleFeishuPage({
      pageId: 'release-notes-2612',
      docToken: 'Z4Oqw0A5sixJf9k8T0zc4B8vnfc',
      migratedFromDevSha: 'd'.repeat(40),
      manuals: [
        {
          manual: 'guides',
          path: 'tutorials/get-started/release-notes/release-notes-2612',
          rawMdx: releaseNoteDevMdx,
        },
      ],
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
    })

    expect('errors' in imported).toBe(false)
    if ('errors' in imported) return

    expect(imported.pageYamlText).toContain('  displayed_sidebar: releasesSidebar\n')
    expect(imported.config.metadata?.displayed_sidebar).toBe('releasesSidebar')
    expect(imported.sourceMdText).not.toContain('displayed_sidebar:')
    // Default indented anchor stripped; custom indented anchor preserved unescaped
    expect(imported.sourceMdText).toContain('        ## Manage Service Accounts\n')
    expect(imported.sourceMdText).toContain('        ## Custom Entry Title{#custom-entry-anchor}\n')
    // Headings inside indented fenced code blocks remain untouched
    expect(imported.sourceMdText).toContain('        ## Fenced Backtick Heading\\{#keep-verbatim-backtick}\n')
    expect(imported.sourceMdText).toContain('        ## Fenced Tilde Heading\\{#keep-verbatim-tilde}\n')

    // Default displayed_sidebar is omitted from page.yaml so existing Wave 0-3 pages remain unchanged
    const defaultSidebarImport = importSingleFeishuPage({
      pageId: 'regular-guide',
      docToken: 'RegularToken123',
      manuals: [
        {
          manual: 'guides',
          path: 'tutorials/get-started/regular-guide',
          rawMdx: `---
title: "Regular Guide | Cloud"
slug: /regular-guide
beta: FALSE
description: "Regular guide. | Cloud"
displayed_sidebar: default
---

# Regular Guide

Regular guide.
`,
        },
      ],
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
    })
    expect('errors' in defaultSidebarImport).toBe(false)
    if ('errors' in defaultSidebarImport) return
    expect(defaultSidebarImport.pageYamlText).not.toContain('displayed_sidebar')
    expect(defaultSidebarImport.pageYamlText).not.toContain('metadata:')
    expect(defaultSidebarImport.config.metadata).toBeUndefined()
  })

  it('skips HTML/MDX comments when normalizing heading anchors and gives SaaS consistent displayed_sidebar precedence over BYOC', () => {
    const saasWithoutSidebar = `---
title: "Dual Manual Guide | Cloud"
slug: /dual-manual-guide
description: "Dual manual guide. | Cloud"
---

# Dual Manual Guide

<!--
## Commented HTML Heading\\{#commented-html-heading}
-->

{/*
## Commented MDX Heading\\{#commented-mdx-heading}
*/}

## Live Heading\\{#live-heading}

Body text.
`
    const byocWithReleasesSidebar = `---
title: "Dual Manual Guide | BYOC"
slug: /dual-manual-guide
description: "Dual manual guide. | BYOC"
displayed_sidebar: releasesSidebar
---

# Dual Manual Guide

<!--
## Commented HTML Heading\\{#commented-html-heading}
-->

{/*
## Commented MDX Heading\\{#commented-mdx-heading}
*/}

## Live Heading\\{#live-heading}

Body text.
`

    const imported = importSingleFeishuPage({
      pageId: 'dual-manual-guide',
      docToken: 'DualToken123',
      manuals: [
        {
          manual: 'guides',
          path: 'tutorials/get-started/dual-manual-guide',
          rawMdx: saasWithoutSidebar,
        },
        {
          manual: 'guides-byoc',
          path: 'tutorials/get-started/dual-manual-guide',
          rawMdx: byocWithReleasesSidebar,
        },
      ],
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
    })

    expect('errors' in imported).toBe(false)
    if ('errors' in imported) return

    // P2-1: Commented-out headings must remain verbatim (not stripped/rewritten)
    expect(imported.sourceMdText).toContain('## Commented HTML Heading\\{#commented-html-heading}\n')
    expect(imported.sourceMdText).toContain('## Commented MDX Heading\\{#commented-mdx-heading}\n')
    expect(imported.sourceMdText).toContain('## Live Heading\n')

    // P2-2: Omitted SaaS displayed_sidebar resolves to 'default' (consistent SaaS precedence)
    // while flagging a manual-review substantive-diff against BYOC's releasesSidebar
    expect(imported.config.metadata?.displayed_sidebar).toBeUndefined()
    expect(imported.pageYamlText).not.toContain('displayed_sidebar')
    expect(imported.needsManualReview).toBe(true)
    expect(imported.diffFindings.some(f => f.summary.includes('displayed_sidebar differs'))).toBe(true)
  })
})

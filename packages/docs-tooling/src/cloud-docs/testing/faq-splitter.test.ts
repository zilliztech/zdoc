// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createCloudCompileAdapters } from '../adapters/code-variant-filter.ts'
import { DEFAULT_CLOUD_BETA_VALUES } from '../adapters/fs-reader.ts'
import { compileCloudPage } from '../core/compile.ts'
import { compareMigrationEquivalence } from '../core/equivalence-diff.ts'
import { splitFaqSubpages } from '../core/faq-splitter.ts'
import type { CloudPreprocessAdapter } from '../core/types.ts'

const passthroughPreprocess: CloudPreprocessAdapter = {
  preprocess: ({ content }) => ({
    ok: true,
    content,
    errors: [],
    dependencies: { fragments: [], variables: [] },
    engine: { name: 'test', version: '1.0.0' },
  }),
}

describe('faq-splitter', () => {
  const faqAccountGuidesMdx = `---
title: "FAQ: Account | CLOUD"
slug: /faq-account
sidebar_label: "FAQ: Account"
beta: FALSE
notebook: FALSE
description: "Answers common questions about account management. | CLOUD"
type: origin
token: EV41wG08BiOWW8kbo9xcTGoPnKd
sidebar_position: 10
displayed_sidebar: default

---

# FAQ: Account

Answers common questions about account management.

## Contents

- [How can I change my account email address?](#custom-change-email-anchor)
- [Why is my account locked?](#account-locked-faq)

## FAQs

### How can I change my account email address?\\{#custom-change-email-anchor}

Update your email in account settings.

### Why is my account locked?\\{#account-locked-faq}

Contact support to unlock your account.
`

  const faqAccountByocMdx = `---
title: "FAQ: Account | BYOC"
slug: /faq-account
sidebar_label: "FAQ: Account"
beta: FALSE
notebook: FALSE
description: "Answers common questions about account management. | BYOC"
type: origin
token: EV41wG08BiOWW8kbo9xcTGoPnKd
sidebar_position: 10
displayed_sidebar: default

---

# FAQ: Account

Answers common questions about account management.

## Contents

- [How can I change my account email address?](#custom-change-email-anchor)
- [Why is my account locked?](#account-locked-faq)

## FAQs

### How can I change my account email address?\\{#custom-change-email-anchor}

Update your email in account settings.

### Why is my account locked?\\{#account-locked-faq}

Contact support to unlock your account.
`

  const faqBillingSaasOnlyMdx = `---
title: "FAQ: Billing | CLOUD"
slug: /faq-billing
sidebar_label: "FAQ: Billing"
beta: FALSE
notebook: FALSE
description: "Answers common billing questions. | CLOUD"
type: origin
token: EV41wG08BiOWW8kbo9xcTGoPnKd
sidebar_position: 20
displayed_sidebar: default

---

# FAQ: Billing

Answers common billing questions.

## Contents

- [How do invoices work?](#invoice-cycle)

## FAQs

### How do invoices work?\\{#invoice-cycle}

Invoices are generated monthly.
`

  it('atomically splits all FAQ child pages, excludes faqs.md, preserves custom {#qslug} anchors and ## Contents, and compiles with zero drift', async () => {
    const splitRes = splitFaqSubpages({
      containerRecord: {
        record_id: 'recFaqsContainer',
        doc_token: 'EV41wG08BiOWW8kbo9xcTGoPnKd',
        title: 'FAQs',
        slug: 'faqs',
        publish_targets: ['Zilliz.SaaS', 'Zilliz.PaaS'],
      },
      subpageFiles: [
        {
          manual: 'guides',
          relativePath: 'tutorials/get-started/faqs/faqs.md',
          rawMdx: '# FAQs landing page should be excluded',
        },
        {
          manual: 'guides',
          relativePath: 'tutorials/get-started/faqs/faq-account.md',
          rawMdx: faqAccountGuidesMdx,
        },
        {
          manual: 'guides-byoc',
          relativePath: 'tutorials/get-started/faqs/faq-account.md',
          rawMdx: faqAccountByocMdx,
        },
        {
          manual: 'guides',
          relativePath: 'tutorials/get-started/faqs/faq-billing.md',
          rawMdx: faqBillingSaasOnlyMdx,
        },
      ],
      migratedFromDevSha: 'a'.repeat(40),
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
    })

    expect('errors' in splitRes).toBe(false)
    if ('errors' in splitRes) return

    expect(splitRes.excludedContainerFiles).toEqual(['tutorials/get-started/faqs/faqs.md'])
    expect(splitRes.pages.map(p => p.pageId)).toEqual(['faq-account', 'faq-billing'])

    const accountPage = splitRes.pages[0]
    expect(accountPage.sourceMdText).toContain('## Contents')
    expect(accountPage.sourceMdText).toContain('{#custom-change-email-anchor}')
    expect(accountPage.sourceMdText).toContain('{#account-locked-faq}')
    expect(accountPage.config.publish).toEqual([
      { manual: 'guides', path: 'tutorials/get-started/faqs/faq-account' },
      { manual: 'guides-byoc', path: 'tutorials/get-started/faqs/faq-account' },
    ])

    const billingPage = splitRes.pages[1]
    expect(billingPage.config.publish).toEqual([
      { manual: 'guides', path: 'tutorials/get-started/faqs/faq-billing' },
    ])

    // Cutover manifest
    expect(splitRes.cutoverManifest.targetPlacementType).toBe('section')
    expect(splitRes.cutoverManifest.docsLinkAction).toBe('clear')
    expect(splitRes.cutoverManifest.childCount).toBe(2)
    expect(splitRes.cutoverManifest.childRecords[0]).toMatchObject({
      order: 1,
      pageId: 'faq-account',
      placementType: 'canonical',
      parentRecordId: 'recFaqsContainer',
    })

    // Re-compile faq-account through CD-WP1 and verify 0 unexpected diff
    const adapters = createCloudCompileAdapters(passthroughPreprocess)
    const compiled = await compileCloudPage({
      pageId: accountPage.pageId,
      pageYamlText: accountPage.pageYamlText,
      sourceMdText: accountPage.sourceMdText,
      variablesJsonText: '{}',
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      adapters,
    })
    expect('errors' in compiled).toBe(false)
    if ('errors' in compiled) return

    const eq = compareMigrationEquivalence({
      pageId: 'faq-account',
      expectedManuals: ['guides', 'guides-byoc'],
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/get-started/faqs/faq-account',
          devMdx: faqAccountGuidesMdx,
          cloudMdx: compiled.outputs.find(o => o.manual === 'guides')!.mdx,
        },
        {
          manual: 'guides-byoc',
          publishPath: 'tutorials/get-started/faqs/faq-account',
          devMdx: faqAccountByocMdx,
          cloudMdx: compiled.outputs.find(o => o.manual === 'guides-byoc')!.mdx,
        },
      ],
    })
    expect(eq.ok, JSON.stringify(eq.failures, null, 2)).toBe(true)
  })

  it('rejects FAQ pages whose ## Contents anchor links do not match any ### Q{#qslug} heading', () => {
    const brokenFaq = faqBillingSaasOnlyMdx.replace('{#invoice-cycle}', '{#wrong-anchor}')
    const res = splitFaqSubpages({
      containerRecord: {
        record_id: 'recFaqsContainer',
        doc_token: 'EV41wG08BiOWW8kbo9xcTGoPnKd',
        title: 'FAQs',
        slug: 'faqs',
      },
      subpageFiles: [
        {
          manual: 'guides',
          relativePath: 'tutorials/get-started/faqs/faq-billing.md',
          rawMdx: brokenFaq,
        },
      ],
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
    })

    expect('errors' in res).toBe(true)
    if ('errors' in res) {
      expect(res.errors[0].code).toBe('IMPORT_FAQ_ANCHOR_MISMATCH')
    }
  })
})

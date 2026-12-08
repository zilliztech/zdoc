// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { diffSaasAndByocBodies } from '../core/saas-byoc-diff.ts'

describe('saas-byoc-diff', () => {
  const pairedVariables = {
    product_name: {
      saas: 'Zilliz Cloud',
      paas: 'Zilliz Cloud BYOC',
    },
    endpoint_label: {
      'zilliz.saas': 'Serverless endpoint',
      'zilliz.paas': 'BYOC VPC endpoint',
    },
  }

  it('normalizes variable-explained diffs safely into a single shared segment without touching code, URLs, or <UI> tags', () => {
    const saasBody = `# Connect

Connect to Zilliz Cloud using the Serverless endpoint.

Click <UI>Zilliz Cloud Console</UI> or inspect \`Zilliz Cloud\` at [Docs](https://docs.zilliz.com/Zilliz%20Cloud).

\`\`\`python
# Zilliz Cloud comment should remain literal
client = "Zilliz Cloud"
\`\`\`
`
    const byocBody = `# Connect

Connect to Zilliz Cloud BYOC using the BYOC VPC endpoint.

Click <UI>Zilliz Cloud Console</UI> or inspect \`Zilliz Cloud\` at [Docs](https://docs.zilliz.com/Zilliz%20Cloud).

\`\`\`python
# Zilliz Cloud comment should remain literal
client = "Zilliz Cloud"
\`\`\`
`

    const res = diffSaasAndByocBodies({
      saasBody,
      byocBody,
      variables: pairedVariables,
    })

    expect(res.needsManualReview).toBe(false)
    expect(res.substantiveDiffCount).toBe(0)
    expect(res.normalizedVariableCount).toBe(1)
    expect(res.mergedBody).not.toContain('<include')
    expect(res.mergedBody).toContain(
      'Connect to {{var.product_name}} using the {{var.endpoint_label}}.',
    )
    expect(res.mergedBody).toContain('<UI>Zilliz Cloud Console</UI>')
    expect(res.mergedBody).toContain('`Zilliz Cloud`')
    expect(res.mergedBody).toContain('https://docs.zilliz.com/Zilliz%20Cloud')
    expect(res.mergedBody).toContain('client = "Zilliz Cloud"')
  })

  it('never performs unsafe replacement inside <UI>, inline code, or URLs even when the surrounding text differs', () => {
    const saasBody = `# Settings

Open <UI>Zilliz Cloud</UI> and check \`Zilliz Cloud\` at [Link](https://example.com/Zilliz%20Cloud).
`
    const byocBody = `# Settings

Open <UI>Zilliz Cloud BYOC</UI> and check \`Zilliz Cloud BYOC\` at [Link](https://example.com/Zilliz%20Cloud%20BYOC).
`

    const res = diffSaasAndByocBodies({
      saasBody,
      byocBody,
      variables: pairedVariables,
    })

    expect(res.needsManualReview).toBe(true)
    expect(res.mergedBody).toContain('<include target="saas">')
    expect(res.mergedBody).toContain('<include target="paas">')
    expect(res.mergedBody).not.toContain('{{var.product_name}}')
  })

  it('wraps substantive paragraph, table, and code differences in <include target="saas|paas"> and never overwrites BYOC', () => {
    const saasBody = `# Access Control

Shared introduction paragraph.

Serverless plans support automatic role provisioning.

## Configuration

| Role | Serverless Scope |
| --- | --- |
| Org Owner | Full SaaS account |

\`\`\`bash
zilliz cluster create --saas
\`\`\`

## Summary
`
    const byocBody = `# Access Control

Shared introduction paragraph.

BYOC deployments integrate with your cloud provider IAM roles.

## Configuration

| Role | BYOC Scope |
| --- | --- |
| Org Owner | Dedicated VPC control plane |

\`\`\`bash
zilliz cluster create --byoc-vpc vpc-123
\`\`\`

## Summary

BYOC-only postscript note.
`

    const res = diffSaasAndByocBodies({
      saasBody,
      byocBody,
      variables: {},
    })

    expect(res.needsManualReview).toBe(true)
    expect(res.substantiveDiffCount).toBeGreaterThanOrEqual(2)
    expect(res.mergedBody).toContain('Shared introduction paragraph.')
    expect(res.mergedBody).toContain('<include target="saas">')
    expect(res.mergedBody).toContain('<include target="paas">')
    expect(res.mergedBody).toContain('Serverless plans support automatic role provisioning.')
    expect(res.mergedBody).toContain('BYOC deployments integrate with your cloud provider IAM roles.')
    expect(res.mergedBody).toContain('BYOC-only postscript note.')
    expect(res.findings.some(f => f.kind === 'substantive-diff' && f.saasLines && f.byocLines)).toBe(true)
    expect(res.findings.some(f => f.kind === 'byoc-only' && f.byocLines)).toBe(true)
  })

  it('does not scan inline backticks across tilde fenced code blocks containing unmatched backticks', () => {
    const saasBody = `# Example

~~~bash
echo "unmatched \` backtick inside fence for Zilliz Cloud"
~~~

Keep \`Zilliz Cloud\` literal in inline code, and normalize Zilliz Cloud in prose.
`
    const byocBody = `# Example

~~~bash
echo "unmatched \` backtick inside fence for Zilliz Cloud"
~~~

Keep \`Zilliz Cloud\` literal in inline code, and normalize Zilliz Cloud BYOC in prose.
`

    const res = diffSaasAndByocBodies({
      saasBody,
      byocBody,
      variables: pairedVariables,
    })

    expect(res.needsManualReview).toBe(false)
    expect(res.mergedBody).toContain('echo "unmatched ` backtick inside fence for Zilliz Cloud"')
    expect(res.mergedBody).toContain(
      'Keep `Zilliz Cloud` literal in inline code, and normalize {{var.product_name}} in prose.',
    )
  })
})

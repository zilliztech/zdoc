// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import ts from 'typescript'

const coreRoot = fileURLToPath(new URL('../core/', import.meta.url))

function findBoundaryViolations(source: string, filePath = join(coreRoot, 'types.ts')): string[] {
  const failures: string[] = []
  const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true)

  function visit(node: ts.Node) {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
      const specifier = (node.moduleSpecifier as ts.StringLiteral).text
      const target = specifier.startsWith('.') ? resolve(dirname(filePath), specifier) : specifier
      if (
        /^(?:node:)?(?:fs|child_process|http|https|http2|net|tls|dgram|dns|worker_threads|module|process|vm)(?:\/|$)/.test(
          target,
        ) ||
        /^(?:axios|node-fetch|undici|got|simple-git|isomorphic-git|ali-oss|@aws-sdk)(?:\/|$)/.test(target) ||
        /(?:^|\/)(?:lark|adapters|commands)(?:\/|$)/.test(target) ||
        /shared-docs\/core\/links\/map(?:\.ts)?$/.test(target)
      ) {
        failures.push(`Forbidden core import: ${specifier}`)
      }
    }

    if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
      const call = node.expression.getText(sourceFile)
      if (/(?:^|\.)(?:require|import|fetch|WebSocket|XMLHttpRequest|EventSource|sendBeacon)$/.test(call)) {
        failures.push(`Forbidden core call: ${call}`)
      }
    }

    if (
      ts.isIdentifier(node) &&
      ['fetch', 'WebSocket', 'XMLHttpRequest', 'EventSource', 'sendBeacon'].includes(node.text)
    ) {
      failures.push(`Forbidden network identifier: ${node.text}`)
    }

    ts.forEachChild(node, visit)
  }

  visit(sourceFile)
  return failures
}

describe('toc core purity boundary', () => {
  it('keeps every toc/core module free of I/O, network, lark, adapter, command, and links/map imports', () => {
    const scanned: string[] = []

    function walk(dir: string) {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const fullPath = join(dir, entry.name)
        if (entry.isDirectory()) {
          walk(fullPath)
        } else if (/\.tsx?$/.test(entry.name)) {
          scanned.push(fullPath.slice(coreRoot.length))
          expect(findBoundaryViolations(readFileSync(fullPath, 'utf8'), fullPath), fullPath).toEqual([])
        }
      }
    }

    walk(coreRoot)
    expect(scanned).toEqual(
      expect.arrayContaining([
        'channel-routes.ts',
        'compile.ts',
        'control-plane.ts',
        'export-feishu.ts',
        'incremental-plan.ts',
        'ja-labels.ts',
        'pr-diff.ts',
        'schema.ts',
        'shadow-compare.ts',
        'types.ts',
        'validate.ts',
      ]),
    )
  })

  it('rejects forbidden fs, child_process, network, lark, adapter, command, and links/map dependencies', () => {
    for (const source of [
      "import fs from 'node:fs'",
      "import cp from 'node:child_process'",
      "import vm from 'node:vm'",
      "import x from '../../lark/larkDocWriter.js'",
      "import x from '../adapters/fs-reader.ts'",
      "import x from '../commands/validate.ts'",
      "import x from '../../shared-docs/core/links/map.ts'",
      "fetch('https://example.com')",
      "require('node:fs')",
      "import('node:http')",
    ]) {
      expect(findBoundaryViolations(source), source).not.toEqual([])
    }
    expect(
      findBoundaryViolations(
        "import slugify from 'slugify'; import { parseYaml } from '../../shared-docs/core/yaml.ts';",
      ),
    ).toEqual([])
  })
})

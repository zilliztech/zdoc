import {mkdtempSync, mkdirSync, readFileSync, symlinkSync, unlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {describe, expect, it} from 'vitest';

import {validateReferenceNavigation} from './referenceNavigation';
import {manualLocalizedSites} from '../manuals/registry';

type Target = Readonly<{
  manual: string;
  sidebarKey: string;
  sidebar: string;
  documentIdPrefix: string;
  landingPage: string;
  minimumProseCharacters: number;
  minimumHeadingCount: number;
  requireSourceDifference: boolean;
}>;

// The validator's schema requires exactly the reference manuals registered in
// the manual registry. A hand-maintained copy of the target list silently rots
// whenever a manual is registered (cpp, then rust in #1515), so mirror the
// production navigation contract instead: the fixture then always carries the
// manuals, sidebars, and thresholds the schema requires.
const navigationConfigPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../config/reference-navigation.json',
);
const targets = (JSON.parse(readFileSync(navigationConfigPath, 'utf8')) as {targets: Target[]}).targets;

// The zh-CN validation site only covers manuals with a zh publication
// (`localizedSites`); an en-only manual's artifacts must not be failure-injected
// on the zh site because the validator tolerates their absence.
const localizedZhTargets = targets.filter((target) => manualLocalizedSites(target.manual).includes('zh-CN'));
// The shared fixture seeds every localized target; scenario assertions target a
// translated manual (spec-generated references carry requireSourceDifference: false).
const zhTargets = localizedZhTargets.filter((target) => target.requireSourceDifference);

function write(root: string, relativePath: string, contents: string): void {
  const absolutePath = path.join(root, relativePath);
  mkdirSync(path.dirname(absolutePath), {recursive: true});
  writeFileSync(absolutePath, contents);
}

function writeJson(root: string, relativePath: string, value: unknown): void {
  write(root, relativePath, `${JSON.stringify(value, null, 2)}\n`);
}

function documentId(relativePath: string): string {
  return relativePath.replace(/\.mdx?$/u, '');
}

function strongLanding(locale: 'en' | 'zh-CN', target: Target): string {
  const prose = locale === 'en'
    ? `The ${target.manual} reference explains supported operations, configuration choices, compatibility expectations, and practical workflows for production applications. `
    : `${target.manual} 参考文档详细说明受支持的操作、配置选择、兼容性要求和生产环境工作流程，帮助开发者安全地构建、验证并维护应用程序。`;
  return [
    '---',
    `displayed_sidebar: ${target.sidebarKey}`,
    '---',
    '',
    "import DocCardList from '@theme/DocCardList';",
    '',
    `# ${locale === 'en' ? 'Reference overview' : '参考概览'}`,
    '',
    prose.repeat(8),
    '',
    `## ${locale === 'en' ? 'Core workflows' : '核心工作流程'}`,
    '',
    prose.repeat(6),
    '',
    `### ${locale === 'en' ? 'Next steps' : '后续步骤'}`,
    '',
    '<DocCardList />',
    '',
    '```md',
    '# This fenced heading and prose must not count',
    'fenced content '.repeat(100),
    '```',
    '',
  ].join('\n');
}

function sidebarFor(target: Target, extraId = `${target.documentIdPrefix}/operation`): unknown[] {
  return [{
    type: 'category',
    label: 'English label',
    items: [
      {type: 'doc', id: documentId(target.landingPage), label: 'Landing'},
      {type: 'category', label: 'Operations', items: [{type: 'doc', id: extraId, label: 'Operation'}]},
    ],
  }];
}

function writeSidebar(root: string, site: 'en' | 'zh-CN', target: Target, sidebar: unknown[]): void {
  write(root, `generated/${site}/sidebars/${target.sidebar}.sidebar.js`, `module.exports = ${JSON.stringify(sidebar, null, 2)}\n`);
}

function fixture(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'reference-navigation-'));
  writeJson(root, 'config/reference-navigation.json', {schemaVersion: 1, targets});
  writeJson(root, 'config/reference-retirements.json', {schemaVersion: 2, retirements: []});
  for (const target of targets) {
    const extraId = `${target.documentIdPrefix}/operation`;
    writeSidebar(root, 'en', target, sidebarFor(target, extraId));
    write(root, `content/en/reference/${target.landingPage}`, strongLanding('en', target));
    write(root, `content/en/reference/${extraId}.md`, `# en operation\n\nUseful en operation details.\n`);
    if (!localizedZhTargets.includes(target)) continue;
    writeSidebar(root, 'zh-CN', target, sidebarFor(target, extraId));
    write(root, `content/zh-CN/reference/${target.landingPage}`, strongLanding('zh-CN', target));
    write(root, `content/zh-CN/reference/${extraId}.md`, `# zh-CN operation\n\nUseful zh-CN operation details.\n`);
  }
  return root;
}

function targetError(target: Target, invariant: RegExp, document = /documentId=/): RegExp {
  return new RegExp(
    `site=zh-CN.*manual=${target.manual}.*sidebar=generated/zh-CN/sidebars/${target.sidebar}\\.sidebar\\.js.*${document.source}.*invariant=${invariant.source}`,
    'is',
  );
}

describe('validateReferenceNavigation', () => {
  it('accepts every configured reference sidebar and translated landing page with meaningful prose and headings', () => {
    const root = fixture();
    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'})).not.toThrow();
  });

  it('strictly rejects unknown navigation config fields', () => {
    const root = fixture();
    const config = JSON.parse(readFileSync(path.join(root, 'config/reference-navigation.json'), 'utf8')) as {targets: Record<string, unknown>[]};
    config.targets[0].unexpected = true;
    writeJson(root, 'config/reference-navigation.json', config);
    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'}))
      .toThrow(/site=zh-CN.*manual=config.*sidebar=config\/reference-navigation\.json.*documentId=\(none\).*invariant=config-schema/is);
  });

  it('rejects a missing site-owned sidebar with complete error context', () => {
    const root = fixture();
    const target = zhTargets[0];
    unlinkSync(path.join(root, `generated/zh-CN/sidebars/${target.sidebar}.sidebar.js`));
    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'}))
      .toThrow(targetError(target, /sidebar-file/, /documentId=\(none\)/));
  });

  it('rejects a sidebar symlink instead of loading through it', () => {
    const root = fixture();
    const target = zhTargets[0];
    const sidebarPath = path.join(root, `generated/zh-CN/sidebars/${target.sidebar}.sidebar.js`);
    unlinkSync(sidebarPath);
    symlinkSync(path.join(root, `generated/en/sidebars/${target.sidebar}.sidebar.js`), sidebarPath);
    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'}))
      .toThrow(targetError(target, /sidebar-file/, /documentId=\(none\)/));
  });

  it('rejects an empty sidebar', () => {
    const root = fixture();
    const target = zhTargets[0];
    writeSidebar(root, 'zh-CN', target, []);
    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'}))
      .toThrow(targetError(target, /non-empty-sidebar/, /documentId=\(none\)/));
  });

  it('tolerates an empty zh-CN sidebar when every English document is unavailable', () => {
    const root = fixture();
    const target = targets.find(candidate => candidate.manual === 'rest')!;
    const unavailableIds = new Set([
      documentId(target.landingPage),
      `${target.documentIdPrefix}/operation`,
    ]);
    writeSidebar(root, 'zh-CN', target, []);
    expect(() => validateReferenceNavigation({
      repositoryRoot: root,
      site: 'zh-CN',
      excludedDocumentIds: unavailableIds,
    })).not.toThrow();
  });

  it('still rejects an empty zh-CN sidebar when some English documents await translation', () => {
    const root = fixture();
    const target = targets.find(candidate => candidate.manual === 'rest')!;
    // Only the landing page is marked unavailable; the operation doc is still
    // expected to be translated, so an empty sidebar is a real wipe.
    const unavailableIds = new Set([documentId(target.landingPage)]);
    writeSidebar(root, 'zh-CN', target, []);
    expect(() => validateReferenceNavigation({
      repositoryRoot: root,
      site: 'zh-CN',
      excludedDocumentIds: unavailableIds,
    }))
      .toThrow(targetError(target, /non-empty-sidebar/, /documentId=\(none\)/));
  });

  it('skips a manual whose canonical English sidebar has not been seeded', () => {
    const root = fixture();
    const target = targets.find(candidate => candidate.manual === 'cpp')!;
    unlinkSync(path.join(root, `generated/en/sidebars/${target.sidebar}.sidebar.js`));
    unlinkSync(path.join(root, `generated/zh-CN/sidebars/${target.sidebar}.sidebar.js`));
    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'})).not.toThrow();
  });

  it('skips an unseeded manual during English validation', () => {
    const root = fixture();
    const target = targets.find(candidate => candidate.manual === 'cpp')!;
    unlinkSync(path.join(root, `generated/en/sidebars/${target.sidebar}.sidebar.js`));
    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'en'})).not.toThrow();
  });

  it('rejects a Python sidebar containing a Java document ID', () => {
    const root = fixture();
    const target = zhTargets[0];
    const foreignId = 'api/java/java/foreign';
    writeSidebar(root, 'zh-CN', target, [documentId(target.landingPage), foreignId]);
    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'}))
      .toThrow(targetError(target, /document-ownership/, new RegExp(`documentId=${foreignId}`)));
  });

  it('rejects a document ID that does not resolve to exactly one Markdown file', () => {
    const root = fixture();
    const target = zhTargets[0];
    const missingId = `${target.documentIdPrefix}/missing`;
    writeSidebar(root, 'zh-CN', target, [documentId(target.landingPage), missingId]);
    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'}))
      .toThrow(targetError(target, /document-resolution/, new RegExp(`documentId=${missingId}`)));
  });

  it('requires each configured landing document ID to appear in its sidebar', () => {
    const root = fixture();
    const target = zhTargets[0];
    const extraId = `${target.documentIdPrefix}/operation`;
    writeSidebar(root, 'zh-CN', target, [extraId]);
    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'}))
      .toThrow(targetError(target, /landing-in-sidebar/, new RegExp(`documentId=${documentId(target.landingPage)}`)));
  });

  it('rejects a placeholder landing made only of metadata, imports, JSX, and one sentence', () => {
    const root = fixture();
    const target = zhTargets[0];
    write(root, `content/zh-CN/reference/${target.landingPage}`, [
      '---',
      `displayed_sidebar: ${target.sidebarKey}`,
      '---',
      "import DocCardList from '@theme/DocCardList';",
      '# Python SDK 参考',
      '只有一句简短说明。',
      '<DocCardList />',
      '```md',
      '## Fenced heading',
      'This code-like content must not satisfy prose thresholds. '.repeat(100),
      '```',
    ].join('\n'));
    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'}))
      .toThrow(targetError(target, /meaningful-prose|heading-count/, new RegExp(`documentId=${documentId(target.landingPage)}`)));
  });

  it('counts Han characters as two and a half meaningful prose units for Chinese landing pages', () => {
    const root = fixture();
    const target = targets.find(candidate => candidate.manual === 'rest')!;
    write(root, `content/zh-CN/reference/${target.landingPage}`, [
      '---',
      `displayed_sidebar: ${target.sidebarKey}`,
      '---',
      '# RESTful API 概览',
      '中'.repeat(75),
      '## 控制平面 API',
      '文'.repeat(60),
      '## 数据平面 API',
      '档'.repeat(55),
    ].join('\n'));

    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'})).not.toThrow();
  });

  it('rejects a Chinese landing page byte-identical to its English source', () => {
    const root = fixture();
    const target = zhTargets[0];
    const english = readFileSync(path.join(root, `content/en/reference/${target.landingPage}`));
    writeFileSync(path.join(root, `content/zh-CN/reference/${target.landingPage}`), english);
    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'}))
      .toThrow(targetError(target, /source-difference/, new RegExp(`documentId=${documentId(target.landingPage)}`)));
  });

  it('rejects structural drift that is not explicitly retired', () => {
    const root = fixture();
    const target = zhTargets[0];
    writeSidebar(root, 'zh-CN', target, [{
      type: 'category',
      label: '已翻译标签',
      items: [{type: 'doc', id: documentId(target.landingPage), label: '首页'}],
    }]);
    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'}))
      .toThrow(targetError(target, /locale-structure/, /documentId=\(structure\)/));
  });

  it('allows independent generated CLI navigation to differ between locales', () => {
    const root = fixture();
    const target = targets.find(candidate => candidate.manual === 'cli')!;
    writeSidebar(root, 'zh-CN', target, [{
      type: 'category',
      label: '已翻译标签',
      items: [{type: 'doc', id: documentId(target.landingPage), label: '首页'}],
    }]);

    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'})).not.toThrow();
  });

  it('allows independent generated REST navigation to differ between locales', () => {
    const root = fixture();
    const target = targets.find(candidate => candidate.manual === 'rest')!;
    writeSidebar(root, 'zh-CN', target, [{
      type: 'category',
      label: '已翻译标签',
      items: [{type: 'doc', id: documentId(target.landingPage), label: '首页'}],
    }]);

    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'})).not.toThrow();
  });

  it('allows an English-only document declared by the language-excluded manifest state', () => {
    const root = fixture();
    const target = targets.find(candidate => candidate.manual === 'rest')!;
    const excludedId = `${target.documentIdPrefix}/operation`;
    writeSidebar(root, 'zh-CN', target, [{
      type: 'category',
      label: '已翻译标签',
      items: [{type: 'doc', id: documentId(target.landingPage), label: '首页'}],
    }]);
    unlinkSync(path.join(root, `content/zh-CN/reference/${excludedId}.md`));

    expect(() => validateReferenceNavigation({
      repositoryRoot: root,
      site: 'zh-CN',
      excludedDocumentIds: new Set([excludedId]),
    })).not.toThrow();
  });

  it('allows structural differences only for explicit retirement paths', () => {
    const root = fixture();
    const target = zhTargets[0];
    const retiredId = `${target.documentIdPrefix}/operation`;
    writeSidebar(root, 'zh-CN', target, [{
      type: 'category',
      label: '已翻译标签',
      items: [{type: 'doc', id: documentId(target.landingPage), label: '首页'}],
    }]);
    writeJson(root, 'config/reference-retirements.json', {
      schemaVersion: 2,
      retirements: [{
        manual: target.manual,
        sourcePath: `content/en/reference/${retiredId}.md`,
        targetPath: `content/zh-CN/reference/${retiredId}.md`,
        changeKind: null,
        rationale: 'Deliberate fixture retirement',
      }],
    });
    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'})).not.toThrow();
  });

  it('still resolves a retired document ID when it remains in the selected sidebar', () => {
    const root = fixture();
    const target = zhTargets[0];
    const retiredId = `${target.documentIdPrefix}/operation`;
    writeJson(root, 'config/reference-retirements.json', {
      schemaVersion: 2,
      retirements: [{
        manual: target.manual,
        sourcePath: `content/en/reference/${retiredId}.md`,
        targetPath: `content/zh-CN/reference/${retiredId}.md`,
        changeKind: null,
        rationale: 'Deliberate fixture retirement',
      }],
    });
    unlinkSync(path.join(root, `content/zh-CN/reference/${retiredId}.md`));

    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'}))
      .toThrow(targetError(target, /document-resolution/, new RegExp(`documentId=${retiredId}`)));
  });

  it('resolves retired document IDs that remain only in the English comparison sidebar', () => {
    const root = fixture();
    const target = zhTargets[0];
    const retiredId = `${target.documentIdPrefix}/operation`;
    writeSidebar(root, 'zh-CN', target, [{
      type: 'category',
      label: '已翻译标签',
      items: [{type: 'doc', id: documentId(target.landingPage), label: '首页'}],
    }]);
    writeJson(root, 'config/reference-retirements.json', {
      schemaVersion: 2,
      retirements: [{
        manual: target.manual,
        sourcePath: `content/en/reference/${retiredId}.md`,
        targetPath: `content/zh-CN/reference/${retiredId}.md`,
        changeKind: null,
        rationale: 'Deliberate fixture retirement',
      }],
    });
    unlinkSync(path.join(root, `content/en/reference/${retiredId}.md`));

    expect(() => validateReferenceNavigation({repositoryRoot: root, site: 'zh-CN'})).toThrow(
      new RegExp(
        `site=en.*manual=${target.manual}.*sidebar=generated/en/sidebars/${target.sidebar}\\.sidebar\\.js.*documentId=${retiredId}.*invariant=document-resolution`,
        'is',
      ),
    );
  });
});

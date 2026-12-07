const assert = require('node:assert/strict');
const {
    applyMdxPatches,
    validateMdxStructure,
    validateFrontmatter,
    normalizeNestedPlaintextFences,
    normalizeCodeTagContent,
    convertHtmlCommentsToMdx,
    findMalformedProceduresBlocks,
    escapeCppNamespaceTypes,
    escapePlainTextBraces,
    findUnmatchedOpeningBraces,
} = require('./validate.cjs');
const LarkDocWriter = require('../lark/larkDocWriter');

const failingCodeSpan = '<p><code><i>http</i>s://{cluster-id}.serverless.{region}.vectordb.zillizcloud.com</code></p>';
const normalizedCodeSpan = '<p><code>https://\\{cluster-id\\}.serverless.\\{region\\}.vectordb.zillizcloud.com</code></p>';
const backslashedJavaTypes = '- **getResults** (*List\\<QueryResp.QueryResult\\>*)\n\n- **fields** (*Map\\<String,Object\\>*)';
const typescriptGenerics = [
    '- **file_resource_ids** (*Array<number | string>*) -',
    '',
    '**RETURNS** *Promise<SearchResults<T>>*',
].join('\n');
const faqHeading = '### Can I leave my organization?{#can-i-leave-my-organization}';
const lessThanHeading = '### 示例 4：使用小于（`<`）操作符过滤{#example-4-filtering-with-less-than}';
const lessThanOrEqualHeading = '### 示例 6：使用小于或等于（`<=`）操作符过滤{#example-6-filtering-with-less-than-or-equal-to}';
const sdkMetadataComment = '<!-- category: Authentication; action: CREATE; addedSince: v3.0.x -->';
const featureNote = [
    '<FeatureNote variant="plan" titleHref="/docs/pricing">',
    '',
    'Available on paid plans.',
    '',
    '</FeatureNote>',
].join('\n');
const featureCardGrid = [
    '<FeatureCardGrid columns={2}>',
    '<FeatureCard icon="AlertTriangle" title="Problem">',
    '',
    '- Each row may contain many vectors.',
    '',
    '</FeatureCard>',
    '</FeatureCardGrid>',
].join('\n');
const htmlTableWithUppercaseTextAndNestedTags = [
    '<table>',
    '   <tr>',
    '     <th><p>Field</p></th>',
    '     <th><p>Type</p></th>',
    '     <th><p>Description</p></th>',
    '   </tr>',
    '   <tr>',
    '     <td><p><code>status</code></p></td>',
    '     <td><p>String</p></td>',
    '     <td><p>The status (e.g., <code>Receive</code>, <code>Success</code>, <code>Failed</code>).</p></td>',
    '   </tr>',
    '</table>',
].join('\n');
const markdownTableWithHtmlBreakAfterUppercaseText = [
    '| Plan | Limit |',
    '| --- | --- |',
    '| On-demand cluster | Every 8 CU enables searches.<br/>Up to 256 MB/s at most. |',
].join('\n');
const restSpecsExportWithHtmlAndTemplateBraces = [
    'import RestSpecs from \'@site/src/components/RestSpecs\';',
    'export const specs = {"example":"Bearer {{TOKEN}}","prompt":"<p><code>https://{cluster-id}.serverless.{region}.vectordb.zillizcloud.com</code></p>"}',
    'export const endpoint = "/v2/example"',
].join('\n');
const invalidMdxEsmExport = 'export const specs = {"schema":\\{"type":"string"}}';
const translatedImportProse = 'import jobs の一覧とページネーション情報を含む HTTP レスポンス。';
const indentedFencedJavaCode = [
    '<TabItem value="java">',
    '',
    '    ```java',
    '    Map<String, Object> analyzerParams = new HashMap<>();',
    '    ```',
    '',
    '</TabItem>',
].join('\n');
const consecutivePlaintextSdkBlocks = [
    '```plaintext',
    'from pymilvus import MilvusClient',
    '```',
    '',
    '```plaintext',
    'import io.milvus.v2.client.MilvusClientV2;',
    '```',
    '',
    '```plaintext',
    'collections = client.list_collections()',
    'print(collections)',
    '```',
].join('\n');
const gaussianDecayFormula = String.raw`$$
S(doc) = \exp\left( -\frac{\left( \max\left(0, \left|fieldvalue_{doc} - origin\right| - offset \right) \right)^2}{2\sigma^2} \right)
$$`;

async function compileToString(content) {
    const { compile } = await import('@mdx-js/mdx');
    return String(await compile(content, { development: false }));
}

// Regression: the ja translation of v2-FileResources-NewRoaringBitmapBlob escaped
// the YAML-escaped backslash once more (`\\\{`), which js-yaml rejects as an
// unknown escape sequence while the MDX body compiles cleanly. This mirror of the
// incident kept sailing through validate-mdx and only died at the site build.
const newRoaringBitmapBlobBrokenFrontmatter = [
    '---',
    'title: "NewRoaringBitmapBlob | Go | v2"',
    'slug: /go/go/v2-FileResources-NewRoaringBitmapBlob',
    'sidebar_label: "NewRoaringBitmapBlob"',
    'beta: false',
    'added_since: v3.0.x',
    'last_modified: false',
    'deprecate_since: false',
    'notebook: false',
    'description: "この操作は、メンバーシップセットからシリアル化された roaring bitmap blob を構築します。この blob は、membershipmatch(field, \\\\\\{blob\\\\}, type=roaring) フィルター式に渡されます。 | Go | v2"',
    'type: docx',
    'token: O8dIdQuMyofLmVxGXYScUSK0nOe',
    'sidebar_position: 5',
    'keywords: ',
    '  - Serverless ベクトルデータベース',
    '---',
    '',
    'This operation builds a serialized roaring bitmap blob from a membership set.',
    '',
].join('\n');
const newRoaringBitmapBlobValidFrontmatter = newRoaringBitmapBlobBrokenFrontmatter.replace(
    '\\\\\\{blob\\\\}',
    '\\\\{blob\\\\}',
);

function testFrontmatterRejectsUnknownYamlEscape() {
    assert.throws(
        () => validateFrontmatter(
            newRoaringBitmapBlobBrokenFrontmatter,
            'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/go/go/v2/v2-FileResources/v2-FileResources-NewRoaringBitmapBlob.md',
        ),
        /Invalid YAML frontmatter in .*NewRoaringBitmapBlob\.md: .*unknown escape sequence/,
    );
}

function testFrontmatterAcceptsEscapedBackslashBeforeBraces() {
    const parsed = validateFrontmatter(newRoaringBitmapBlobValidFrontmatter, 'content/en/reference/api/go/go/v2/v2-FileResources/v2-FileResources-NewRoaringBitmapBlob.md');
    assert.match(parsed.description, /membershipmatch\(field, \\\{blob\\\}, type=roaring\)/);
}

function testFrontmatterAcceptsQuotedBracesAndBackticks() {
    const source = [
        '---',
        'title: "Quoted | Go | v2"',
        'description: "The blob feeds `membership_match(field, {blob}, type=roaring)` filter expression."',
        '---',
        '',
        'Body text.',
        '',
    ].join('\n');
    const parsed = validateFrontmatter(source, 'content/en/reference/api/go/go/v2/example.md');
    assert.match(parsed.description, /`membership_match\(field, \{blob\}, type=roaring\)`/);
}

function testFrontmatterRejectsNonMappingDocument() {
    assert.throws(
        () => validateFrontmatter('---\njust a plain string\n---\n\nBody.\n', 'content/en/example.md'),
        /YAML frontmatter must be a mapping in content\/en\/example\.md/,
    );
}

function testFrontmatterSkipsFilesWithoutFrontmatter() {
    assert.equal(validateFrontmatter('# Heading\n\nBody without frontmatter.\n', 'content/en/plain.md'), null);
}


async function testNormalizeCodeTagContent() {
    assert.equal(
        normalizeCodeTagContent(failingCodeSpan),
        normalizedCodeSpan,
    );
}

async function testNormalizationPreservesFencedCodeBlocks() {
    const fenced = [
        '```mdx',
        failingCodeSpan,
        '```',
    ].join('\n');

    assert.equal(normalizeCodeTagContent(fenced), fenced);
}

async function testApplyMdxPatchesAvoidsRuntimeExpressions() {
    const patched = await applyMdxPatches(failingCodeSpan);
    assert.equal(patched, normalizedCodeSpan);

    const compiled = await compileToString(patched);
    assert.ok(!compiled.includes('cluster - id'));
    assert.ok(!compiled.includes(' region,'));
    assert.ok(compiled.includes('https://{cluster-id}.serverless.{region}.vectordb.zillizcloud.com'));
}

async function testConvertHtmlCommentsToMdx() {
    assert.equal(
        convertHtmlCommentsToMdx(sdkMetadataComment),
        '{/* category: Authentication; action: CREATE; addedSince: v3.0.x */}',
    );
}

async function testConvertHtmlCommentsPreservesFencedCodeBlocks() {
    const fenced = [
        '```html',
        sdkMetadataComment,
        '```',
    ].join('\n');

    assert.equal(convertHtmlCommentsToMdx(fenced), fenced);
}

async function testApplyMdxPatchesConvertsSdkMetadataComments() {
    const patched = await applyMdxPatches(sdkMetadataComment);
    assert.equal(patched, '{/* category: Authentication; action: CREATE; addedSince: v3.0.x */}');
    await compileToString(patched);
}

async function testValidationGuardFlagsUnnormalizedCodeTags() {
    const errors = validateMdxStructure(failingCodeSpan);
    assert.ok(errors.some(error => error.includes('unnormalized JSX <code> tag')));

    const normalizedErrors = validateMdxStructure(normalizedCodeSpan);
    assert.ok(!normalizedErrors.some(error => error.includes('unnormalized JSX <code> tag')));
}

async function testValidationGuardFlagsMalformedProceduresBlocks() {
    const cases = [
        { name: 'multi-line ordered list', malformed: false, content: ['<Procedures>', '', '1. Do the thing.', '', '</Procedures>'].join('\n') },
        { name: 'tight ordered list', malformed: false, content: ['<Procedures>', '1. Do the thing.', '2. Do the next thing.', '</Procedures>'].join('\n') },
        { name: 'attributes on the opening tag', malformed: false, content: ['<Procedures active={false}>', '', '1. Do the thing.', '', '</Procedures>'].join('\n') },
        { name: 'prose before the list', malformed: true, reason: 'missing-leading-ordered-list', content: ['<Procedures>', '', 'Intro text that should not be inside Procedures.', '', '1. Do the thing.', '', '</Procedures>'].join('\n') },
        { name: 'single-line block', malformed: true, reason: 'opening-tag-not-on-own-line', content: '<Procedures>1. Do the thing.</Procedures>\n' },
        { name: 'closing tag glued to content', malformed: true, reason: 'closing-tag-not-on-own-line', content: ['<Procedures>', '1. Do the thing.</Procedures>', ''].join('\n') },
        // MDX reports "Expected a closing tag for <Procedures> before the end of paragraph"
        // here; the pre-#1874 pattern missed it because the opening tag had no newline.
        { name: 'opening tag glued to content', malformed: true, reason: 'opening-tag-not-on-own-line', content: ['<Procedures>1. Do the thing.', '</Procedures>', ''].join('\n') },
        { name: 'empty block', malformed: true, reason: 'empty-block', content: '<Procedures></Procedures>\n' },
        { name: 'self-closing block', malformed: true, reason: 'self-closing-block', content: '<Procedures />\n' },
        { name: 'fenced code example', malformed: false, content: ['```mdx', '<Procedures>', '1. Do the thing.</Procedures>', '```', ''].join('\n') },
        { name: 'fenced self-closing example', malformed: false, content: ['```mdx', '<Procedures />', '```', ''].join('\n') },
        // The component renders one <ol>; a second top-level block makes children an
        // array and throws even though the leading list itself is well formed.
        { name: 'trailing prose after the list', malformed: true, reason: 'content-after-ordered-list', content: ['<Procedures>', '', '1. Do the thing.', '', 'Trailing note.', '', '</Procedures>'].join('\n') },
        { name: 'bullet list after the ordered list', malformed: true, reason: 'content-after-ordered-list', content: ['<Procedures>', '', '1. Do the thing.', '', '- stray bullet', '', '</Procedures>'].join('\n') },
        { name: 'heading after the list', malformed: true, reason: 'content-after-ordered-list', content: ['<Procedures>', '', '1. Do the thing.', '', '# Heading', '', '</Procedures>'].join('\n') },
        // A `)`-style marker starts a second list instead of extending the first.
        { name: 'marker style change after a blank line', malformed: true, reason: 'content-after-ordered-list', content: ['<Procedures>', '', '1. Do the thing.', '', '1) Do the other thing.', '', '</Procedures>'].join('\n') },
        // Block starts interrupt the item paragraph even without a blank line.
        { name: 'heading glued to the list item', malformed: true, reason: 'content-after-ordered-list', content: ['<Procedures>', '', '1. Do the thing.', '# Heading', '', '</Procedures>'].join('\n') },
        { name: 'thematic break glued to the list item', malformed: true, reason: 'content-after-ordered-list', content: ['<Procedures>', '', '1. Do the thing.', '---', '', '</Procedures>'].join('\n') },
        { name: 'bare paren marker glued to the list item', malformed: true, reason: 'content-after-ordered-list', content: ['<Procedures>', '', '1. Do the thing.', '1)', '', '</Procedures>'].join('\n') },
        // Legal shapes that must stay clean: lazy continuation stays inside the
        // item, indented content stays inside the item, and a blank-line separated
        // `1.` marker only extends the same loose list.
        { name: 'lazy continuation at column zero', malformed: false, content: ['<Procedures>', '', '1. Do the thing.', 'continued text', '', '</Procedures>'].join('\n') },
        { name: 'dashes followed by text stay lazy', malformed: false, content: ['<Procedures>', '', '1. Do the thing.', '--- text', '', '</Procedures>'].join('\n') },
        { name: 'emphasis and bare dot markers stay lazy', malformed: false, content: ['<Procedures>', '', '1. Do the thing.', '**bold** text', '1.', '', '</Procedures>'].join('\n') },
        { name: 'indented continuation after a blank line', malformed: false, content: ['<Procedures>', '', '1. Do the thing.', '', '   continued paragraph', '', '2. Do the next thing.', '', '</Procedures>'].join('\n') },
        { name: 'blank-line separated list items', malformed: false, content: ['<Procedures>', '', '1. Do the thing.', '', '1. Do the next thing.', '', '</Procedures>'].join('\n') },
        // A fenced example inside a step keeps the block in one piece; pairing the
        // tags before masking fences is what lets the audit see these at all.
        { name: 'indented fenced example inside a step', malformed: false, content: ['<Procedures>', '', '1. Install:', '', '   ```bash', '   npm install', '   ```', '', '2. Run it.', '', '</Procedures>'].join('\n') },
        { name: 'prose-first block with an embedded fence', malformed: true, reason: 'missing-leading-ordered-list', content: ['<Procedures>', '', 'Intro.', '', '1. Install:', '', '   ```bash', '   npm install', '   ```', '', '</Procedures>'].join('\n') },
        { name: 'CRLF body with a fenced example', malformed: false, content: ['<Procedures>', '', '1. Install:', '', '   ```bash', '   npm install', '   ```', '', '2. Run it.', '', '</Procedures>', ''].join('\r\n') },
    ];

    for (const testCase of cases) {
        const findings = findMalformedProceduresBlocks(testCase.content);
        assert.equal(findings.length, testCase.malformed ? 1 : 0, testCase.name);
        if (testCase.reason) assert.ok(findings[0].reason.includes(testCase.reason), `${testCase.name}: ${findings[0].reason}`);
    }

    const malformed = cases.find(testCase => testCase.name === 'prose before the list').content;
    const valid = cases.find(testCase => testCase.name === 'multi-line ordered list').content;
    assert.ok(validateMdxStructure(malformed).some(error => error.includes('<Procedures> block')));
    assert.ok(!validateMdxStructure(valid).some(error => error.includes('<Procedures> block')));
}

async function testLarkDocWriterUsesSharedNormalization() {
    const writer = new LarkDocWriter('', '', 'pythonSidebar');
    const patched = await writer.__mdx_patches(failingCodeSpan);
    assert.equal(patched, normalizedCodeSpan);
}

async function testLarkDocWriterConvertsSdkMetadataComments() {
    const writer = new LarkDocWriter('', '', 'javaSidebar');
    const patched = await writer.__mdx_patches(sdkMetadataComment);
    assert.equal(patched, '{/* category: Authentication; action: CREATE; addedSince: v3.0.x */}');
    await compileToString(patched);
}

async function testApplyMdxPatchesConvertsBackslashedJavaTypesToEntities() {
    const patched = await applyMdxPatches(backslashedJavaTypes);
    assert.ok(patched.includes('List&lt;QueryResp.QueryResult&gt;'));
    assert.ok(patched.includes('Map&lt;String,Object&gt;'));
    assert.ok(!patched.includes('\\<QueryResp.QueryResult\\>'));
    assert.ok(!patched.includes('\\<String,Object\\>'));
}

async function testApplyMdxPatchesConvertsTypescriptGenericsToEntities() {
    const patched = await applyMdxPatches(typescriptGenerics);
    assert.ok(patched.includes('Array&lt;number | string&gt;'));
    assert.ok(patched.includes('Promise&lt;SearchResults&lt;T&gt;&gt;'));
    assert.ok(!patched.includes('Array<number | string>'));
    assert.ok(!patched.includes('Promise<SearchResults<T>>'));
    assert.ok(!patched.includes('Promise<SearchResults&lt;T&gt;>'));
    await compileToString(patched);
}

async function testLarkDocWriterConvertsBackslashedJavaTypesToEntities() {
    const writer = new LarkDocWriter('', '', 'javaSidebar');
    const patched = await writer.__mdx_patches(backslashedJavaTypes);
    assert.ok(patched.includes('List&lt;QueryResp.QueryResult&gt;'));
    assert.ok(patched.includes('Map&lt;String,Object&gt;'));
    assert.ok(!patched.includes('\\<QueryResp.QueryResult\\>'));
    assert.ok(!patched.includes('\\<String,Object\\>'));
}

async function testFaqHeadingsArePatchable() {
    const patched = await applyMdxPatches(faqHeading);
    await compileToString(patched);
    assert.equal(patched, '### Can I leave my organization?\\{#can-i-leave-my-organization}');
}

async function testOperatorHeadingsKeepTextAndCustomAnchors() {
    const lessThanPatched = await applyMdxPatches(lessThanHeading);
    const lessThanOrEqualPatched = await applyMdxPatches(lessThanOrEqualHeading);

    assert.equal(
        lessThanPatched,
        '### 示例 4：使用小于（`<`）操作符过滤\\{#example-4-filtering-with-less-than}',
    );
    assert.equal(
        lessThanOrEqualPatched,
        '### 示例 6：使用小于或等于（`<=`）操作符过滤\\{#example-6-filtering-with-less-than-or-equal-to}',
    );
    await compileToString(lessThanPatched);
    await compileToString(lessThanOrEqualPatched);
}

async function testFeatureNoteIsPreservedAsGlobalMdxComponent() {
    const patched = await applyMdxPatches(featureNote);
    assert.equal(patched, featureNote);
    await compileToString(patched);
}

async function testFeatureCardGridIsPreservedAsGlobalMdxComponent() {
    const patched = await applyMdxPatches(featureCardGrid);
    assert.equal(patched, featureCardGrid);
    await compileToString(patched);
}

async function testHtmlTableClosingTagsAfterUppercaseTextArePreserved() {
    const patched = await applyMdxPatches(htmlTableWithUppercaseTextAndNestedTags);
    assert.equal(patched, htmlTableWithUppercaseTextAndNestedTags);
    assert.ok(!patched.includes('Field&lt;/p&gt;'));
    assert.ok(!patched.includes('Receive&lt;/code&gt;'));
    await compileToString(patched);
}

async function testHtmlBreakAfterUppercaseTextIsPreserved() {
    const patched = await applyMdxPatches(markdownTableWithHtmlBreakAfterUppercaseText);
    assert.equal(patched, markdownTableWithHtmlBreakAfterUppercaseText);
    assert.ok(!patched.includes('CU&lt;br/&gt;'));
    await compileToString(patched);
}

async function testMdxEsmExportsArePreserved() {
    const patched = await applyMdxPatches(restSpecsExportWithHtmlAndTemplateBraces);
    assert.equal(patched, restSpecsExportWithHtmlAndTemplateBraces);
    assert.ok(!patched.includes('schema":\\{'));
    assert.ok(!patched.includes('Bearer {\\{TOKEN}}'));
    await compileToString(patched);
}

async function testInvalidMdxEsmExportIsNotMutated() {
    const patched = await applyMdxPatches(invalidMdxEsmExport);
    assert.equal(patched, invalidMdxEsmExport);
}

async function testTranslatedImportProseCanBeRepaired() {
    const patched = await applyMdxPatches(translatedImportProse, { repairInvalidMdxEsmProse: true });
    assert.equal(patched, '`import` jobs の一覧とページネーション情報を含む HTTP レスポンス。');
    await compileToString(patched);
}

async function testIndentedFencedCodeIsPreserved() {
    const patched = await applyMdxPatches(indentedFencedJavaCode);
    assert.equal(patched, indentedFencedJavaCode);
    await compileToString(patched);
}

async function testConsecutivePlaintextFencesAreNotWidened() {
    const patched = normalizeNestedPlaintextFences(consecutivePlaintextSdkBlocks);
    assert.equal(patched, consecutivePlaintextSdkBlocks);
    assert.ok(!patched.includes('````plaintext'));
}

async function testCppNamespaceTypesAreEscapedToEntities() {
    const cppNamespaceCases = [
        'The <std::string> type',
        'Use <milvus::client::ConnectParam> to connect',
        'Returns <std::vector<std::string>>',
        '<milvus::client::CreateImportJobsRequest>',
        '(*const std::vector<std::string>&*)',
        'vector<std::string>',
    ];
    for (const input of cppNamespaceCases) {
        const patched = await applyMdxPatches(input);
        await compileToString(patched);
        assert.ok(!patched.includes('<std::'), 'expected namespace type to be escaped');
        assert.ok(patched.includes('&lt;'), 'expected entity escaping');
        assert.ok(patched.includes('&gt;'), 'expected entity escaping');
    }
    // Real JSX components must be preserved unchanged.
    const jsxLines = [
        '<Admonition type="note">',
        'Keep this.',
        '</Admonition>',
        '<Tabs>',
        '<TabItem value="a">A</TabItem>',
        '</Tabs>',
    ];
    const jsxInput = jsxLines.join('\n');
    const jsxPatched = await applyMdxPatches(jsxInput);
    assert.ok(jsxPatched.includes('<Admonition'));
    assert.ok(jsxPatched.includes('<Tabs>'));
    await compileToString(jsxPatched);
}

async function testCppNamespaceTypesWithoutClosingAngleAreEscaped() {
    // A namespace-qualified type token may be missing its closing ">" (the
    // author omitted it, often inside italic markdown); the escaper must still
    // entity-escape the leading "<" and any nested "<"/">" up to the next type
    // terminator, rather than leaving the malformed token untouched.
    const cases = [
        ['<std::string', '&lt;std::string'],
        ['<std::string&*', '&lt;std::string&*'],
        ['<milvus::client::ConnectParam', '&lt;milvus::client::ConnectParam'],
        ['Returns <std::vector<std::string> status', 'Returns &lt;std::vector&lt;std::string&gt; status'],
        ['<std::string, then', '&lt;std::string, then'],
        ['<std::string). done', '&lt;std::string). done'],
    ];
    for (const [input, expected] of cases) {
        assert.equal(escapeCppNamespaceTypes(input), expected);
        const patched = await applyMdxPatches(input);
        await compileToString(patched);
        assert.ok(!patched.includes('<std::'), 'expected namespace type to be escaped');
        assert.ok(!patched.includes('<milvus::'), 'expected namespace type to be escaped');
    }
}

async function testPlainTextBracesAreEscaped() {
    // Literal {identifier} placeholders in plain prose (the pattern found in
    // the cpp reference docs, e.g. "placeholders such as {age} or {city}")
    // compile as JSX expressions but crash at SSG render with
    // "ReferenceError: age is not defined". They must be escaped, while JSX
    // attributes/children, heading anchors, inline code, and ESM lines are
    // left untouched.
    const prose = 'Replaces all placeholder values used by the filter expression. Keys correspond to placeholders such as {age} or {city}.';
    const patched = await applyMdxPatches(prose);
    assert.ok(patched.includes('\\{age\\}'), 'expected {age} to be escaped');
    assert.ok(patched.includes('\\{city\\}'), 'expected {city} to be escaped');
    await compileToString(patched);

    // A hyphenated token in a heading (the zh-CN connect-to-serving-cluster
    // regression) must also be escaped through the full patch pipeline.
    const headingPatched = await applyMdxPatches('### 验证连接{verify-the-connection}');
    assert.ok(
        headingPatched.includes('\\{verify-the-connection\\}'),
        'expected {verify-the-connection} to be escaped',
    );

    // Direct unit assertions on the escape function.
    assert.equal(
        escapePlainTextBraces('placeholders such as {age} or {city}'),
        'placeholders such as \\{age\\} or \\{city\\}',
    );

    // Heading anchors are NOT escaped (the '#' is not a valid identifier start).
    assert.equal(
        escapePlainTextBraces('### FAQ{#faq-heading}'),
        '### FAQ{#faq-heading}',
    );

    // JSX attribute expressions are NOT escaped.
    assert.equal(
        escapePlainTextBraces('<FeatureCard columns={2}>'),
        '<FeatureCard columns={2}>',
    );

    // Inline code spans are NOT escaped.
    assert.equal(
        escapePlainTextBraces('`{cluster-id}` stays literal'),
        '`{cluster-id}` stays literal',
    );

    // Object literals are NOT escaped: the identifier class stops at the space,
    // so no '}' immediately follows the identifier.
    assert.equal(
        escapePlainTextBraces('{key: value}'),
        '{key: value}',
    );

    // Hyphenated placeholder/slug tokens MUST be escaped: without '-' in the
    // identifier class they compile as subtraction expressions and crash SSG
    // with "ReferenceError: <token> is not defined" (the zh-CN
    // "connect-to-serving-cluster" heading-anchor regression).
    assert.equal(
        escapePlainTextBraces('### 验证连接{verify-the-connection}'),
        '### 验证连接\\{verify-the-connection\\}',
    );
    assert.equal(
        escapePlainTextBraces('use a placeholder like {cluster-id} here'),
        'use a placeholder like \\{cluster-id\\} here',
    );
}

async function testLarkDocWriterEscapesPlainTextBraces() {
    // larkDocWriter.__mdx_patches is a separate copy of the MDX patch pipeline
    // used by the actual Lark fetch (publish-group --stage fetch). It must
    // apply the same plain-text brace escaping as applyMdxPatches, otherwise the
    // fetched cpp pages crash SSG with "ReferenceError: age is not defined".
    const writer = new LarkDocWriter('', '', 'cppSidebar');
    const patched = await writer.__mdx_patches(
        'Replaces all placeholder values used by the filter expression. Keys correspond to placeholders such as {age} or {city}; values may be boolean, numeric, string, or array data.',
    );
    assert.ok(patched.includes('\\{age\\}'), 'expected larkDocWriter to escape {age}');
    assert.ok(patched.includes('\\{city\\}'), 'expected larkDocWriter to escape {city}');
    await compileToString(patched);
}

async function testMathBracesRemainLatexGrouping() {
    const patched = await applyMdxPatches(gaussianDecayFormula);
    assert.equal(patched, gaussianDecayFormula);
    assert.ok(!patched.includes('\\frac\\{'));
    assert.ok(!patched.includes('fieldvalue_\\{doc\\}'));

    const writer = new LarkDocWriter('', '', 'defaultSidebar');
    assert.equal(await writer.__mdx_patches(gaussianDecayFormula), gaussianDecayFormula);

    const inline = 'Use $fieldvalue_{doc}$ with a prose placeholder such as {field-name}.';
    assert.equal(
        await applyMdxPatches(inline),
        'Use $fieldvalue_{doc}$ with a prose placeholder such as \\{field-name\\}.',
    );
}

// The java LexicalHighlighter (v3.0.x) regression: the preTags parameter
// description contains a bare `{` example plus HTML markers in prose. The lone
// `{` opens a JSX expression that never closes, surfacing as an
// `unexpected-eof` MDX error that previously aborted the whole java build.
const loneBraceProse = 'Tags inserted before each matched term in the returned highlight. Supports plain strings (e.g., {) or HTML-safe markers (e.g., <em>, <mark>). If multiple tags are provided, the tags rotate across matches in order.';

async function testLoneProseBraceIsEscaped() {
    // Full fetch-path pipeline (larkDocWriter passes repairEndTagMismatch) must
    // converge and compile.
    const patched = await applyMdxPatches(loneBraceProse, { repairEndTagMismatch: true });
    assert.ok(patched.includes('(e.g., \\{)'), 'expected the lone prose brace to be escaped');
    await compileToString(patched);

    // A lone brace without any HTML tags must converge through the default
    // options as well (the unexpected-eof repair must not depend on options).
    const barePatched = await applyMdxPatches('A fragment opener like { never closes here.');
    assert.ok(barePatched.includes('like \\{ never'), 'expected the lone brace to be escaped with default options');
    await compileToString(barePatched);

    // The fetch path itself (the exact call site used by publish-group).
    const writer = new LarkDocWriter('', '', 'javaSidebar');
    const writerPatched = await writer.__mdx_patches(loneBraceProse);
    assert.ok(writerPatched.includes('(e.g., \\{)'), 'expected larkDocWriter to escape the lone brace');
    await compileToString(writerPatched);
}

async function testFindUnmatchedOpeningBraces() {
    // Lone brace in prose is reported at its absolute offset.
    assert.deepEqual(
        findUnmatchedOpeningBraces('Supports plain strings (e.g., {) or markers.'),
        ['Supports plain strings (e.g., '.length],
    );

    // Braces inside fenced code blocks are ignored.
    assert.deepEqual(
        findUnmatchedOpeningBraces(['```java', 'preTags.add("{");', '```'].join('\n')),
        [],
    );

    // Braces inside inline code spans are ignored.
    assert.deepEqual(findUnmatchedOpeningBraces('Use `{` in code, but a bare { in prose.'), ['Use `{` in code, but a bare '.length]);

    // Balanced braces — including JSX attributes and multi-line expressions —
    // are not reported.
    assert.deepEqual(findUnmatchedOpeningBraces('<Tabs values={[{"label":"Java","value":"java"}]}>'), []);
    assert.deepEqual(findUnmatchedOpeningBraces('A multi-line { label: "java"\n} expression'), []);

    // Display math is claimed by remark-math before MDX expressions.
    assert.deepEqual(findUnmatchedOpeningBraces(['$$', 'S(x) = \\left\\{ x \\right\\}', '$$'].join('\n')), []);

    // Already-escaped braces are skipped; multiple unmatched braces are all
    // reported in ascending order.
    assert.deepEqual(findUnmatchedOpeningBraces('escaped \\{ stays literal'), []);
    const two = findUnmatchedOpeningBraces('one { two { three');
    assert.equal(two.length, 2);
    assert.ok(two[0] < two[1]);
}

async function run() {
    testFrontmatterRejectsUnknownYamlEscape();
    testFrontmatterAcceptsEscapedBackslashBeforeBraces();
    testFrontmatterAcceptsQuotedBracesAndBackticks();
    testFrontmatterRejectsNonMappingDocument();
    testFrontmatterSkipsFilesWithoutFrontmatter();
    await testNormalizeCodeTagContent();
    await testNormalizationPreservesFencedCodeBlocks();
    await testApplyMdxPatchesAvoidsRuntimeExpressions();
    await testConvertHtmlCommentsToMdx();
    await testConvertHtmlCommentsPreservesFencedCodeBlocks();
    await testApplyMdxPatchesConvertsSdkMetadataComments();
    await testValidationGuardFlagsUnnormalizedCodeTags();
    await testValidationGuardFlagsMalformedProceduresBlocks();
    await testLarkDocWriterUsesSharedNormalization();
    await testLarkDocWriterConvertsSdkMetadataComments();
    await testApplyMdxPatchesConvertsBackslashedJavaTypesToEntities();
    await testApplyMdxPatchesConvertsTypescriptGenericsToEntities();
    await testLarkDocWriterConvertsBackslashedJavaTypesToEntities();
    await testFaqHeadingsArePatchable();
    await testOperatorHeadingsKeepTextAndCustomAnchors();
    await testFeatureNoteIsPreservedAsGlobalMdxComponent();
    await testFeatureCardGridIsPreservedAsGlobalMdxComponent();
    await testHtmlTableClosingTagsAfterUppercaseTextArePreserved();
    await testHtmlBreakAfterUppercaseTextIsPreserved();
    await testMdxEsmExportsArePreserved();
    await testInvalidMdxEsmExportIsNotMutated();
    await testTranslatedImportProseCanBeRepaired();
    await testIndentedFencedCodeIsPreserved();
    await testConsecutivePlaintextFencesAreNotWidened();
    await testCppNamespaceTypesAreEscapedToEntities();
    await testCppNamespaceTypesWithoutClosingAngleAreEscaped();
    await testPlainTextBracesAreEscaped();
    await testLoneProseBraceIsEscaped();
    await testFindUnmatchedOpeningBraces();
    await testLarkDocWriterEscapesPlainTextBraces();
    await testMathBracesRemainLatexGrouping();
    console.log('mdxPatcher regression tests passed');
}

run().catch(error => {
    console.error(error);
    process.exit(1);
});

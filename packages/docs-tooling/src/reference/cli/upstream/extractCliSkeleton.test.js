'use strict'

// Hermetic reflection test: builds a throwaway Click package and runs the
// vendored extractor against it. Python + Click are not part of the Node
// toolchain, so the test reports a skip when the interpreter or the Click
// dependency is missing; the CLI upstream watchdog workflow installs
// upstream/python/requirements.txt and therefore always runs it.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {spawnSync} = require('node:child_process')
const test = require('node:test')

const EXTRACTOR = path.join(__dirname, 'python', 'extract_cli_skeleton.py')
const PYTHON = process.env.CLI_UPSTREAM_PYTHON || 'python3'

function pythonHasClick() {
    const result = spawnSync(PYTHON, ['-I', '-c', 'import click'], {encoding: 'utf8'})
    return result.status === 0
}

const pythonSkip = pythonHasClick() ? false : `${PYTHON} with the Click runtime is not available; install python/requirements.txt to run the reflection test`

function writeFixture() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-extractor-fixture-'))
    const pkg = path.join(root, 'fixture_cli')
    fs.mkdirSync(pkg)
    fs.writeFileSync(path.join(pkg, '__init__.py'), '')
    fs.writeFileSync(
        path.join(pkg, 'cli.py'),
        `import click


@click.group()
def main():
    """Fixture root."""


@click.group()
def demo():
    """Fixture group."""


@click.command()
@click.option('--name', help='Machine name (unless --body).')
@click.option('--count', type=int, default=3, help='Repeat count.')
@click.option('--mode', type=click.Choice(['fast', 'slow']), help='Mode.')
@click.option('--force', is_flag=True, help='Force it.')
@click.option('--secret', hidden=True, help='Hidden flag.')
@click.option('--bounded', type=click.IntRange(1, 64), help='Bounded integer.')
@click.argument('item')
def leaf(name, count, mode, force, secret, item):
    """A leaf command."""


@click.command()
def hidden_leaf():
    """Hidden command."""


hidden_leaf.hidden = True


class LazyGroup(click.Group):
    def list_commands(self, ctx):
        return ['leaf', 'hidden-leaf']

    def get_command(self, ctx, name):
        if name == 'leaf':
            return leaf
        if name == 'hidden-leaf':
            return hidden_leaf
        return None


@click.command()
def synthetic():
    """Synthetic command."""


lazy = LazyGroup(name='lazy')
demo.add_command(lazy)
main.add_command(demo)

# Model-built commands carry requirements on the option instead of
# required=True (zilliz_cli.core.command_factory does the same). A conditional
# requirement must not be promoted to a plain one.
@click.command()
def model_built():
    pass


model_option = click.Option(['--payload'], required=False, help='Payload.')
model_option._model_required = True
model_built.params.append(model_option)
conditional_option = click.Option(['--conditional'], required=False, help='Conditional (unless --body).')
conditional_option._model_required = True
model_built.params.append(conditional_option)
main.add_command(model_built)
`,
    )
    return root
}

function runExtractor(root, extraArgs = []) {
    const out = path.join(root, 'skeleton.json')
    const result = spawnSync(
        PYTHON,
        [
            '-I', EXTRACTOR,
            '--cli-src', root,
            '--module', 'fixture_cli.cli',
            '--attribute', 'main',
            '--release', '2.0.5',
            '--repository', 'zilliztech/zilliz-cloud',
            '--commit', 'a'.repeat(40),
            '--paths', 'vdc/zilliz-cli',
            '--out', out,
            ...extraArgs,
        ],
        {encoding: 'utf8'},
    )
    return {result, out}
}

test('the extractor walks groups, lazy groups, arguments and option metadata', {skip: pythonSkip}, () => {
    const root = writeFixture()
    const {result, out} = runExtractor(root)
    assert.equal(result.status, 0, result.stderr)
    const skeleton = JSON.parse(fs.readFileSync(out, 'utf8'))

    assert.equal(skeleton.schemaVersion, '1.0')
    assert.deepEqual(skeleton.source, {repository: 'zilliztech/zilliz-cloud', commit: 'a'.repeat(40), paths: ['vdc/zilliz-cli'], release: '2.0.5'})
    assert.equal(skeleton.cli.name, 'zilliz')
    assert.equal(skeleton.cli.commands.length, 1)

    const rootNode = skeleton.cli.commands[0]
    assert.deepEqual(rootNode.path, ['zilliz'])
    const names = rootNode.subcommands.map(node => node.name).sort()
    assert.deepEqual(names, ['demo', 'model-built'])

    const demo = rootNode.subcommands.find(node => node.name === 'demo')
    const lazy = demo.subcommands.find(node => node.name === 'lazy')
    const leaf = lazy.subcommands.find(node => node.name === 'leaf')
    const hiddenLeaf = lazy.subcommands.find(node => node.name === 'hidden-leaf')
    assert.equal(hiddenLeaf.hidden, true)

    const byOpt = new Map(leaf.params.filter(param => param.kind === 'option').map(param => [param.opts[0], param]))
    assert.deepEqual(byOpt.get('--name'), {name: 'name', required: false, kind: 'option', type: 'string', opts: ['--name'], help: 'Machine name (unless --body).', requiredUnless: 'body'})
    assert.equal(byOpt.get('--count').type, 'integer')
    assert.equal(byOpt.get('--count').default, 3)
    assert.deepEqual(byOpt.get('--mode').choices, ['fast', 'slow'])
    assert.equal(byOpt.get('--mode').type, 'string')
    assert.equal(byOpt.get('--force').type, 'boolean')
    assert.equal(byOpt.get('--secret').hidden, true)
    assert.equal(byOpt.get('--bounded').type, 'integer')

    const argumentParams = leaf.params.filter(param => param.kind === 'argument')
    assert.deepEqual(argumentParams, [{name: 'item', required: true, kind: 'argument', type: 'string'}])
})

test('the extractor honours the model-injected required flag', {skip: pythonSkip}, () => {
    const root = writeFixture()
    const {result, out} = runExtractor(root)
    assert.equal(result.status, 0, result.stderr)
    const skeleton = JSON.parse(fs.readFileSync(out, 'utf8'))
    const modelBuilt = skeleton.cli.commands[0].subcommands.find(node => node.name === 'model-built')
    const payload = modelBuilt.params.find(param => param.name === 'payload')
    assert.equal(payload.required, true)
    const conditional = modelBuilt.params.find(param => param.name === 'conditional')
    assert.equal(conditional.required, false, 'a conditionally required option must not be reported as required')
    assert.equal(conditional.requiredUnless, 'body')
})

test('the extractor is deterministic across runs', {skip: pythonSkip}, () => {
    const root = writeFixture()
    const first = runExtractor(root, ['--out', path.join(root, 'first.json')])
    const second = runExtractor(root, ['--out', path.join(root, 'second.json')])
    assert.equal(first.result.status, 0, first.result.stderr)
    assert.equal(second.result.status, 0, second.result.stderr)
    assert.equal(fs.readFileSync(path.join(root, 'first.json'), 'utf8'), fs.readFileSync(path.join(root, 'second.json'), 'utf8'))
})

test('a missing root command fails closed without writing a skeleton', {skip: pythonSkip}, () => {
    const root = writeFixture()
    const result = spawnSync(
        PYTHON,
        ['-I', EXTRACTOR, '--cli-src', root, '--module', 'fixture_cli.cli', '--attribute', 'nope', '--release', '2.0.5', '--repository', 'a/b', '--commit', 'a'.repeat(40), '--paths', 'x', '--out', path.join(root, 'none.json')],
        {encoding: 'utf8'},
    )
    assert.equal(result.status, 2)
    assert.match(result.stderr, /EXTRACTION_FAILED/)
    assert.equal(fs.existsSync(path.join(root, 'none.json')), false)
})
test('an import failure inside the CLI module is a clean extraction failure', {skip: pythonSkip}, () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-extractor-import-'))
    const pkg = path.join(root, 'broken_cli')
    fs.mkdirSync(pkg)
    fs.writeFileSync(path.join(pkg, '__init__.py'), '')
    fs.writeFileSync(path.join(pkg, 'cli.py'), 'import does_not_exist_anywhere\n')
    const out = path.join(root, 'skeleton.json')
    const result = spawnSync(
        PYTHON,
        ['-I', EXTRACTOR, '--cli-src', root, '--module', 'broken_cli.cli', '--attribute', 'main', '--release', '2.0.5', '--repository', 'a/b', '--commit', 'a'.repeat(40), '--paths', 'x', '--out', out],
        {encoding: 'utf8'},
    )
    assert.equal(result.status, 2)
    assert.match(result.stderr, /EXTRACTION_FAILED: cannot import broken_cli\.cli/)
    assert.doesNotMatch(result.stderr, /Traceback/)
    assert.equal(fs.existsSync(out), false)
})

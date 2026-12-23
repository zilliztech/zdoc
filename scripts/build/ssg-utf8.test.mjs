import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {PassThrough} from 'node:stream';
import {text} from 'node:stream/consumers';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

async function checkStream() {
  const require = createRequire(new URL('../../apps/docs/package.json', import.meta.url));
  const {createElement: h, Fragment} = require('react');
  const {renderToPipeableStream, renderToString} = require('react-dom/server');

  // React 18 streams into a 2048-byte buffer. Several small elements keep
  // the encoder on the buffered path, just like a Docusaurus sidebar.
  for (const label of ['支付方式与账单', 'クラスター', '🗂️', 'Studio']) {
    for (const space of [0, 1, 2, 3, 4]) {
      const prefix = '<a data-sidebar-tooltip="';
      const filler = 2048 - space - prefix.length - 5 * 400;
      const app = h(Fragment, null,
        ...[400, 400, 400, 400, 400, filler].map(size => h('i', null, 'a'.repeat(size - '<i></i>'.length))),
        h('a', {'data-sidebar-tooltip': label}, label));
      const expected = renderToString(app);
      assert.equal(expected.indexOf(label), 2048 - space);
      const output = new PassThrough();
      const stream = renderToPipeableStream(app, {
        onAllReady: () => stream.pipe(output),
        onError: error => output.destroy(error),
      });
      assert.equal(await text(output), expected, `${label} with ${space} bytes left`);
    }
  }
}

// The public server entry point selects its implementation at import time.
if (process.argv[2] === '--check-stream') {
  await checkStream();
} else {
  for (const mode of ['development', 'production']) {
    test(`the ${mode} site renderer preserves UTF-8 across buffer boundaries`, () => {
      execFileSync(process.execPath, [fileURLToPath(import.meta.url), '--check-stream'], {
        env: {...process.env, NODE_ENV: mode},
      });
    });
  }
}

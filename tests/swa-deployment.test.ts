import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, truncateSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const script = resolve('scripts/prepare-swa.mjs');
const config = {
  routes: [{ route: '/old', redirect: '/new', statusCode: 302 }],
  navigationFallback: { rewrite: '/index.html', exclude: ['/assets/*', '/images/*'] },
  globalHeaders: { 'X-Content-Type-Options': 'nosniff' },
};

function fixture(t: { after: (cleanup: () => void) => void }) {
  const directory = mkdtempSync(join(tmpdir(), 'swa-deployment-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const output = join(directory, 'dist');
  mkdirSync(join(output, 'videos'), { recursive: true });
  mkdirSync(join(output, 'assets'));
  writeFileSync(join(output, 'staticwebapp.config.json'), JSON.stringify(config));
  writeFileSync(join(output, 'index.html'), '<html>Legacy site with migration banner</html>');
  writeFileSync(join(output, 'assets', 'app.js'), 'console.log("app");');
  writeFileSync(join(output, 'videos', 'demo.mp4'), 'video bytes');
  writeFileSync(join(output, 'videos', 'another demo.mp4'), 'more video bytes');
  return { directory, output };
}

test('Azure preparation redirects only copied videos and preserves page content and config', t => {
  const { directory, output } = fixture(t);
  const result = spawnSync(process.execPath, [script], { cwd: directory, encoding: 'utf8' });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  const prepared = JSON.parse(readFileSync(join(output, 'staticwebapp.config.json'), 'utf8'));
  assert.deepEqual(prepared.routes, [
    { route: '/videos/another demo.mp4', redirect: 'https://aiappsgbb.github.io/agentic-loop/videos/another%20demo.mp4', statusCode: 302 },
    { route: '/videos/demo.mp4', redirect: 'https://aiappsgbb.github.io/agentic-loop/videos/demo.mp4', statusCode: 302 },
    ...config.routes,
  ]);
  assert.deepEqual(prepared.navigationFallback, {
    rewrite: '/index.html', exclude: ['/assets/*', '/images/*', '/videos/*'],
  });
  assert.deepEqual(prepared.globalHeaders, config.globalHeaders);
  assert.equal(existsSync(join(output, 'videos')), false);
  assert.equal(readFileSync(join(output, 'index.html'), 'utf8'), '<html>Legacy site with migration banner</html>');
  assert.equal(readFileSync(join(output, 'assets', 'app.js'), 'utf8'), 'console.log("app");');
  assert.match(result.stdout, /SWA content: \d+\/262144000 bytes; 2 videos served from GitHub Pages/);
});

for (const excess of [0, 1]) {
  test(`Azure preparation ${excess ? 'rejects one byte above' : 'accepts exactly'} the SWA content limit`, t => {
    const baseline = fixture(t);
    const baselineResult = spawnSync(process.execPath, [script], { cwd: baseline.directory, encoding: 'utf8' });
    assert.equal(baselineResult.status, 0, baselineResult.stderr);
    const size = baselineResult.stdout.match(/SWA content: (\d+)\//);
    assert.ok(size);
    const { directory, output } = fixture(t);
    const largeFile = join(output, 'assets', 'large.bin');
    writeFileSync(largeFile, '');
    truncateSync(largeFile, 262144000 - Number(size[1]) + excess);
    const result = spawnSync(process.execPath, [script], { cwd: directory, encoding: 'utf8' });
    assert.ifError(result.error);
    if (excess) {
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /SWA content is 262144001 bytes, exceeding the 262144000-byte limit/);
      assert.doesNotMatch(result.stdout, /SWA content:/);
    } else {
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /SWA content: 262144000\/262144000 bytes/);
    }
  });
}

test('Azure preparation fails rather than silently replacing a missing committed config', t => {
  const { directory, output } = fixture(t);
  rmSync(join(output, 'staticwebapp.config.json'));
  const result = spawnSync(process.execPath, [script], { cwd: directory, encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /ENOENT/);
  assert.equal(existsSync(join(output, 'videos', 'demo.mp4')), true);
});

test('Azure preparation refuses unexpected nested video content before modifying the artifact', t => {
  const { directory, output } = fixture(t);
  mkdirSync(join(output, 'videos', 'nested'));
  const result = spawnSync(process.execPath, [script], { cwd: directory, encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Expected a video file: nested/);
  assert.deepEqual(JSON.parse(readFileSync(join(output, 'staticwebapp.config.json'), 'utf8')), config);
  assert.equal(existsSync(join(output, 'videos', 'demo.mp4')), true);
});

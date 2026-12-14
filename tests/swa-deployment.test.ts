import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const script = resolve('scripts/validate-legacy-site.mjs');
const site = resolve('infra/legacy-site');
const workflow = readFileSync('.github/workflows/deploy-afd.yml', 'utf8');

function fixture(t: { after: (cleanup: () => void) => void }) {
  const directory = mkdtempSync(join(tmpdir(), 'swa-deployment-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const output = join(directory, 'site');
  cpSync(site, output, { recursive: true });
  return { directory, output };
}

function validate(directory: string) {
  const result = spawnSync(process.execPath, [script, directory], { encoding: 'utf8' });
  assert.ifError(result.error);
  return result;
}

test('Azure artifact is a self-contained notice with no app content or automatic redirects', () => {
  const result = validate(site);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(readdirSync(site).sort(), ['index.html', 'staticwebapp.config.json']);
  const bytes = readdirSync(site).reduce((total, file) => total + statSync(join(site, file)).size, 0);
  assert.ok(bytes <= 16384);
  assert.match(result.stdout, new RegExp(`2 files, ${bytes}/16384 bytes; notice only`));
  const html = readFileSync(join(site, 'index.html'), 'utf8');
  assert.match(html, /href="https:\/\/aka\.ms\/agentic-loop"/);
  assert.doesNotMatch(html, /<script\b|<img\b|<link\b|<iframe\b|<video\b|@import|url\(|http-equiv=["']?refresh/i);
  const config = JSON.parse(readFileSync(join(site, 'staticwebapp.config.json'), 'utf8'));
  assert.deepEqual(config.navigationFallback, { rewrite: '/index.html' });
  assert.equal(config.routes, undefined);
  assert.equal(config.globalHeaders['Cache-Control'], 'no-store');
});

for (const kind of ['file', 'directory', 'symlink']) {
  test(`Azure validation rejects unexpected ${kind} content`, t => {
    const { output } = fixture(t);
    if (kind === 'file') writeFileSync(join(output, 'app.js'), 'old app bundle');
    if (kind === 'directory') mkdirSync(join(output, 'videos'));
    if (kind === 'symlink') {
      rmSync(join(output, 'index.html'));
      symlinkSync(join(site, 'index.html'), join(output, 'index.html'));
    }
    const result = validate(output);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /must contain only index.html and staticwebapp.config.json/);
    assert.doesNotMatch(result.stdout, /notice only/);
  });
}

test('Azure validation rejects a missing notice', t => {
  const { output } = fixture(t);
  rmSync(join(output, 'index.html'));
  const result = validate(output);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /must contain only/);
});

for (const excess of [0, 1]) {
  test(`Azure validation ${excess ? 'rejects one byte above' : 'accepts exactly'} the notice budget`, t => {
    const { output } = fixture(t);
    const configBytes = statSync(join(output, 'staticwebapp.config.json')).size;
    writeFileSync(join(output, 'index.html'), ' '.repeat(16384 - configBytes + excess));
    const result = validate(output);
    if (excess) {
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /16385 bytes, exceeding the 16384-byte notice-only budget/);
    } else {
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /16384\/16384 bytes/);
    }
  });
}

test('Azure publishes only the notice while Pages retains the full app build', () => {
  assert.match(workflow, /app_location: infra\/legacy-site/);
  assert.match(workflow, /skip_app_build: true/);
  assert.match(workflow, /skip_api_build: true/);
  assert.doesNotMatch(workflow, /npm ci|npm run build|app_location: dist|prepare-swa|VITE_SHOW_MIGRATION_BANNER/);
  const pages = readFileSync('.github/workflows/deploy.yml', 'utf8');
  assert.match(pages, /run: npm run build/);
  assert.match(pages, /path: dist/);
  assert.doesNotMatch(pages, /legacy-site/);
});

const verification = workflow.match(/ {6}- name: Verify notice on SWA and Front Door\n {8}run: \|\n([\s\S]*)$/)?.[1];
assert.ok(verification, 'Production release must verify both public hosts');
const verificationScript = verification.replace(/^ {10}/gm, '');

for (const scenario of [
  { name: 'checks the notice at both hosts and old paths', stale: false, redirect: false },
  { name: 'fails for stale Front Door content', stale: true, redirect: false },
  { name: 'rejects redirects even with a matching response body', stale: false, redirect: true },
]) {
  test(`Release verification ${scenario.name}`, t => {
    const { directory } = fixture(t);
    const log = join(directory, 'requests.log');
    writeFileSync(log, '');
    writeFileSync(join(directory, 'az'), `#!/bin/bash
case "$1 $2 $3" in
  "staticwebapp show --name") echo legacy-swa.example ;;
  "afd endpoint show") echo legacy-afd.example ;;
  *) exit 99 ;;
esac
`, { mode: 0o755 });
    writeFileSync(join(directory, 'curl'), `#!/bin/bash
printf '%s\\n' "$*" >> "$REQUEST_LOG"
if [ "$STALE_FRONT_DOOR" = true ] && [[ "$*" == *"legacy-afd.example"* ]]; then
  printf '<html>Old app</html>' > "\${@: -1}"
else
  cp "$EXPECTED_NOTICE" "\${@: -1}"
fi
if [ "$REDIRECT_FRONT_DOOR" = true ] && [[ "$*" == *"legacy-afd.example"* ]]; then
  printf 302
else
  printf 200
fi
`, { mode: 0o755 });
    writeFileSync(join(directory, 'sleep'), '#!/bin/bash\nexit 0\n', { mode: 0o755 });
    const result = spawnSync('bash', ['-e', '-o', 'pipefail', '-c', verificationScript], {
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${directory}:${process.env.PATH}`,
        RUNNER_TEMP: directory,
        REQUEST_LOG: log,
        EXPECTED_NOTICE: join(site, 'index.html'),
        STALE_FRONT_DOOR: String(scenario.stale),
        REDIRECT_FRONT_DOOR: String(scenario.redirect),
        SWA_NAME: 'test-swa',
        AFD_RESOURCE_GROUP: 'test-rg',
        AFD_PROFILE: 'test-profile',
        AFD_ENDPOINT: 'test-endpoint',
      },
    });
    assert.ifError(result.error);
    const shouldFail = scenario.stale || scenario.redirect;
    assert.equal(result.status, shouldFail ? 1 : 0, result.stderr);
    const requests = readFileSync(log, 'utf8').trim().split('\n');
    if (shouldFail) {
      assert.match(result.stdout, /::error::Migration notice not served at https:\/\/legacy-afd.example\//);
      assert.equal(requests.filter(line => line.includes('legacy-afd.example')).length, 12);
    } else {
      assert.equal(requests.length, 6);
      for (const host of ['legacy-swa.example', 'legacy-afd.example']) {
        for (const path of ['/', '/playbooks', '/videos/automated-claims-processing-fraud-detection.mp4']) {
          assert.ok(result.stdout.includes(`Verified migration notice: https://${host}${path}\n`));
        }
      }
    }
  });
}

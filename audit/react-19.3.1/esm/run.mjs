import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = process.cwd();
const built = process.env.ESM_BUILT_DIR;
assert.ok(built, 'ESM_BUILT_DIR must point to the source-built package root');

const appRoot = path.join(here, 'app-root');
const baseURL = pathToFileURL(appRoot + path.sep).href;
const outsideURL = pathToFileURL(path.join(here, 'outside-root', 'secret-module.mjs')).href;
const cases = [
  {
    name: 'traversal with valid prefix',
    id: baseURL + '../outside-root/secret-module.mjs#whoami',
    expect: 'outside-root module executed',
    reject: false,
  },
  {
    name: 'legitimate in-root reference',
    id: baseURL + 'greeting.mjs#greet',
    expect: 'in-root-control-ok',
    reject: false,
  },
  {
    name: 'traversal without required prefix',
    id: outsideURL + '#whoami',
    expect: 'Attempted to load a Server Reference outside the hosted root',
    reject: true,
  },
];

async function runCase(test) {
  const child = spawn(process.execPath, ['--conditions', 'react-server', path.join(here, 'poc-server.mjs')], {
    cwd: repo,
    env: {...process.env, ESM_BUILT_DIR: built, ATTACK_ID: test.id},
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', data => { output += data.toString(); });
  child.stderr.on('data', data => { output += data.toString(); });
  const deadline = Date.now() + 20000;
  let port = null;
  while (Date.now() < deadline && port == null) {
    const match = output.match(/READY:(\d+)/);
    if (match) port = Number(match[1]);
    else if (child.exitCode !== null) throw new Error(test.name + ': server exited: ' + output);
    else await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.ok(port, test.name + ': server did not become ready: ' + output);
  try {
    const form = new URLSearchParams();
    form.append('$ACTION_ID_' + test.id, '');
    const response = await fetch('http://127.0.0.1:' + port + '/action', {
      method: 'POST',
      headers: {'content-type': 'application/x-www-form-urlencoded'},
      body: form,
    });
    const body = await response.text();
    assert.ok(body.includes(test.expect), test.name + ': unexpected HTTP ' + response.status + ' body: ' + body + '\nserver output:\n' + output);
    if (test.reject) assert.notEqual(response.status, 200);
    if (!test.reject && test.name.startsWith('traversal')) {
      assert.ok(output.includes('[ESM01_OUTSIDE_MODULE_EXECUTED]'), 'outside module top-level side effect missing');
    }
    console.log(JSON.stringify({case: test.name, status: 'PASS', http_status: response.status, body, server_output: output}));
  } finally {
    child.kill('SIGTERM');
    await new Promise(resolve => child.once('exit', resolve));
  }
}
for (const test of cases) await runCase(test);
console.log('ESM01_RESULT=PASS');

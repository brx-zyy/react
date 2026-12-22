import {createServer} from 'node:http';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const built = process.env.ESM_BUILT_DIR;
if (!built) throw new Error('ESM_BUILT_DIR is required');

const bundlePath = path.join(built, 'cjs', 'react-server-dom-esm-server.node.development.js');
const bundle = await import(pathToFileURL(bundlePath).href);
const decodeAction = bundle.decodeAction || bundle.default?.decodeAction;
if (typeof decodeAction !== 'function') throw new Error('decodeAction export missing');

const appRoot = path.join(here, 'app-root');
const baseURL = pathToFileURL(appRoot + path.sep).href;
const attackId = process.env.ATTACK_ID;
if (!attackId) throw new Error('ATTACK_ID is required');

const server = createServer(async (req, res) => {
  if (req.method !== 'POST' || req.url !== '/action') {
    res.writeHead(200, {'content-type': 'text/plain'});
    res.end('ready');
    return;
  }
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const params = new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
    const formData = new FormData();
    for (const [key, value] of params) formData.append(key, value);
    const action = await decodeAction(formData, baseURL);
    if (action == null) throw new Error('decodeAction returned null');
    const result = await action();
    res.writeHead(200, {'content-type': 'text/plain'});
    res.end(String(result));
  } catch (error) {
    res.writeHead(400, {'content-type': 'text/plain'});
    res.end(String(error?.message || error));
  }
});
server.listen(0, '127.0.0.1', () => {
  console.log('READY:' + server.address().port);
});

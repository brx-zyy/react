import assert from 'node:assert/strict';
import path from 'node:path';
import {createRequire} from 'node:module';

const buildRoot = process.env.REACT_BUILD_ROOT;
assert.ok(buildRoot, 'REACT_BUILD_ROOT is required');
const nodeModules = path.join(buildRoot, 'node_modules');
const require = createRequire(import.meta.url);
const React = require(path.join(nodeModules, 'react'));
const ReactDOMServer = require(path.join(nodeModules, 'react-dom', 'server'));
const {JSDOM} = require('jsdom');

const handler = "window.__reactCustomElementHandler = 'executed'";
const custom = ReactDOMServer.renderToStaticMarkup(
  React.createElement('x-audit-probe', {onClick: handler}, 'custom')
);
const standard = ReactDOMServer.renderToStaticMarkup(
  React.createElement('div', {onClick: handler}, 'standard')
);
console.log(JSON.stringify({custom, standard}));
assert.match(custom, /onclick=/i, 'custom element did not serialize the string handler');
assert.doesNotMatch(standard, /onclick=/i, 'standard element unexpectedly serialized the string handler');

const dom = new JSDOM(custom, {runScripts: 'dangerously'});
const element = dom.window.document.querySelector('x-audit-probe');
element.dispatchEvent(new dom.window.MouseEvent('click', {bubbles: true}));
assert.equal(dom.window.__reactCustomElementHandler, 'executed', 'browser-compatible inline handler did not execute');
console.log('SSR_CUSTOM_RESULT=PASS: custom-element inline handler serialized and executed; standard element handler omitted');

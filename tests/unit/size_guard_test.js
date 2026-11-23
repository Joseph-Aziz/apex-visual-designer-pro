/* Unit tests for the size guard in js/flutter-codegen.js. Run: node tests/unit/size_guard_test.js */
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

const window = {};
const ctx = { window, JSON, get VD() { return window.VD; }, document: { getElementById: () => null, addEventListener() {} } };
['plugin/files/js/look-selectors.js', 'plugin/files/js/component-registry.js', 'plugin/files/js/flutter-variants.js', 'plugin/files/js/flutter-codegen.js'].forEach((f) =>
  vm.runInNewContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f }));
const G = window.VD.flutterCodegen;
assert.ok(G.sizeError && G.CSS_LIMIT === 32700 && G.JS_LIMIT === 32767, 'sizeError and the two limits');

// Inline CSS: APEX 26.2 renders at most 32,718 characters (measured); the guard keeps a margin at 32,700.
assert.strictEqual(G.sizeError('a'.repeat(32700), ''), '', 'CSS at the limit is fine');
const css = G.sizeError('a'.repeat(32701), '');
assert.ok(/CSS/.test(css) && /32,701/.test(css) && /32,700/.test(css), 'CSS one over is refused, limit named: ' + css);
assert.ok(/fewer|remove|theme/i.test(css), 'says what to do');
// Page JavaScript is a CLOB: 32,767 renders.
assert.strictEqual(G.sizeError('', 'b'.repeat(32767)), '', 'JS at the limit is fine');
const js = G.sizeError('', 'b'.repeat(32768));
assert.ok(/JavaScript/.test(js) && /32,768/.test(js) && /32,767/.test(js) && !/32,700/.test(js), 'JS one over is refused, its own limit named: ' + js);
assert.strictEqual(G.sizeError(null, undefined), '');

// The save path checks the merged page text: the page's own code counts too.
const src = fs.readFileSync('plugin/files/js/flutter-mode.js', 'utf8');
const save = src.slice(src.indexOf('function save('), src.indexOf('function openHistory'));
assert.ok(/sizeError\(cssCheck\.text, jsCheck\.text\)/.test(save), 'save checks the merged text');
assert.ok(save.indexOf('sizeError') < save.indexOf('saveFlutter'), 'checked before the page is touched');

console.log('size_guard_test: all passed');

// The meter data: the fuller of CSS and JavaScript by fraction of its own limit, amber from 80%, red over.
assert.strictEqual(G.sizeInfo('a'.repeat(100), '').level, 'ok');
assert.strictEqual(G.sizeInfo('a'.repeat(26159), '').level, 'ok', 'just under 80% of the CSS limit');
assert.strictEqual(G.sizeInfo('a'.repeat(26160), '').level, 'warn', '80% of the CSS limit reached');
assert.strictEqual(G.sizeInfo('a'.repeat(32700), '').level, 'warn', 'at the CSS limit still saves');
assert.strictEqual(G.sizeInfo('a'.repeat(32701), '').level, 'over', 'over the CSS limit');
const over = G.sizeInfo('a'.repeat(10), 'b'.repeat(33000));
assert.ok(over.level === 'over' && over.name === 'JS' && over.used === 33000 && over.limit === 32767, 'JS over its own limit');
const fuller = G.sizeInfo('a'.repeat(32000), 'b'.repeat(32050));
assert.ok(fuller.name === 'CSS' && fuller.used === 32000 && fuller.limit === 32700, 'CSS is fuller by fraction: ' + JSON.stringify(fuller));
assert.ok(/sizeRefused\(tooBig\)/.test(save), 'a refused save explains the fix');
console.log('size guard meter: passed');

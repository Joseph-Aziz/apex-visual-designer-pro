/* Unit tests for tests/browser/look_checks.js. Run: node tests/unit/look_checks_test.js */
const assert = require('assert');
const C = require('../browser/look_checks.js');

const rect = (top, height, left, width) => ({ top, height, bottom: top + height, left: left || 0, width: width || 10, right: (left || 0) + (width || 10) });
// centres 262
assert.strictEqual(C.arrowCentred(rect(250, 24), rect(250, 24), rect(250, 24)).ok, true);
assert.strictEqual(C.arrowCentred(rect(250, 24), rect(258, 24), rect(250, 24)).ok, false); // input centre 270
assert.strictEqual(C.arrowCentred(rect(250, 24), rect(250.5, 24), rect(250, 24)).ok, true);

const base = { opacity: '1', backgroundColor: 'rgb(255, 255, 255)', color: 'rgb(0, 0, 0)' };
const dis = (o) => Object.assign({}, base, o);
// exact opacity
assert.strictEqual(C.disabledStyled(base, dis({}), { disabledOpacity: 0.5 }).ok, false); // 1 vs 0.5
assert.strictEqual(C.disabledStyled(base, dis({ opacity: '0.5' }), { disabledOpacity: 0.5 }).ok, true);
assert.strictEqual(C.disabledStyled(base, dis({ opacity: '0.6' }), { disabledOpacity: 0.5 }).ok, false); // differs but wrong
// exact background (expectedBg = browser-normalised disabledBg)
assert.strictEqual(C.disabledStyled(base, dis({}), { disabledBg: '#dddddd' }, 'rgb(221, 221, 221)').ok, false);
assert.strictEqual(C.disabledStyled(base, dis({ backgroundColor: 'rgb(221, 221, 221)' }), { disabledBg: '#dddddd' }, 'rgb(221, 221, 221)').ok, true);
assert.strictEqual(C.disabledStyled(base, dis({ backgroundColor: 'rgb(238, 238, 238)' }), { disabledBg: '#dddddd' }, 'rgb(221, 221, 221)').ok, false);
// both values must match
const both = { disabledOpacity: 0.5, disabledBg: '#dddddd' };
assert.strictEqual(C.disabledStyled(base, dis({ opacity: '0.5' }), both, 'rgb(221, 221, 221)').ok, false);
assert.strictEqual(C.disabledStyled(base, dis({ opacity: '0.5', backgroundColor: 'rgb(221, 221, 221)' }), both, 'rgb(221, 221, 221)').ok, true);
// fallback when the look sets neither value: plain "differs"
assert.strictEqual(C.disabledStyled(base, dis({}), {}).ok, false);
assert.strictEqual(C.disabledStyled(base, dis({ color: 'rgb(9, 9, 9)' }), {}).ok, true);

assert.strictEqual(C.markerClear(rect(10, 10, 0, 20), rect(10, 10, 10, 20)).ok, false);
assert.strictEqual(C.markerClear(rect(10, 10, 0, 5), rect(10, 10, 10, 20)).ok, true);
assert.strictEqual(C.markerClear(rect(0, 5, 0, 20), rect(10, 10, 0, 20)).ok, true);
assert.strictEqual(C.markerClear(rect(10, 10, 0, 10), rect(10, 10, 10, 20)).ok, true); // touching edges are clear
assert.strictEqual(C.markerClear(rect(0, 10, 0, 20), rect(10, 10, 0, 20)).ok, true);   // touching vertically
const rz = (t, h, l, w) => ({ top: t, height: h, left: l, width: w, bottom: t + h, right: l + w });
const z = C.markerClear(rz(10, 10, 12, 0), rect(10, 10, 10, 20)); // zero width inside the button
assert.strictEqual(z.ok, false); assert.ok(/unmeasurable/.test(z.detail));
assert.strictEqual(C.markerClear(rz(10, 0, 12, 5), rect(10, 10, 10, 20)).ok, false); // zero height

assert.strictEqual(C.noOverflow(rect(0, 10, 0, 102), rect(0, 10, 0, 100)).ok, false);
assert.strictEqual(C.noOverflow(rect(0, 10, 0, 101), rect(0, 10, 0, 100)).ok, true);
assert.strictEqual(C.noOverflow(rect(0, 10, -2, 50), rect(0, 10, 0, 100)).ok, false);

assert.strictEqual(C.cssComplete('a{}', 9, 10).ok, false);
assert.strictEqual(C.cssComplete('a{}', 10, 10).ok, true);

// countTopLevel
const N = C.countTopLevel;
assert.strictEqual(N(''), 0);
assert.strictEqual(N('a{x:1}b{y:2}'), 2);
assert.strictEqual(N('a{content:"}{"}b{content:\'}\'}'), 2);          // braces in strings
assert.strictEqual(N('a{content:"\\"}"}'), 1);                          // escaped quote
assert.strictEqual(N('/* } { */a{x:1}/* a{} */'), 1);                  // comments
assert.strictEqual(N('@media (min-width:1px){a{x:1}b{y:2}}c{z:3}'), 2); // nesting counts once
assert.strictEqual(N('@charset "utf-8";@import url(x.css);a{x:1}'), 3); // statements
assert.strictEqual(N('@import url("a;b.css") screen;a{x:1}'), 2);      // ; inside a string
assert.strictEqual(N('a{x:1;y:2;}'), 1);                                // ; inside a block
assert.strictEqual(N('}}a{x:1}'), 1);                                   // stray closers, depth clamped
assert.strictEqual(N('a{x:1}}b{y:2}'), 2);
assert.strictEqual(N('a{x:1'), 0);                                      // unbalanced: never closed
assert.strictEqual(N(';;a{x:1}'), 1);                                   // empty statements ignored

console.log('PASS look_checks');

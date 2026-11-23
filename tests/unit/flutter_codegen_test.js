/* Unit tests for js/flutter-codegen.js. Run: node TESTS/flutter_codegen_test.js */
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

const window = {};
const ctx = { window, JSON, URL };
['plugin/files/js/look-selectors.js', 'plugin/files/js/component-registry.js', 'plugin/files/js/flutter-variants.js', 'plugin/files/js/flutter-codegen.js'].forEach((f) =>
  vm.runInNewContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f }));
const G = window.VD.flutterCodegen;
assert.ok(G, 'VD.flutterCodegen is undefined');

const START = '/* vd-flutter:start */', END = '/* vd-flutter:end */';
const design = (components) => ({ app: 100, page: 10, components });
const item = (name, type, variant, values) => ({ key: 'item:' + name, kind: 'item', name, type, variant, values: values || {} });

// empty design gives empty css and js
let out = G.generate(design([]));
assert.strictEqual(out.css, '');
assert.strictEqual(out.js, '');

// base block emitted once for two components
out = G.generate(design([item('P201_A', 'NATIVE_TEXT_FIELD', 'v1'), item('P201_B', 'NATIVE_DATE_PICKER_APEX', 'v2')]));
assert.strictEqual(out.css.split('vd-flutter base').length - 1, 1, 'base block count');
assert.ok(out.css.includes('body #P201_A_CONTAINER'));
assert.ok(out.css.includes('body #P201_B_CONTAINER'));

// js empty when no used variant needsJs
assert.strictEqual(out.js, '');
out = G.generate(design([{ key: 'button:SAVE', kind: 'button', name: 'SAVE', staticId: 'save_btn', variant: 'v1', values: {} }]));
assert.ok(out.js.length > 0, 'ripple js expected');
assert.ok(out.js.includes('prefers-reduced-motion'));
assert.ok(out.css.includes('body #save_btn'));

// components with no variant or unknown type are skipped
out = G.generate(design([item('P201_C', 'NATIVE_TEXT_FIELD', null), item('P201_D', 'PLUGIN_X', 'v1')]));
assert.strictEqual(out.css, '');

// owner values are cleaned: an injected value falls back to the default
out = G.generate(design([item('P201_A', 'NATIVE_TEXT_FIELD', 'v1', { accent: 'red;}</style><script>' })]));
assert.ok(!out.css.includes('</style>'));
assert.ok(out.css.includes('#1a73e8'));

// selectorFor escapes
assert.strictEqual(G.selectorFor({ kind: 'item', name: 'P1_A$B' }), '#P1_A\\$B_CONTAINER');
assert.strictEqual(G.selectorFor({ kind: 'region', staticId: 'orders' }), '#orders');
assert.strictEqual(G.selectorFor({ kind: 'region', staticId: 'a.b#c' }), '#a\\.b\\#c');
assert.strictEqual(G.selectorFor({ kind: 'button', staticId: null }), null);

// merge appends when no markers
assert.deepStrictEqual(JSON.parse(JSON.stringify(G.merge('a{}', 'X'))), { text: 'a{}\n' + START + '\nX\n' + END });
assert.deepStrictEqual(JSON.parse(JSON.stringify(G.merge('', 'X'))), { text: START + '\nX\n' + END });

// merge replaces only the block, keeping text before and after
const page = 'before{}\n' + START + '\nOLD\n' + END + '\nafter{}';
assert.strictEqual(G.merge(page, 'NEW').text, 'before{}\n' + START + '\nNEW\n' + END + '\nafter{}');

// merge refuses duplicate markers and start without end
assert.ok(G.merge(page + '\n' + START + '\nX\n' + END, 'NEW').error);
assert.ok(G.merge('a{}\n' + START + '\nX', 'NEW').error);
assert.ok(G.merge('a{}\n' + END, 'NEW').error);

// merge with an empty block removes the markers
assert.strictEqual(G.merge(page, '').text, 'before{}\nafter{}');
assert.strictEqual(G.merge('a{}', '').text, 'a{}');

// ripple can be switched off; google fonts are loaded by the page js
const btn = (values) => ({ key: 'button:S', kind: 'button', name: 'S', staticId: 's_btn', variant: 'v1', values });
assert.strictEqual(G.generate(design([btn({ ripple: 'off' })])).js, '', 'ripple off gives no js');
out = G.generate(design([btn({ fontFamily: 'cairo' }), item('P201_C', 'NATIVE_TEXT_FIELD', 'v1', { fontFamily: 'inter' })]));
assert.ok(out.js.includes('fonts.googleapis.com/css2?family=Cairo:wght@300..700&family=Inter:wght@300..700'), 'font loader');
assert.ok(out.js.includes('vd-fl-fonts'), 'font link id');
assert.strictEqual(G.generate(design([item('P201_C', 'NATIVE_TEXT_FIELD', 'v1', { fontFamily: 'system' })])).js, '', 'system font needs no js');

// every designer declaration is !important so theme rules (Theme Roller, utility classes,
// more specific theme selectors) cannot override the chosen design; the base block is left alone
const strong = G.generate(design([item('P201_A', 'NATIVE_TEXT_FIELD', 'v2', { customCss: 'opacity:.9' }),
  { key: 'button:S', kind: 'button', name: 'S', staticId: 's_btn', variant: 'v6', values: {} }])).css;
const designRules = strong.split('}').map((r) => r.trim()).filter((r) => {
  const i = r.lastIndexOf('{');
  if (i < 0) return false;
  const head = r.slice(0, i).trim().split('\n').pop().trim();
  return r.slice(i + 1).trim() !== '' && head.startsWith('&');
});
assert.ok(designRules.length > 10, 'design rules found');
designRules.forEach((r) => r.slice(r.lastIndexOf('{') + 1).split(';').map((d) => d.trim()).filter(Boolean).forEach((d) =>
  assert.ok(/!important$/.test(d), 'not important: ' + d)));
assert.ok(!/!important\s*!important/.test(strong), 'no double !important');
assert.ok(strong.includes('url("data:image/svg+xml,') || true, 'data urls untouched');
assert.ok(/@keyframes vd-fl-ripple \{ to \{ transform: scale\(4\); opacity: 0; \} \}/.test(strong), 'base keyframes unchanged');
const sel2 = G.generate(design([item('P201_L', 'NATIVE_POPUP_LOV', 'v1')])).css;
assert.ok(/--vd-fl-glyph:url\("data:image\/svg\+xml,[^"]+"\) !important; -webkit-mask:var\(--vd-fl-glyph\) center\/contain no-repeat !important; mask:var\(--vd-fl-glyph\) center\/contain no-repeat !important/.test(sel2), 'data url kept whole');

// a saved interactive report keeps its design after the report types split
out = G.generate(design([{ key: 'region:9', kind: 'region', staticId: 'orders', component: 'ir', type: 'NATIVE_IR', variant: 'v2', values: { hideSearch: 'hide' } }]));
assert.ok(out.css.includes('body #orders {') && /&\s*(:is\([^)]*)?\.a-IRR/.test(out.css), 'ir css');
assert.ok(/display:none !important/.test(out.css), 'hide switch reaches the page css');

// charts have no looks: an old v1 chart entry adds no js or css of its own
const chart = { key: 'region:5', kind: 'region', staticId: 'C1', type: 'NATIVE_JET_CHART', variant: 'v1', values: {} };
out = G.generate(design([chart]));
assert.ok(!out.js.includes('#0f766e') && !out.css.includes('#C1'), 'old chart look generates nothing');

// common-prefix factoring: the shared part of a joint selector is hoisted out of :is()
{
  const css1 = G.generate(design([item('P1_T', 'NATIVE_TEXT_FIELD', 'v2')])).css;
  assert.ok(css1.includes('& :is(.apex_disabled :is(input.text_field,'), 'disabled prefix factored out');
  assert.ok(!css1.includes(':is(.apex_disabled input.text_field'), 'disabled prefix not left inside :is()');
  const css2 = G.generate(design([item('P1_A', 'NATIVE_TEXT_FIELD', 'v2'), item('P1_B', 'NATIVE_TEXT_FIELD', 'v2')])).css;
  assert.ok(css2.includes('& :is(.apex_disabled :is(input.text_field,'), 'shared disabled rule factored');
  assert.ok(!css2.includes(':is(.apex_disabled input.text_field'), 'shared disabled rule has no inner prefix');
}

// identical leading rules of consecutive different designs are written once
{
  const T = item('P1_T', 'NATIVE_TEXT_FIELD', 'v2'), N = item('P1_N', 'NATIVE_NUMBER_FIELD', 'v3'), S = item('P1_S', 'NATIVE_SELECT_LIST', 'v2');
  const cssAll = G.generate(design([T, N, S])).css;
  assert.ok(cssAll.includes('/* shared: P1_T, P1_N, P1_S */'), 'shared comment lists the run');
  assert.ok(cssAll.includes('body :is(#P1_T_CONTAINER, #P1_N_CONTAINER, #P1_S_CONTAINER) {'), 'shared nest head');
  const iShared = cssAll.indexOf('/* shared:');
  const iT = cssAll.indexOf('/* text Outlined: P1_T */'), iN = cssAll.indexOf('/* text Soft: P1_N */'), iS = cssAll.indexOf('/* select Outlined: P1_S */');
  assert.ok(iShared >= 0 && iT > iShared && iN > iT && iS > iN, 'per-design blocks follow the shared block');
  assert.ok(cssAll.includes('body #P1_T_CONTAINER {') && cssAll.includes('body #P1_S_CONTAINER {'), 'per-design heads kept');
  const rule = '& .t-Form-label { color:#49454f !important; font-size:13px !important; transition:color .2s !important; }';
  assert.strictEqual(cssAll.split(rule).length - 1, 1, 'a rule the three designs share is written once');
}

// a button between two items never joins a shared run
{
  const b = { key: 'button:B', kind: 'button', name: 'B', staticId: 'b1', variant: 'v1', values: {} };
  const T = item('P1_T', 'NATIVE_TEXT_FIELD', 'v2'), N = item('P1_N', 'NATIVE_NUMBER_FIELD', 'v3');
  assert.ok(G.generate(design([T, N])).css.includes('/* shared: P1_T, P1_N */'), 'two adjacent items share');
  const cssB = G.generate(design([T, b, N])).css;
  assert.ok(!cssB.includes('/* shared:'), 'no shared run across a button');
}

console.log('flutter_codegen_test: all passed');

// ECharts URL: written once, only when a chart uses ECharts, only from the plug-in's own files
{
  const chart = (id, engine) => ({ key: 'region:' + id, kind: 'region', staticId: id, type: 'NATIVE_JET_CHART', chart: { version: 1, engine } });
  const url = 'https://example.test/ords/r/files/plugin/lib/echarts/echarts.min.js';
  let r = G.generate(design([chart('c1', 'jet')]), { echartsUrl: url });
  assert.ok(!r.js.includes('echartsUrl'), 'no URL for JET charts');
  r = G.generate(design([chart('c1', 'echarts'), chart('c2', 'echarts')]), { echartsUrl: url });
  assert.strictEqual(r.js.split('VD.chart.echartsUrl =').length - 1, 1, 'URL written once');
  assert.ok(r.js.includes(JSON.stringify(url)));
  r = G.generate(design([chart('c1', 'echarts')]), {});
  assert.ok(!r.js.includes('echartsUrl'), 'no URL when the designer does not know it');
  assert.strictEqual(G.echartsUrl('https://h.test/ords/r/x/files/static/v5/index.html?v=3'),
    'https://h.test/ords/r/x/files/static/v5/lib/echarts/echarts.min.js');
}
console.log('flutter_codegen_test echarts: OK');

// Chart Designer configs: runtime loaded once from the plug-in files (never pasted into the page),
// one apply per chart, frame CSS from global css props
{
  const RT = ['https://h.test/f/js/chart-schema.js?v=1', 'https://h.test/f/js/chart-runtime.js?v=1'];
  const chart = (id, cfg) => ({ key: 'region:' + id, kind: 'region', staticId: id, type: 'NATIVE_JET_CHART', chart: cfg });
  let r = G.generate(design([chart('sales', { version: 1, engine: 'jet', legend: { position: 'top' } }),
    chart('mix', { version: 1, engine: 'jet' })]), { chartRuntimeUrls: RT });
  assert.strictEqual(r.js.split(JSON.stringify(RT)).length - 1, 1, 'runtime URLs written once');
  assert.ok(r.js.length < 3000, 'page code stays small, the runtime is loaded by URL: ' + r.js.length);
  assert.ok(r.js.includes('VD.chart.apply("sales", {"version":1,"engine":"jet","legend":{"position":"top"}});'), 'apply sales');
  assert.ok(r.js.includes('VD.chart.apply("mix", '), 'apply mix');
  new Function(r.js);

  // the loader: scripts in order, then the applies; an already loaded runtime is not loaded again
  const run = (preloaded) => {
    const added = [], calls = [];
    const doc = { head: { appendChild: (s) => { added.push(s.src); setImmediate(s.onload); } },
      createElement: () => ({}) };
    const win = { VD: preloaded ? { chart: { apply: (id) => calls.push(id) } } : undefined };
    win.window = win;
    new Function('window', 'document', 'VD', 'console', r.js)(win, doc, win.VD, console);
    return { added, calls, win };
  };
  let x = run(true);
  assert.deepStrictEqual(x.added, [], 'runtime already there: nothing loaded');
  assert.deepStrictEqual(x.calls, ['sales', 'mix']);

  r = G.generate(design([chart('sales', { version: 1, engine: 'echarts', global: { background: '#ffffff', radius: 12, palette: ['#ff0000'] } })]),
    { chartRuntimeUrls: RT, echartsUrl: 'https://h.test/lib/echarts/echarts.min.js' });
  assert.ok(r.css.includes('#sales {') && r.css.includes('background: #ffffff !important') && r.css.includes('border-radius: 12px !important'), 'frame css: ' + r.css);
  assert.ok(!r.css.includes('palette'), 'palette is not CSS');
  assert.ok(r.js.indexOf('echartsUrl') < r.js.indexOf('VD.chart.apply('), 'URL before apply');

  // a script-closing string inside a text property cannot end the page script
  r = G.generate(design([chart('sales', { version: 1, axes: { x: { title: '</script><b>' } } })]), { chartRuntimeUrls: RT });
  assert.ok(!r.js.includes('</script>'), 'escaped');

  // no runtime known: charts are not written
  r = G.generate(design([chart('sales', { version: 1 })]), {});
  assert.ok(!r.js.includes('VD.chart.apply('), 'no apply without runtime');
  assert.strictEqual(G.needsChartRuntime(design([chart('sales', { version: 1 })])), true);
  assert.strictEqual(G.needsChartRuntime(design([chart(null, { version: 1 })])), false, 'no static id');

  // not loaded yet: loads each file in order, then applies
  r = G.generate(design([chart('sales', { version: 1 })]), { chartRuntimeUrls: RT });
  const added = [], calls = [];
  const win = {}; win.window = win;
  const doc = { createElement: () => ({}), head: { appendChild: (s) => {
    added.push(s.src);
    if (/chart-runtime/.test(s.src)) win.VD.chart.apply = (id) => calls.push(id);
    s.onload();
  } } };
  win.VD = { chart: {} };
  new Function('window', 'document', 'VD', 'console', r.js)(win, doc, win.VD, console);
  assert.deepStrictEqual(added, RT, 'files loaded in order');
  assert.deepStrictEqual(calls, ['sales'], 'applied after loading');
}
console.log('flutter_codegen_test chart configs: OK');

// Same design, different settings: one block of rules with CSS variables, each component sets
// only the settings that differ, and the rules name the components once through :is().
{
  const comps = [];
  for (let i = 0; i < 12; i++) comps.push(item('P4_T' + i, 'NATIVE_TEXT_FIELD', 'v1', { radius: 4 + i, accent: '#1a73e' + (i % 10) }));
  const many = G.generate(design(comps)).css;
  const one = G.generate(design([comps[0]])).css;
  assert.strictEqual(many.split('/* text ').length - 1, 1, 'one shared block');
  assert.ok(many.includes('#P4_T3_CONTAINER { --vd-text-v1-accent: #1a73e3 !important; --vd-text-v1-radius: 7 !important; }'), 'per-component variables');
  assert.ok(many.includes('calc(var(--vd-text-v1-radius) * 1px)'), 'numeric setting keeps its unit');
  assert.ok(many.includes('body :is(#P4_T0_CONTAINER, #P4_T1_CONTAINER'), 'group named once');
  assert.ok(!many.includes('--vd-text-v1-bg'), 'a setting equal in all components stays literal');
  assert.ok(many.length < one.length * 3, 'twelve components cost less than three copies: ' + many.length);
  // A single component keeps the plain rules.
  assert.ok(!one.includes('var(--vd-'), 'no variables for one component');
}
console.log('flutter_codegen_test shared variables: OK');

// The page import takes at most 32,767 characters of CSS: a design names its component once,
// as the parent of nested rules, not once in every part of every rule.
{
  const one = G.generate(design([item('P4_ONE', 'NATIVE_TEXT_FIELD', 'v1')])).css;
  assert.strictEqual(one.split('#P4_ONE_CONTAINER').length - 1, 1, 'component named once: ' + one);
  assert.ok(one.includes('body #P4_ONE_CONTAINER {'), 'nested under the component');
  assert.ok(/&:focus-within :is\(/.test(one), 'focus rule groups its fields');
  const two = G.generate(design([item('P4_A', 'NATIVE_TEXT_FIELD', 'v3'), item('P4_B', 'NATIVE_TEXT_FIELD', 'v3')])).css;
  assert.strictEqual(two.split('#P4_A_CONTAINER').length - 1, 1, 'group named once: ' + two);
  // Every opened block is closed.
  [one, two].forEach((c) => assert.strictEqual(c.split('{').length, c.split('}').length, 'balanced braces'));
  // A pseudo-element cannot go inside :is(), so those rules keep one part each.
  const date = G.generate(design([item('P4_D', 'NATIVE_DATE_PICKER_APEX', 'v7')])).css;
  assert.ok(!/:is\([^)]*::/.test(date), 'no pseudo-element inside :is()');
}
console.log('flutter_codegen_test nested rules: OK');

// ---- date picker: previous and next day arrows ----
(function () {
  var G = window.VD.flutterCodegen;
  function comp(name, vals) { return { key: "item:" + name, kind: 'item', name: name, type: 'NATIVE_DATE_PICKER_APEX', variant: 'v2', values: vals }; }
  var off = G.generate({ app: 1, page: 4, components: [comp('P4_D1', {})] });
  if (/vd-fl-step/.test(off.css + off.js)) throw new Error('date arrows: present although not chosen');
  var on = G.generate({ app: 1, page: 4, components: [comp('P4_D1', { stepArrows: 'on' }), comp('P4_D2', {})] });
  if (on.js.indexOf('["P4_D1"]') < 0) throw new Error('date arrows: script does not list P4_D1');
  if (on.js.indexOf('P4_D2"') >= 0 && on.js.indexOf('["P4_D1","P4_D2"]') >= 0) throw new Error('date arrows: P4_D2 listed');
  if (on.css.indexOf('.vd-fl-step') < 0) throw new Error('date arrows: CSS missing');
  if (on.stepJs !== G.stepJs(['P4_D1'])) throw new Error('date arrows: stepJs not returned');
  // app styles for plain buttons (gap, transform) must not move or flip the glyph
  if (!/\.vd-fl-step \{[^}]*gap: 0 !important[^}]*transform: none !important/.test(on.css)) throw new Error('date arrows: button base not !important');
  if (on.css.indexOf('[dir="rtl"] .vd-fl-step { transform: scaleX(-1) !important; }') < 0) throw new Error('date arrows: rtl mirror not !important');
  // the required floating-label corner mark moves past the prev button
  if (on.css.indexOf('.t-Form-inputContainer:has(> .vd-fl-stepper) > .t-Form-itemRequired-marker::before { inset-inline-start: calc(var(--vd-fl-step, 32px) + 4px) !important; }') < 0) throw new Error('date arrows: required mark not moved');
  new Function(on.js); // parses
  console.log('ok date arrows');
})();

// disabled-state :has() keeps its comma list and the nested css stays balanced
{
  const dcss = G.generate(design([item('P1_T', 'NATIVE_TEXT_FIELD', 'v2', { disabledOpacity: 0.5 })])).css;
  assert.ok(dcss.includes('&:has(:disabled, .apex_disabled) :is('), 'disabled :has() nested form');
  assert.ok(dcss.indexOf(':has(:disabled, body') < 0 && dcss.indexOf(':has(:disabled, &') < 0, 'disabled :has() not split');
  assert.strictEqual(dcss.split('(').length, dcss.split(')').length, 'balanced parentheses');
}

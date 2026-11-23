/* Look sweep: renders every component type x look x state (normal, required, disabled by attribute,
   disabled by .apex_disabled on the APEX item element, read-only) in LTR and RTL, with the host app's real stylesheets from
   tests/browser/fixtures/host-css/ (see host_css_receiver.js), and runs the checks in look_checks.js.
   Run: node tests/browser/look_sweep.js     Prints PASS|FAIL <type>/<look>/<state>/<dir> <detail>.
   Exits 1 on any FAIL. Prints SKIP and exits 0 when the host CSS has not been captured (exit 1 if LOOK_SWEEP_REQUIRED=1). */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const checks = require('./look_checks.js');

const ROOT = path.join(__dirname, '..', '..');
const FIXTURE = path.join(__dirname, 'fixtures', 'host-css');
const PAGE_SIZE = 15;

if (!fs.existsSync(path.join(FIXTURE, 'manifest.json'))) {
  console.log('SKIP no host CSS captured (run host_css_receiver.js, see its header); nothing to sweep');
  process.exit(process.env.LOOK_SWEEP_REQUIRED === '1' ? 1 : 0);
}
const manifest = JSON.parse(fs.readFileSync(path.join(FIXTURE, 'manifest.json'), 'utf8'));
const hostCss = manifest.files.map((f) => fs.readFileSync(path.join(FIXTURE, path.basename(f)), 'utf8'));

const window = {};
const ctx = { window, JSON, URL };
['look-selectors', 'component-registry', 'flutter-variants', 'flutter-codegen'].forEach((n) =>
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'plugin/files/js', n + '.js'), 'utf8'), ctx));
const VD = window.VD, V = VD.flutterVariants, R = VD.componentRegistry, G = VD.flutterCodegen;
const SEL = VD.lookSelectors['26.2'];
const SURFACE = [SEL.field.input, SEL.field.optionLabel, SEL.field.switchTrack, SEL.field.display, SEL.button].join(', ');

const ITEM_STATES = ['N', 'R', 'D', 'DC', 'RO'];
// APEX 26.2 adds .apex_disabled only to text, date, select and button elements; choice and switch get just the disabled attribute
const NO_DC_TYPES = ['choice', 'switch'];
const DIS_BG = '#dddddd';
const RO_TYPES = ['text', 'date', 'select']; // the types with read-only settings (switch read-only is out of scope)
const RO_BG = '#e8f0ff', RO_TEXT = '#aa0000';
const rgbOf = (hex) => 'rgb(' + [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ') + ')';
const MARKER = '<span class="t-Form-itemRequired-marker" aria-hidden="true"></span>';

// ---- cases: one per type x look; each has one component per state
const cases = [];
V.types.forEach((type) => V.forType(type).forEach((v) => {
  const f = R.family(type), m = f.members[0];
  if (!m) return;
  const states = m.kind === 'item' ? ITEM_STATES : m.kind === 'button' ? ['N', 'D', 'DC'] : ['N'];
  const comps = states.map((st) => {
    const values = {};
    if (type === 'date') values.stepArrows = 'on';
    if (st === 'RO' && RO_TYPES.includes(type)) { values.readonlyBg = RO_BG; values.readonlyText = RO_TEXT; }
    if (st === 'D' || st === 'DC') { values.disabledOpacity = 0.5; values.disabledBg = DIS_BG; }
    const c = { key: type + v.id + st, kind: m.kind, type: m.apexType, variant: v.id, values };
    if (m.kind === 'item') c.name = 'P9_' + type.toUpperCase() + '_' + v.id.toUpperCase() + '_' + st;
    else c.staticId = type + v.id + st;
    if (m.kind === 'region' && f.match) c.component = type;
    return { st, c };
  });
  cases.push({ type, look: v.id, member: m, family: f, comps });
}));

function idOf(c) { return c.kind === 'item' ? c.name + '_CONTAINER' : c.staticId; }
function markup(cs, st, c, errs) {
  let s = (cs.member.sample != null ? cs.member.sample : cs.family.sample) || '<div></div>';
  const id = idOf(c);
  const FIELD_OPEN = '<div class="t-Form-fieldContainer"><div class="t-Form-labelContainer"><label class="t-Form-label">Label</label></div><div class="t-Form-inputContainer">';
  // APEX wraps every item in a field container; samples that are just the input get the standard wrapper
  if (c.kind === 'item' && !s.includes('t-Form-fieldContainer')) s = FIELD_OPEN + s + '</div></div>';
  const fail = (msg) => { errs[id] = (errs[id] ? errs[id] + '; ' : '') + msg; };
  if (s.includes('{id}')) s = s.split('{id}').join(id);
  if (!s.includes('id="' + id + '"')) s = s.replace(/^<(\w[\w-]*)/, '<$1 id="' + id + '"');
  if (c.kind === 'item') { // APEX gives the input (or a-date-picker) the item name as its id
    const t = s.replace(/<(a-date-picker|input|select|textarea)\b(?![^>]*\sid=)/, '<$1 id="' + c.name + '"');
    s = t !== s ? t : s.replace(/<span class="display_only"/, '<span id="' + c.name + '" class="display_only"');
  }
  if (c.kind === 'item' && st === 'R') {
    const t1 = s.replace(/^(<[^>]*?class=")/, '$1is-required ');
    if (t1 === s) fail('is-required not added');
    const t2 = t1.replace(/(<div class="t-Form-inputContainer">[\s\S]*)<\/div><\/div>$/, '$1' + MARKER + '</div></div>');
    if (t2 === t1) fail('required marker not inserted');
    s = t2;
  }
  return '<div class="vd-sweep-region" data-st="' + st + '" style="margin:8px;width:420px;position:relative">' + s + '</div>';
}

// ---- runs in the page: sets state attributes, runs the arrow script, measures
function measure(args) {
  const out = {};
  const rect = (el) => { const r = el.getBoundingClientRect(); return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; };
  args.items.forEach((it) => {
    const root = document.getElementById(it.id);
    if (!root) { out[it.id] = { missing: true }; return; }
    const inputs = root.matches('button, input, select, textarea') ? [root] : Array.from(root.querySelectorAll('input, select, textarea, button'));
    if (it.st === 'D') inputs.forEach((e) => { e.disabled = true; });
    if (it.st === 'DC') { // APEX puts the class on the element whose id is the item id (no disabled attribute)
      const t = it.itemId ? document.getElementById(it.itemId) : root;
      if (t) { t.classList.add('apex_disabled'); const cal = t.querySelector('.a-Button--calendar'); if (cal) cal.classList.add('apex_disabled'); } else { out[it.id] = { noItemEl: true }; return; }
    }
    if (it.st === 'RO') inputs.forEach((e) => {
      if (e.tagName === 'TEXTAREA') { e.readOnly = true; return; }
      // only text-like controls: radios, checkboxes and switches keep their markup
      if (e.tagName === 'INPUT' && !['text', 'number', 'password', 'search', ''].includes(e.getAttribute('type') || '')) return;
      if (e.tagName !== 'INPUT' && e.tagName !== 'SELECT') return;
      // APEX 26.2 renders Read Only: Always text, date and select items as a plain input: no readonly attribute, no a-date-picker
      const kind = e.tagName === 'SELECT' ? 'select' : e.closest('a-date-picker, .apex-item-datepicker') ? 'datepicker' : 'text';
      const inp = document.createElement('input');
      inp.id = (e.closest('a-date-picker, .apex-item-datepicker') || e).id; inp.value = e.value || '';
      inp.className = 'js-accessible-readonly apex-item-' + kind + '-readonly';
      inp.setAttribute('aria-readonly', 'true');
      const host = e.closest('a-date-picker, .apex-item-datepicker');
      (host || e).replaceWith(inp);
    });
    // the looks animate background-color; jump transitions to their end so we read the settled style
    document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { /* infinite animation */ } });
  });
  if (args.stepJs) (0, eval)(args.stepJs);
  args.items.forEach((it) => {
    const root = document.getElementById(it.id);
    if (!root || out[it.id]) return;
    const wrap = root.closest('.vd-sweep-region');
    const o = { wrap: rect(wrap), boxes: [rect(root)] };
    root.querySelectorAll('*').forEach((e) => {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'absolute' || cs.position === 'fixed') return;
      const r = rect(e); if (r.width || r.height) o.boxes.push(r);
    });
    const surf = root.matches(args.surface) ? root : root.querySelector(args.surface);
    if (surf) { const cs = getComputedStyle(surf); o.surface = { opacity: cs.opacity, backgroundColor: cs.backgroundColor, color: cs.color }; }
    const prev = root.querySelector('.vd-fl-step-prev'), next = root.querySelector('.vd-fl-step-next');
    const input = root.querySelector('.vd-fl-stepper input');
    if (prev && next && input) { o.prev = rect(prev); o.next = rect(next); o.input = rect(input); }
    const mk = root.querySelector('.t-Form-itemRequired-marker');
    if (it.st === 'R' && !mk) o.markerMissing = true;
    if (mk) {
      let r = rect(mk);
      if (!r.width) { // the glyph is the ::before: place it from its computed offsets
        const cs = getComputedStyle(mk, '::before');
        // the host theme may not draw a marker for this label template at all (app 139's floating labels draw none)
        if (cs.content === 'none' || cs.content === 'normal') { o.markerNotDrawn = true; out[it.id] = o; return; }
        let cb = mk;
        while (cb && getComputedStyle(cb).position === 'static') cb = cb.parentElement;
        const b = cb ? rect(cb) : { left: 0, top: 0, right: 0 };
        const w = parseFloat(cs.width) || 0, h = parseFloat(cs.height) || 0;
        const left = cs.left !== 'auto' ? b.left + parseFloat(cs.left) : cs.right !== 'auto' ? b.right - parseFloat(cs.right) - w : r.left;
        const top = cs.top !== 'auto' ? b.top + parseFloat(cs.top) : r.top;
        r = { left: left, top: top, width: w, height: h, right: left + w, bottom: top + h };
      }
      o.marker = r;
    }
    out[it.id] = o;
  });
  out['@bg'] = {};
  (args.bgs || []).forEach((bg) => { const t = document.createElement('div'); t.style.backgroundColor = bg; document.body.appendChild(t); out['@bg'][bg] = getComputedStyle(t).backgroundColor; t.remove(); });
  out['@rules'] = Array.from(document.querySelectorAll('style[data-case]')).map((s) => [s.getAttribute('data-case'), s.sheet ? s.sheet.cssRules.length : 0]);
  return out;
}

async function render(page, group, dir, n) {
  try {
    const errs = {};
    const gen = group.map((cs) => ({ cs, g: G.generate({ app: 1, page: 9, components: cs.comps.map((x) => x.c) }) }));
    const html = '<!doctype html><html dir="' + dir + '"><head><meta charset="utf-8">' +
      hostCss.map((t) => '<style>' + t + '</style>').join('') +
      gen.map((x) => '<style data-case="' + x.cs.type + '/' + x.cs.look + '">' + x.g.css + '</style>').join('') +
      '</head><body>' + group.map((cs) => cs.comps.map((x) => markup(cs, x.st, x.c, errs)).join('')).join('') + '</body></html>';
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    const items = [];
    group.forEach((cs) => cs.comps.forEach((x) => items.push({ id: idOf(x.c), st: x.st, itemId: x.c.kind === 'item' ? x.c.name : '' })));
    // one step script for the whole page: each generated script removes the arrows of items it does not list
    const stepJs = G.generate({ app: 1, page: 9, components: [].concat.apply([], group.map((cs) => cs.comps.map((x) => x.c))) }).stepJs;
    const res = await page.evaluate(measure, { items, stepJs, surface: SURFACE, bgs: [DIS_BG] });
    return { gen, res, errs };
  } catch (e) {
    if ((n || 0) < 1 && /Execution context was destroyed/.test(String(e.message))) { await page.goto('about:blank'); return render(page, group, dir, 1); }
    throw e;
  }
}

(async () => {
  const { chromium } = require('./node_modules/playwright');
  const browser = await chromium.launch({ channel: 'msedge' });
  const page = await browser.newPage();
  let fails = 0, total = 0, naCount = 0;
  const report = (key, list) => {
    const bad = list.filter((r) => !r.ok);
    total++; if (bad.length) fails++;
    console.log((bad.length ? 'FAIL ' : 'PASS ') + key + ' ' + (bad.length ? bad : list).map((r) => r.detail).join('; '));
  };
  for (const dir of ['ltr', 'rtl']) {
    for (let i = 0; i < cases.length; i += PAGE_SIZE) {
      const group = cases.slice(i, i + PAGE_SIZE);
      const { gen, res, errs } = await render(page, group, dir);
      const rules = {};
      (res['@rules'] || []).forEach((r) => { rules[r[0]] = r[1]; });
      gen.forEach(({ cs, g }) => {
        const k = cs.type + '/' + cs.look;
        report(k + '/css/' + dir, [checks.cssComplete(g.css, rules[k], checks.countTopLevel(g.css))]);
        const normal = res[idOf(cs.comps[0].c)];
        cs.comps.forEach(({ st, c }) => {
          const o = res[idOf(c)], list = [];
          if (st === 'DC' && NO_DC_TYPES.indexOf(cs.type) >= 0) { naCount++; return console.log('NA ' + k + '/DC/' + dir + ' APEX uses only the disabled attribute'); }
          if (errs[idOf(c)]) return report(k + '/' + st + '/' + dir, [{ ok: false, detail: 'state not applied: ' + errs[idOf(c)] }]);
          if (o && o.noItemEl) return report(k + '/' + st + '/' + dir, [{ ok: false, detail: 'state not applied: no element with the item id for apex_disabled' }]);
          if (!o || o.missing) return report(k + '/' + st + '/' + dir, [{ ok: false, detail: 'component not rendered' }]);
          o.boxes.forEach((b) => { const r = checks.noOverflow(b, o.wrap); if (!r.ok) list.push(r); });
          if (!list.length) list.push({ ok: true, detail: 'inside region' });
          if (cs.type === 'date' && st === 'RO') list.push(o.prev || o.next ? { ok: false, detail: 'read-only date should render no step arrows' } : { ok: true, detail: 'read-only date has no step arrows (as APEX)' });
          else if (cs.type === 'date') list.push(o.prev && o.next && o.input ? checks.arrowCentred(o.prev, o.input, o.next) : { ok: false, detail: 'date step arrows missing (prev/next/input not all found)' });
          if (st === 'R' && o.markerNotDrawn) list.push({ ok: true, detail: 'NA marker: host theme draws no required marker for this markup' });
          else if (st === 'R') list.push(o.marker ? (o.prev ? checks.markerClear(o.marker, o.prev) : { ok: true, detail: 'marker present, no arrows to clear' }) : { ok: false, detail: 'required marker missing' });
          if (st === 'D' || st === 'DC') {
            if (!o.surface || !normal || !normal.surface) { list.push({ ok: false, detail: 'no styled surface element found to check' }); }
            else {
            const look = V.values(V.get(cs.type, cs.look), c.values) || {};
            const hasDis = (look.disabledOpacity !== '' && look.disabledOpacity != null) || (look.disabledBg !== '' && look.disabledBg != null);
            // types without disabled settings (display only) have nothing to check
            list.push(hasDis ? checks.disabledStyled(normal.surface, o.surface, look, (res['@bg'] || {})[look.disabledBg]) : { ok: true, detail: 'type has no disabled styling' });
            }
          }
          if (st === 'RO' && RO_TYPES.includes(cs.type)) {
            if (!o.surface) list.push({ ok: false, detail: 'no styled surface element found to check' });
            else list.push(o.surface.backgroundColor === rgbOf(RO_BG) && o.surface.color === rgbOf(RO_TEXT) ? { ok: true, detail: 'read-only background and text applied' } : { ok: false, detail: 'read-only style not applied: bg ' + o.surface.backgroundColor + ', colour ' + o.surface.color });
          }
          report(k + '/' + st + '/' + dir, list);
        });
      });
    }
  }
  await browser.close();
  console.log((fails ? 'FAIL' : 'OK') + ' ' + fails + ' of ' + total + ' checked cases failed (' + naCount + ' NA)');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

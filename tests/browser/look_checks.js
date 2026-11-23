/* Pure check functions for the look sweep (tests/browser/look_sweep.js). No browser code here.
   Each returns { ok: boolean, detail: string }. Rects are { top, left, right, bottom, width, height }. */
function cy(r) { return r.top + r.height / 2; }

function arrowCentred(prevRect, inputRect, nextRect, tol) {
  tol = tol == null ? 1 : tol;
  const c = [cy(prevRect), cy(inputRect), cy(nextRect)];
  const spread = Math.max.apply(null, c) - Math.min.apply(null, c);
  return { ok: spread <= tol, detail: 'centres ' + c.map((n) => Math.round(n * 10) / 10).join('/') + ' (tolerance ' + tol + ')' };
}

// The look's disabled values must show up exactly: computed opacity equals disabledOpacity and computed
// background-color equals disabledBg. expectedBg is disabledBg normalised by the browser (rgb(...)); when
// omitted the raw value is compared. A look that sets neither value falls back to a plain 'differs' check.
function disabledStyled(normalStyle, disabledStyle, look, expectedBg) {
  look = look || {};
  const has = (v) => v !== '' && v != null;
  const problems = [];
  if (has(look.disabledOpacity)) {
    const want = parseFloat(look.disabledOpacity), got = parseFloat(disabledStyle.opacity);
    if (!(Math.abs(want - got) < 0.005)) problems.push('opacity ' + disabledStyle.opacity + ' expected ' + look.disabledOpacity);
  }
  if (has(look.disabledBg)) {
    const want = String(has(expectedBg) ? expectedBg : look.disabledBg).trim().toLowerCase();
    const got = String(disabledStyle.backgroundColor).trim().toLowerCase();
    if (want !== got) problems.push('background ' + disabledStyle.backgroundColor + ' expected ' + want);
  }
  if (has(look.disabledOpacity) || has(look.disabledBg)) {
    return { ok: problems.length === 0, detail: problems.length ? problems.join('; ') : 'disabled values applied' };
  }
  const diff = ['opacity', 'backgroundColor', 'color'].filter((k) => normalStyle[k] !== disabledStyle[k]);
  return { ok: diff.length > 0, detail: diff.length ? 'differs in ' + diff.join(', ') : 'disabled looks the same as normal' };
}

// Touching edges count as clear. A zero-size rect cannot be judged, so it fails.
function markerClear(markerRect, prevRect) {
  if (!(markerRect.width > 0) || !(markerRect.height > 0)) return { ok: false, detail: 'unmeasurable required marker (zero size)' };
  const overlap = markerRect.left < prevRect.right && markerRect.right > prevRect.left &&
    markerRect.top < prevRect.bottom && markerRect.bottom > prevRect.top;
  return { ok: !overlap, detail: overlap ? 'required marker overlaps the previous button' : 'marker clear of the previous button' };
}

function noOverflow(childRect, parentRect, tol) {
  tol = tol == null ? 1 : tol;
  const r = childRect.right - parentRect.right, l = parentRect.left - childRect.left;
  const ok = r <= tol && l <= tol;
  return { ok, detail: ok ? 'inside parent' : 'overflows by ' + Math.round(Math.max(r, l) * 10) / 10 + 'px (' + (r > l ? 'right' : 'left') + ')' };
}

function cssComplete(cssText, parsedRuleCount, expectedTopLevelCount) {
  const ok = parsedRuleCount === expectedTopLevelCount;
  return { ok, detail: ok ? parsedRuleCount + ' rules parsed' : 'browser parsed ' + parsedRuleCount + ' of ' + expectedTopLevelCount + ' rules' };
}

// Counts top-level rules in CSS text: blocks closing at depth 0 and top-level ';' statements (@import, @charset).
// Strings and comments are skipped; stray '}' is ignored (depth never goes below 0).
function countTopLevel(cssText) {
  let depth = 0, n = 0, str = null, pending = false;
  const s = String(cssText);
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (str) { if (ch === '\\') i++; else if (ch === str) str = null; continue; }
    if (ch === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i + 2); i = e < 0 ? s.length : e + 1; continue; }
    if (ch === '"' || ch === "'") { str = ch; if (depth === 0) pending = true; continue; }
    if (ch === '{') { depth++; if (depth === 1) pending = true; }
    else if (ch === '}') { if (depth > 0) { depth--; if (depth === 0) { n++; pending = false; } } }
    else if (ch === ';') { if (depth === 0 && pending) { n++; } if (depth === 0) pending = false; }
    else if (depth === 0 && !/\s/.test(ch)) pending = true;
  }
  return n;
}

module.exports = { arrowCentred, disabledStyled, markerClear, noOverflow, cssComplete, countTopLevel };

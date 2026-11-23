/* APEX Visual Designer — Flutter page code generator.
   generate(design) turns the chosen variants and parameter values into the CSS and JS
   blocks for one page; merge(existing, block) places a block between the vd-flutter
   markers in the page's own CSS or JS without touching anything else. */
(function () {
  window.VD = window.VD || {};
  var V = window.VD.flutterVariants;
  var START = '/* vd-flutter:start */', END = '/* vd-flutter:end */';

  var BASE_CSS =
    '/* vd-flutter base */\n' +
    '@keyframes vd-fl-ripple { to { transform: scale(4); opacity: 0; } }\n' +
    '.vd-fl-ripple { position: absolute; border-radius: 50%; pointer-events: none; background: currentColor; opacity: .25; transform: scale(0); animation: vd-fl-ripple .5s ease-out; }\n' +
    '@media (prefers-reduced-motion: reduce) { .vd-fl-ripple { display: none; } }\n';

  function esc(id) { return String(id).replace(/[^A-Za-z0-9_-]/g, function (c) { return '\\' + c; }); }

  function selectorFor(c) {
    if (c.kind === 'item') return c.name ? '#' + esc(c.name) + '_CONTAINER' : null;
    return c.staticId ? '#' + esc(c.staticId) : null;
  }

  function rippleJs(targets) {
    return '(function () {\n' +
      '  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;\n' +
      '  var targets = ' + JSON.stringify(targets.join(', ')) + ';\n' +
      '  document.addEventListener("pointerdown", function (e) {\n' +
      '    var el = e.target.closest && e.target.closest(targets);\n' +
      '    if (!el || el.disabled) return;\n' +
      '    var r = el.getBoundingClientRect(), d = Math.max(r.width, r.height), s = document.createElement("span");\n' +
      '    s.className = "vd-fl-ripple";\n' +
      '    s.style.width = s.style.height = d + "px";\n' +
      '    s.style.left = (e.clientX - r.left - d / 2) + "px";\n' +
      '    s.style.top = (e.clientY - r.top - d / 2) + "px";\n' +
      '    el.appendChild(s);\n' +
      '    s.addEventListener("animationend", function () { s.remove(); });\n' +
      '  });\n' +
      '})();\n';
  }

  // Date pickers with "Previous and next day arrows": a button on each side of the picker moves
  // the date one day. Running it again (the editor preview does) removes the arrows of items no
  // longer listed and adds the missing ones, so it never doubles them.
  // Every declaration is !important: page and app styles for plain buttons (gap, padding, borders,
  // hover transforms) would otherwise push the glyph off centre or flip it. The look's own rules
  // are more specific, so they still win. The button size comes from --vd-fl-step (the look sets it).
  // A required floating-label item draws a corner mark at the field's start; the prev button now
  // stands there, so the mark moves past it to the field's own corner.
  var STEP_CSS = '/* vd-flutter date arrows */\n' + important(
    '.vd-fl-stepper { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 4px; }\n' +
    '.vd-fl-stepper > * { grid-row: 1; }\n' +
    '.vd-fl-stepper > .vd-fl-step-prev { grid-column: 1; }\n' +
    '.vd-fl-stepper > a-date-picker, .vd-fl-stepper > .apex-item-datepicker { grid-column: 2; position: relative; min-width: 0; width: 100%; }\n' +
    '.vd-fl-stepper > .vd-fl-step-next { grid-column: 3; }\n' +
    '.vd-fl-step { flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 0; inline-size: var(--vd-fl-step, 32px); block-size: var(--vd-fl-step, 32px); min-inline-size: 0; padding: 0; margin: 0; border: 0; border-radius: 999px; background: transparent; box-shadow: none; color: inherit; cursor: pointer; font-family: inherit; font-size: 20px; line-height: 1; transform: none; }\n' +
    '.vd-fl-step:hover { background: color-mix(in srgb, currentColor 12%, transparent); }\n' +
    '.vd-fl-step:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }\n' +
    '[dir="rtl"] .vd-fl-step { transform: scaleX(-1); }\n' +
    '.t-Form-inputContainer:has(> .vd-fl-stepper) > .t-Form-itemRequired-marker::before { inset-inline-start: calc(var(--vd-fl-step, 32px) + 4px); }\n');
  function stepJs(names) {
    return '(function () {\n' +
      '  var names = ' + JSON.stringify(names) + ', A = window.apex;\n' +
      '  function pad(n) { return (n < 10 ? "0" : "") + n; }\n' +
      '  function fmt(host) { return host.getAttribute("format") || (A && A.locale && A.locale.getDateFormat && A.locale.getDateFormat()) || "YYYY-MM-DD"; }\n' +
      '  function shift(name, host, input, days) {\n' +
      '    var f = fmt(host), d = null, v;\n' +
      '    if (A && A.date && A.date.parse && input.value) { try { d = A.date.parse(input.value, f); } catch (e) { d = null; } }\n' +
      '    if (!d && /^\d{4}-\d{2}-\d{2}/.test(input.value)) { var p = input.value.split("-"); d = new Date(+p[0], p[1] - 1, +p[2].slice(0, 2)); }\n' +
      '    if (!d || isNaN(d)) d = new Date();\n' +
      '    d.setDate(d.getDate() + days);\n' +
      '    v = A && A.date && A.date.format ? A.date.format(d, f) : d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());\n' +
      '    if (A && A.item && A.item(name).node) A.item(name).setValue(v);\n' +
      '    else { input.value = v; input.dispatchEvent(new Event("change", { bubbles: true })); }\n' +
      '  }\n' +
      '  function button(label, glyph, days, name, host, input) {\n' +
      '    var b = document.createElement("button");\n' +
      '    b.type = "button"; b.className = "vd-fl-step vd-fl-step-" + (days < 0 ? "prev" : "next"); b.textContent = glyph;\n' +
      '    b.setAttribute("aria-label", label); b.title = label;\n' +
      '    b.addEventListener("click", function () { if (!input.disabled && !input.readOnly) shift(name, host, input, days); });\n' +
      '    return b;\n' +
      '  }\n' +
      '  document.querySelectorAll(".vd-fl-stepper").forEach(function (w) {\n' +
      '    if (names.indexOf(w.getAttribute("data-vd-item")) >= 0) return;\n' +
      '    w.querySelectorAll(".vd-fl-step").forEach(function (b) { b.remove(); });\n' +
      '    w.classList.remove("vd-fl-stepper"); w.removeAttribute("data-vd-item");\n' +
      '  });\n' +
      '  names.forEach(function (name) {\n' +
      '    var c = document.getElementById(name + "_CONTAINER");\n' +
      '    var host = c && c.querySelector("a-date-picker, .apex-item-datepicker");\n' +
      '    var input = host && (host.tagName === "INPUT" ? host : host.querySelector("input"));\n' +
      '    if (!input || !host.parentNode || host.parentNode.classList.contains("vd-fl-stepper")) return;\n' +
      '    var w = host.parentNode;\n' +
      '    w.classList.add("vd-fl-stepper"); w.setAttribute("data-vd-item", name);\n' +
      '    w.insertBefore(button("Previous day", "\u2039", -1, name, host, input), host);\n' +
      '    w.insertBefore(button("Next day", "\u203A", 1, name, host, input), host.nextSibling);\n' +
      '  });\n' +
      '})();\n';
  }

  // Adds one Google Fonts stylesheet link for the fonts the design uses.
  function fontJs(families) {
    var href = 'https://fonts.googleapis.com/css2?' + families.map(function (f) { return 'family=' + f + ':wght@300..700'; }).join('&') + '&display=swap';
    return '(function () {\n' +
      '  if (document.getElementById("vd-fl-fonts")) return;\n' +
      '  var l = document.createElement("link");\n' +
      '  l.id = "vd-fl-fonts"; l.rel = "stylesheet"; l.href = ' + JSON.stringify(href) + ';\n' +
      '  document.head.appendChild(l);\n' +
      '})();\n';
  }

  // Marks every declaration !important. The rules are already scoped to one component's id,
  // so this only makes the chosen design win over theme rules (Theme Roller, utility classes,
  // more specific theme selectors) without reaching any other element.
  function important(css) {
    return css.replace(/\{([^{}]*)\}/g, function (m, body) {
      var decls = body.split(';').map(function (d) { return d.trim(); }).filter(Boolean).map(function (d) {
        return /!important$/.test(d) ? d : d + ' !important';
      });
      return '{ ' + decls.join('; ') + '; }';
    });
  }

  // Where the plug-in's ECharts file lives, from the designer page's own URL (same folder).
  function echartsUrl(base) { return new URL('lib/echarts/echarts.min.js', base).href; }

  // Tells the chart runtime where to load ECharts from. Only the plug-in's own file, never a CDN.
  function echartsJs(url) {
    return 'window.VD = window.VD || {}; VD.chart = VD.chart || {}; VD.chart.echartsUrl = ' + JSON.stringify(url) + ';\n';
  }

  // A chart the Chart Designer configured: has a config and a Static ID to apply it to.
  function chartOf(c) { return c.chart && typeof c.chart === 'object' && c.staticId ? c.chart : null; }
  function needsChartRuntime(design) { return (design.components || []).some(chartOf); }

  // JSON that is safe inside a page script: no "</script>" can close it early.
  function scriptJson(v) { return JSON.stringify(v).replace(/</g, '\\u003c'); }

  var CSS_COLOR = /^(#[0-9a-f]{3,8}|rgba?\([\d.,%\s]+\)|transparent)$/i;
  function px(v, max) { return typeof v === 'number' && isFinite(v) && v >= 0 && v <= max ? v + 'px' : null; }
  // The region frame (Chart Designer global properties marked css): the same for both engines.
  function chartFrameCss(sel, g) {
    if (!g) return '';
    var d = [];
    if (CSS_COLOR.test(g.background || '')) d.push('background: ' + g.background);
    if (CSS_COLOR.test(g.border || '') || px(g.borderWidth, 10)) {
      d.push('border: ' + (px(g.borderWidth, 10) || '1px') + ' solid ' + (CSS_COLOR.test(g.border || '') ? g.border : 'currentColor'));
    }
    if (px(g.radius, 40)) d.push('border-radius: ' + px(g.radius, 40), 'overflow: hidden');
    if (px(g.padding, 60)) d.push('padding: ' + px(g.padding, 60));
    if (typeof g.fontFamily === 'string' && g.fontFamily.trim() && g.fontFamily.length <= 120) {
      d.push('font-family: ' + g.fontFamily.replace(/[;{}<>\\]/g, ''));
    }
    return d.length ? sel + ' { ' + d.join('; ') + '; }\n' : '';
  }

  // A design's rules are generated once for TOKEN, then TOKEN becomes the component's selector or,
  // for several components, one ":is(#A, #B)" list: same specificity as an id, and each rule names
  // the group once instead of repeating every selector in the rule head per component.
  var TOKEN = '#vd-shared-sel';
  function groupOf(sels) { return sels.length === 1 ? sels[0] : ':is(' + sels.join(', ') + ')'; }
  function shared(css, sels) {
    if (sels.length === 1) return css.split(TOKEN).join(sels[0]);
    var group = groupOf(sels);
    // "body T a, body T b" becomes "body G :is(a, b)": the group list once per rule.
    return css.replace(/([^{};/]+)\{/g, function (m, head) {
      var parts = head.trim().split(/\s*,\s*/), lead = 'body ' + TOKEN + ' ';
      if (parts.length < 2 || !parts.every(function (p) { return p.indexOf(lead) === 0 && p.indexOf(TOKEN, lead.length) < 0 && p.indexOf('::') < 0; })) return m;
      var rest = parts.map(function (p) { return p.slice(lead.length); }), joint = jointOf(rest);
      if (!rest.every(function (r) { return r.length > joint.length; })) joint = '';
      return head.match(/^\s*/)[0] + 'body ' + group + ' ' + (joint ? ':is(' + joint + ':is(' + rest.map(function (r) { return r.slice(joint.length); }).join(', ') + '))' : ':is(' + rest.join(', ') + ')') + ' {';
    }).split(TOKEN).join(group);
  }

  // Splits a selector list at its top-level commas (not the ones inside :is() or quotes).
  function splitList(head) {
    var parts = [], depth = 0, q = '', start = 0;
    for (var i = 0; i < head.length; i++) {
      var ch = head[i];
      if (q) { if (ch === '\\') i++; else if (ch === q) q = ''; continue; }
      if (ch === '"' || ch === "'") q = ch;
      else if (ch === '\\') i++;
      else if (ch === '(' || ch === '[') depth++;
      else if (ch === ')' || ch === ']') depth--;
      else if (ch === ',' && !depth) { parts.push(head.slice(start, i).trim()); start = i + 1; }
    }
    parts.push(head.slice(start).trim());
    return parts;
  }

  // The index just past the block that opens at css[open] ('{'), skipping quoted text.
  function blockEnd(css, open) {
    var depth = 0, q = '';
    for (var i = open; i < css.length; i++) {
      var ch = css[i];
      if (q) { if (ch === '\\') i++; else if (ch === q) q = ''; continue; }
      if (ch === '"' || ch === "'") q = ch;
      else if (ch === '{') depth++;
      else if (ch === '}' && --depth === 0) return i + 1;
    }
    return css.length;
  }

  // The longest common start of all parts that ends with a space outside brackets and quotes, or ''.
  function jointOf(parts) {
    var n = 0, first = parts[0];
    if (parts.some(function (p) { return p.indexOf('\\') >= 0; })) return '';
    while (n < first.length && parts.every(function (p) { return p[n] === first[n]; })) n++;
    var cut = 0, depth = 0, q = '';
    for (var i = 0; i < n; i++) {
      var ch = first[i];
      if (q) { if (ch === '\\') i++; else if (ch === q) q = ''; continue; }
      if (ch === '"' || ch === "'") q = ch;
      else if (ch === '\\') i++;
      else if (ch === '(' || ch === '[') depth++;
      else if (ch === ')' || ch === ']') depth--;
      else if (!depth && /\s/.test(ch) && !/\s/.test(first[i + 1] || '')) cut = i + 1;
    }
    // A remainder that starts with a combinator would not stand alone inside :is().
    if (parts.some(function (p) { return /^[>+~]/.test(p.slice(cut).trim()); })) return '';
    return first.slice(0, cut);
  }

  // The index of the first whitespace outside brackets and quotes in s.
  function firstTopSpace(s) {
    var depth = 0, q = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (q) { if (ch === '\\') i++; else if (ch === q) q = ''; continue; }
      if (ch === '"' || ch === "'") q = ch;
      else if (ch === '\\') i++;
      else if (ch === '(' || ch === '[') depth++;
      else if (ch === ')' || ch === ']') depth--;
      else if (!depth && /\s/.test(ch)) return i;
    }
    return s.length;
  }

  // The nested selector for a rule head whose parts all start with lead, or null.
  // "body S a, body S b" gives "& :is(a, b)"; "body S:focus-within a" gives "&:focus-within a".
  function relative(head, lead) {
    var rest = [];
    var parts = splitList(head);
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].indexOf(lead) !== 0) return null;
      var r = parts[i].slice(lead.length);
      // The id must end where lead ends: "#A_CONTAINER2" is another component.
      if (r && !/^[\s:.\[]/.test(r)) return null;
      rest.push(r);
    }
    if (rest.length > 1) {
      // Parts that only differ after the same joint (" ", ":focus-within ", " .apex_disabled ") share
      // one :is(). The joint is their longest common start that ends at a top-level space, so
      // "J :is(a, b)" has the specificity of "J a, J b" and keeps the joint inside the component.
      var joint = jointOf(rest);
      if (joint && rest.every(function (r) { return r.length > joint.length && r.indexOf('::') < 0; })) {
        // The joint's first compound (":focus-within" or none) stays on the component; the rest of it
        // goes inside an outer :is() so it can still match the component or an ancestor, as before
        // factoring: "& :is(.apex_disabled :is(a, b))" matches like "& :is(.apex_disabled a, .apex_disabled b)".
        var ws = firstTopSpace(joint), m = [joint, joint.slice(0, ws), joint.slice(ws).replace(/^\s+/, '')], tail = m[2].replace(/\s+$/, ' ');
        var list = ':is(' + rest.map(function (r) { return r.slice(joint.length); }).join(', ') + ')';
        return '&' + m[1] + ' ' + (tail ? ':is(' + tail + list + ')' : list);
      }
    }
    return rest.map(function (r) { return '&' + r.replace(/^\s+/, ' '); }).join(', ');
  }

  // The plain rules a design starts with, as { text, end }: up to the first comment, at-rule, nested
  // block or rule that reads a design variable (only that design's components set it).
  function leadingRules(css) {
    var list = [], i = 0;
    while (i < css.length) {
      i += /^\s*/.exec(css.slice(i))[0].length;
      var open = css.indexOf('{', i);
      if (i >= css.length || open < 0 || css.charAt(i) === '@' || css.indexOf('/*', i) === i) break;
      var end = blockEnd(css, open), text = css.slice(i, end);
      if (text.slice(text.indexOf('{') + 1, -1).indexOf('{') >= 0 || text.indexOf('var(--vd-') >= 0 || text.indexOf('/*') >= 0) break;
      list.push({ text: text.trim(), end: end });
      i = end;
    }
    return list;
  }
  function commonRules(a, b) {
    var n = 0;
    while (n < a.length && n < b.length && a[n].text === b[n].text) n++;
    return a.slice(0, n);
  }

  // Writes a design's rules under its component selector once, with CSS nesting:
  // "body S a, body S b { … }" becomes "body S { & :is(a, b) { … } }". The page import takes at
  // most 32,700 characters of CSS, and the selector repeated in every part of every rule was most of
  // it. Only consecutive rules are nested together, so the order of the rules stays the same; at-rules,
  // comments and rules for other selectors are written as they are.
  function nest(css, sel) {
    var lead = 'body ' + sel, out = '', run = '', i = 0;
    function flush() { if (run) out += lead + ' {\n' + run + '}\n'; run = ''; }
    while (i < css.length) {
      var ws = /^\s*/.exec(css.slice(i))[0];
      if (ws) { if (!run) out += ws; i += ws.length; continue; }
      if (css.indexOf('/*', i) === i) {
        var c = css.indexOf('*/', i); c = c < 0 ? css.length : c + 2;
        flush(); out += css.slice(i, c) + '\n'; i = c; continue;
      }
      var open = css.indexOf('{', i);
      if (open < 0) { flush(); out += css.slice(i); break; }
      var end = blockEnd(css, open), head = css.slice(i, open).trim(), body = css.slice(open, end);
      var rel = head.charAt(0) === '@' || body.slice(1, -1).indexOf('{') >= 0 ? null : relative(head, lead);
      if (rel) run += '  ' + rel + ' ' + body + '\n';
      else { flush(); out += css.slice(i, end) + '\n'; }
      i = end;
    }
    flush();
    return out;
  }

  // A design's rules with every setting read from a CSS variable, or null when that cannot be done.
  // The rules are only used for a set of values when putting those values back into the variables
  // gives exactly the CSS the design writes for them, so a design that computes with a setting
  // (a size times two) or branches on one simply keeps its own copy per component.
  var UNIT = /var\((--vd-[A-Za-z0-9_-]+)\)(px|%|ms|s|deg|rem|em)(?![A-Za-z0-9%])/g;
  function varDesign(type, variant, sample) {
    var prefix = '--vd-' + String(type).replace(/[^A-Za-z0-9_-]/g, '') + '-' + String(variant.id).replace(/[^A-Za-z0-9_-]/g, '') + '-';
    var keys = Object.keys(sample).filter(function (k) { return /^[A-Za-z0-9_-]+$/.test(k) && sample[k] !== '' && sample[k] != null; });
    // A setting used as a lookup key or in arithmetic cannot be a variable: it keeps its value.
    function attempt(vars) {
      var ph = {};
      Object.keys(sample).forEach(function (k) { ph[k] = vars.indexOf(k) < 0 ? sample[k] : 'var(' + prefix + k + ')'; });
      try { var r = variant.css(TOKEN, ph); } catch (e) { return null; }
      return typeof r === 'string' && !/NaN|undefined|\[object/.test(r) ? r : null;
    }
    keys = keys.filter(function (k) { var r = attempt([k]); return r && r.indexOf('var(' + prefix + k + ')') >= 0; });
    var raw = attempt(keys);
    if (!raw) return null;
    var css = raw.replace(UNIT, 'calc(var($1) * 1$2)');
    var used = keys.filter(function (k) { return css.indexOf('var(' + prefix + k + ')') >= 0; });
    if (!used.length) return null;
    function ok(x) { return (typeof x === 'number' && isFinite(x)) || (typeof x === 'string' && !/[;{}<>\\]/.test(x)); }
    // Puts values back into the variables, except the settings named in keep.
    function expand(vals, keep) {
      return css.replace(/calc\(var\((--vd-[A-Za-z0-9_-]+)\) \* 1(px|%|ms|s|deg|rem|em)\)|var\((--vd-[A-Za-z0-9_-]+)\)/g, function (m, n1, u, n2) {
        var k = (n1 || n2).slice(prefix.length);
        if (keep && keep.indexOf(k) >= 0) return m;
        return n1 ? String(vals[k]) + u : String(vals[k]);
      });
    }
    return {
      matches: function (vals) {
        if (!used.every(function (k) { return ok(vals[k]); })) return false;
        var direct;
        try { direct = variant.css(TOKEN, vals); } catch (e) { return false; }
        return expand(vals) === direct;
      },
      // Rules for these value sets: a setting that is the same in all of them is written as is,
      // only the ones that differ stay variables, set per component by decls.
      build: function (list) {
        var vary = used.filter(function (k) { return list.some(function (x) { return String(x[k]) !== String(list[0][k]); }); });
        return {
          css: expand(list[0], vary),
          decls: function (vals) { return vary.map(function (k) { return prefix + k + ': ' + vals[k]; }).join('; '); }
        };
      }
    };
  }

  function generate(design, opts) {
    opts = opts || {};
    var css = '', ripple = [], steps = [], fonts = [], charts = '', echarts = false, applies = '', frames = '', groups = {}, order = [];
    (design.components || []).forEach(function (c) {
      var cfg = chartOf(c);
      if (cfg && opts.chartRuntimeUrls && opts.chartRuntimeUrls.length) {
        if (cfg.engine === 'echarts') echarts = true;
        frames += important(chartFrameCss(selectorFor(c), cfg.global));
        applies += 'VD.chart.apply(' + JSON.stringify(c.staticId) + ', ' + scriptJson(cfg) + ');\n';
        return;
      }
      if (c.chart && c.chart.engine === 'echarts') echarts = true;
      if (!c.variant) return;
      var type = V.typeOf(c), variant = type && V.get(type, c.variant), sel = selectorFor(c);
      if (!variant || !sel) return;
      var vals = V.values(variant, c.values);
      var gk = type + '|' + c.variant + '|' + JSON.stringify(vals);
      if (!groups[gk]) { groups[gk] = { type: type, variant: variant, vals: vals, sels: [], names: [], item: true }; order.push(gk); }
      groups[gk].item = groups[gk].item && c.kind === 'item';
      groups[gk].sels.push(sel);
      groups[gk].names.push((c.name || c.staticId).replace(/\*\//g, ''));
      var font = V.googleFont(vals.fontFamily || variant.font);
      if (font && fonts.indexOf(font) < 0) fonts.push(font);
      if (variant.js) charts += variant.js(sel, vals, c);
      if (variant.needsJs && vals.ripple !== 'off') ripple.push(type === 'button' ? sel : sel + ' .apex-item-option label');
      if (type === 'date' && vals.stepArrows === 'on' && c.name) steps.push(c.name);
    });
    // Components with the same design and settings share one block of rules: the page import takes
    // at most 32,700 characters of CSS, and one copy per component runs out on a busy form.
    // Components with the same design but different settings share one block too: the rules are
    // written once with CSS variables, and each component only sets its own variable values.
    var byDesign = {}, designOrder = [];
    order.forEach(function (gk) {
      var g = groups[gk], dk = g.type + '|' + g.variant.id;
      if (!byDesign[dk]) { byDesign[dk] = []; designOrder.push(dk); }
      byDesign[dk].push(gk);
    });
    var done = {}, blocks = [];
    designOrder.forEach(function (dk) {
      var rest = byDesign[dk];
      while (rest.length > 1) {
        var first = groups[rest[0]], v = varDesign(first.type, first.variant, first.vals);
        var fits = v ? rest.filter(function (gk) { return v.matches(groups[gk].vals); }) : [];
        rest = rest.slice(1).filter(function (gk) { return fits.indexOf(gk) < 0; });
        if (fits.length > 1) emit(first, v, fits);
      }
    });
    function emit(first, v, fits) {
      var sels = [], names = [], sets = '';
      var b = v.build(fits.map(function (gk) { return groups[gk].vals; }));
      var item = true;
      fits.forEach(function (gk) {
        var g = groups[gk];
        sels = sels.concat(g.sels); names = names.concat(g.names); item = item && g.item;
        sets += g.sels.join(', ') + ' { ' + b.decls(g.vals) + '; }\n';
        done[gk] = true;
      });
      blocks.push({ title: first.type + ' ' + first.variant.label, sels: sels, names: names, sets: sets, css: b.css, item: item });
    }
    order.forEach(function (gk) {
      if (done[gk]) return;
      var g = groups[gk];
      blocks.push({ title: g.type + ' ' + g.variant.label, sels: g.sels, names: g.names, sets: '', css: g.variant.css(TOKEN, g.vals), item: g.item });
    });
    // Consecutive item blocks that start with the same rules (the field base every input design
    // writes first) write those rules once for all their components. Items never hold one another,
    // so a moved rule still reaches only its own components, and still before their other rules.
    for (var bi = 0; bi < blocks.length;) {
      var run = [blocks[bi]], head = leadingRules(blocks[bi].css);
      for (var bj = bi + 1; blocks[bi].item && bj < blocks.length && blocks[bj].item; bj++) {
        var h = commonRules(head, leadingRules(blocks[bj].css));
        if (!h.length) break;
        head = h; run.push(blocks[bj]);
      }
      if (run.length > 1) {
        var all = [], names = [];
        run.forEach(function (b) { all = all.concat(b.sels); names = names.concat(b.names); });
        css += '/* shared: ' + names.join(', ') + ' */\n' +
          nest(important(shared(head.map(function (r) { return r.text; }).join('\n') + '\n', all)), groupOf(all));
      }
      run.forEach(function (b) {
        var rest = run.length > 1 ? b.css.slice(leadingRules(b.css)[head.length - 1].end) : b.css;
        css += '/* ' + b.title + ': ' + b.names.join(', ') + ' */\n' + nest(important(b.sets + shared(rest, b.sels)), groupOf(b.sels));
      });
      bi += run.length;
    }
    // The chart runtime is loaded from the plug-in files, never pasted into the page: the page
    // import takes at most 32,767 characters of page JavaScript.
    var runtime = applies ? [
      '(function () {',
      '  function run() {',
      applies.replace(/\n$/, '').replace(/^/gm, '    '),
      '  }',
      '  if (window.VD && VD.chart && VD.chart.apply) { run(); return; }',
      '  var urls = ' + scriptJson(opts.chartRuntimeUrls) + ', i = 0;',
      '  (function next() {',
      '    if (i >= urls.length) { run(); return; }',
      "    var s = document.createElement('script');",
      '    s.src = urls[i++];',
      '    s.onload = next;',
      "    s.onerror = function () { console.error('Chart Designer: cannot load ' + s.src); };",
      '    document.head.appendChild(s);',
      '  })();',
      '})();', ''].join('\n') : '';
    var url = echarts && opts.echartsUrl ? echartsJs(opts.echartsUrl) : '';
    var step = steps.length ? stepJs(steps) : '';
    var js = (ripple.length ? rippleJs(ripple) : '') + (fonts.length ? fontJs(fonts) : '') + step + url + charts + runtime;
    return { css: (css ? BASE_CSS + (steps.length ? STEP_CSS : '') + css : '') + frames, js: css || applies ? js : url, stepJs: step };
  }

  // Measured on APEX 26.2: page JavaScript (a CLOB) renders at 32,767 characters. Inline CSS is written
  // into a 32,767-character buffer with a 49-character <style nonce="..."> wrapper, so at most 32,718
  // render and 32,719 fails with ORA-06502. The CSS limit keeps an 18-character margin.
  var CSS_LIMIT = 32700, JS_LIMIT = 32767;
  function n(x) { return String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  // '' when the merged page CSS and JavaScript fit the import, else a message with the sizes.
  function sizeError(css, js) {
    var over = [['CSS', (css || '').length, CSS_LIMIT], ['JavaScript', (js || '').length, JS_LIMIT]].filter(function (x) { return x[1] > x[2]; });
    if (!over.length) return '';
    return 'Not saved: the page ' + over.map(function (x) { return x[0] + ' would be ' + n(x[1]) + ' characters (the most is ' + n(x[2]) + ')'; }).join(' and the page ') +
      '. Design fewer components on this page, or move repeated designs into the theme as presets.';
  }

  // The fuller of the page CSS and JavaScript, by fraction of its own limit: { name, used, limit, level }.
  // level: 'ok', 'warn' from 80% of that limit, 'over' above it.
  function sizeInfo(css, js) {
    var a = { name: 'CSS', used: (css || '').length, limit: CSS_LIMIT }, b = { name: 'JS', used: (js || '').length, limit: JS_LIMIT };
    var w = b.used / b.limit > a.used / a.limit ? b : a;
    return { name: w.name, used: w.used, limit: w.limit, level: w.used > w.limit ? 'over' : w.used >= w.limit * 0.8 ? 'warn' : 'ok' };
  }

  function count(text, s) { return text.split(s).length - 1; }

  function merge(existing, block) {
    var text = existing || '';
    var starts = count(text, START), ends = count(text, END);
    if (starts > 1 || ends > 1) return { error: 'The page code has the designer markers more than once. Fix it in Page Designer first.' };
    if (starts !== ends || (starts && text.indexOf(START) > text.indexOf(END))) {
      return { error: 'The page code has a broken designer block (a start or end marker is missing). Fix it in Page Designer first.' };
    }
    var wrapped = block ? START + '\n' + block.replace(/\s+$/, '') + '\n' + END : '';
    if (!starts) {
      if (!wrapped) return { text: text };
      return { text: text ? text.replace(/\s+$/, '') + '\n' + wrapped : wrapped };
    }
    var a = text.indexOf(START), b = text.indexOf(END) + END.length;
    if (wrapped) return { text: text.slice(0, a) + wrapped + text.slice(b) };
    // Remove the block and the line break that joined it to its neighbours.
    if (a > 0 && text[a - 1] === '\n') a -= 1;
    else if (text[b] === '\n') b += 1;
    return { text: text.slice(0, a) + text.slice(b) };
  }

  window.VD.flutterCodegen = { generate: generate, echartsUrl: echartsUrl, needsChartRuntime: needsChartRuntime, selectorFor: selectorFor, merge: merge, sizeError: sizeError, sizeInfo: sizeInfo, CSS_LIMIT: CSS_LIMIT, JS_LIMIT: JS_LIMIT, START: START, END: END,
    important: important, rippleJs: rippleJs, stepJs: stepJs, fontJs: fontJs, BASE_CSS: BASE_CSS };
})();

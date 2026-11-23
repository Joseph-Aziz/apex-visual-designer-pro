# Release test plan

Purpose: check every component type and designer feature before a release. Fill the Result column with PASS, FAIL, FIXED or N/A (give the reason in Notes) and copy the filled table to `docs/release-results/<version>.md`.

Where:
- Real APEX: app 139, page 19, on the user's instance. The designer runs on page 18 of app 139. Change no page other than page 19.
- Automated sweep (every type x look x state, LTR and RTL, with the captured app 139 stylesheets): `node tests/browser/look_sweep.js`. It prints PASS or FAIL per case and exits 1 on any FAIL. It prints SKIP when the host CSS fixture is missing.
- Never run `tests/browser/snapshot.js` (it overwrites design-handoff/). Never enter passwords; ask the user to sign in.
- After a plug-in re-import, refresh the designer iframe cache (fetch each script with `cache:'reload'`, then reload) before testing.
- Each Save to page, Layout Apply and Static ID set ends signed-in sessions; the user signs in again when asked.
- Page CSS is capped at 32,700 characters and page JS at 32,767, so test one component group at a time.

General pass rule for every row: no misalignment, no console errors, generated CSS under the limit.

## Page 19 reference

| Group | Region Static ID | Components (Static ID) |
| --- | --- | --- |
| text, date, select, choice, switch, display | VDT_FORM | P19_TEXT_*, P19_DATE_* (day arrows on), P19_SELECT_*, P19_CHECK_*, P19_RADIO_*, P19_SWITCH_*, P19_DISPLAY_*. Suffixes: N normal, R required, D disabled, RO read-only |
| button | VDT_BUTTONS | VDT_BTN_HOT, VDT_BTN_NORMAL, VDT_BTN_ICON (icon only), VDT_BTN_DISABLED |
| classic, ir, ig, cards, chart | VDT_CLASSIC, VDT_IR, VDT_IG, VDT_CARDS, VDT_CHART | Query: level 1 to 8 from dual |
| region | VDT_PLAIN, sub-region VDT_PLAIN_SUB | One text item in the sub-region |

## 1. Components

Representative looks per type: default plus Underline, Glass, Pill, Dashboard where the type has them. Types and ids come from `FAMILIES` in `plugin/files/js/flutter-variants.js`. States: normal, required, disabled, read-only, in LTR and RTL.

| ID | Check | Pass when | Result | Notes |
| --- | --- | --- | --- | --- |
| C-01 | Text field (text), look default (Filled): apply on P19_TEXT_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons |  |  |
| C-02 | Text field (text), look Underline: apply on P19_TEXT_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons |  |  |
| C-03 | Text field (text), look Glass: apply on P19_TEXT_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons |  |  |
| C-04 | Text field (text), look Pill: apply on P19_TEXT_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons |  |  |
| C-05 | Date picker (date), look default (Filled): apply on P19_DATE_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons; prev/next arrows centred on the input (within 1px), prev glyph points the right way, host button CSS does not shift them |  |  |
| C-06 | Date picker (date), look Underline: apply on P19_DATE_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons; prev/next arrows centred on the input (within 1px), prev glyph points the right way, host button CSS does not shift them |  |  |
| C-07 | Date picker (date), look Glass: apply on P19_DATE_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons; prev/next arrows centred on the input (within 1px), prev glyph points the right way, host button CSS does not shift them |  |  |
| C-08 | Date picker (date), look Pill: apply on P19_DATE_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons; prev/next arrows centred on the input (within 1px), prev glyph points the right way, host button CSS does not shift them |  |  |
| C-09 | Date picker (date), look Dashboard: apply on P19_DATE_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons; prev/next arrows centred on the input (within 1px), prev glyph points the right way, host button CSS does not shift them |  |  |
| C-10 | Select list (select), look default (Filled): apply on P19_SELECT_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons |  |  |
| C-11 | Select list (select), look Underline: apply on P19_SELECT_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons |  |  |
| C-12 | Select list (select), look Glass: apply on P19_SELECT_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons |  |  |
| C-13 | Select list (select), look Pill: apply on P19_SELECT_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons |  |  |
| C-14 | Checkbox and radio group (choice), look default (Material): apply on P19_CHECK_*, P19_RADIO_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons |  |  |
| C-15 | Checkbox and radio group (choice), look Pill: apply on P19_CHECK_*, P19_RADIO_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons |  |  |
| C-16 | Checkbox and radio group (choice), look Dashboard: apply on P19_CHECK_*, P19_RADIO_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons |  |  |
| C-17 | Switch (switch), look default (Material): apply on P19_SWITCH_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons |  |  |
| C-18 | Button (button), look default (Filled): apply on VDT_BTN_*, save to page, open page 19 runtime. Check hot, normal, icon-only and disabled buttons, in LTR and RTL. | Hot and normal differ; icon-only is square with the icon centred; disabled shows disabled styling; hover and focus visible; RTL correct |  |  |
| C-19 | Button (button), look Dashboard: apply on VDT_BTN_*, save to page, open page 19 runtime. Check hot, normal, icon-only and disabled buttons, in LTR and RTL. | Hot and normal differ; icon-only is square with the icon centred; disabled shows disabled styling; hover and focus visible; RTL correct |  |  |
| C-20 | Display only (display), look default (Plain): apply on P19_DISPLAY_*, save to page, open page 19 runtime. Check states N, R, D, RO, in LTR and RTL. | Label, box and icons aligned in all four states; required marker visible and not under any arrow; disabled (APEX disabled on the container) shows the look's disabled styling; read-only is readable; RTL mirrors arrows and icons |  |  |
| C-21 | Region (region), look default (Elevated card): apply on VDT_PLAIN, VDT_PLAIN_SUB, save to page, open page 19 runtime. Check LTR and RTL. | Component renders in its design with no overflow of its region; text and borders readable; RTL correct |  |  |
| C-22 | Region (region), look Glass: apply on VDT_PLAIN, VDT_PLAIN_SUB, save to page, open page 19 runtime. Check LTR and RTL. | Component renders in its design with no overflow of its region; text and borders readable; RTL correct |  |  |
| C-23 | Region (region), look Dashboard: apply on VDT_PLAIN, VDT_PLAIN_SUB, save to page, open page 19 runtime. Check LTR and RTL. | Component renders in its design with no overflow of its region; text and borders readable; RTL correct |  |  |
| C-24 | Classic Report (classic), look default (Material table): apply on VDT_CLASSIC, save to page, open page 19 runtime. Check LTR and RTL. | Component renders in its design with no overflow of its region; text and borders readable; RTL correct |  |  |
| C-25 | Interactive Report (ir), look default (Material table): apply on VDT_IR, save to page, open page 19 runtime. Check LTR and RTL. | Table styled; search bar and Actions button work; Show / hide options hide parts on screen only |  |  |
| C-26 | Interactive Grid (ig), look default (Material table): apply on VDT_IG, save to page, open page 19 runtime. Check LTR and RTL. | Component renders in its design with no overflow of its region; text and borders readable; RTL correct |  |  |
| C-27 | Cards (cards), look default (Elevated): apply on VDT_CARDS, save to page, open page 19 runtime. Check LTR and RTL. | Title, subtitle and body styled as described; empty subtitle hidden; no overflow; RTL correct |  |  |
| C-28 | Cards (cards), look Glass: apply on VDT_CARDS, save to page, open page 19 runtime. Check LTR and RTL. | Title, subtitle and body styled as described; empty subtitle hidden; no overflow; RTL correct |  |  |
| C-29 | Cards (cards), look Dashboard: apply on VDT_CARDS, save to page, open page 19 runtime. Check LTR and RTL. | Title, subtitle and body styled as described; empty subtitle hidden; no overflow; RTL correct |  |  |
| C-30 | Chart (chart), look Chart Designer default (see section 3): apply on VDT_CHART, save to page, open page 19 runtime. Check LTR and RTL. | Chart draws with the designer settings; SQL and refresh still work |  |  |
| C-31 | Sweep: run `node tests/browser/look_sweep.js` after the last fix. | Exits 0 with no FAIL lines (all 13 types, every look, states normal, required, disabled attribute, disabled class, read-only, LTR and RTL) |  |  |

## 2. Designer features

| ID | Check | Pass when | Result | Notes |
| --- | --- | --- | --- | --- |
| D-01 | Open page: enter app 139 and page 19, click Open page. Reload the designer. | List shows all page 19 components grouped by type, with no "set Static ID first"; the open page is remembered after reload |  |  |
| D-02 | Add application: enter an id from another workspace. | Refused; same-workspace ids accepted |  |  |
| D-03 | Switch views with unsaved changes (Design to Layout, and open another page). | Design offers save, discard or stay; opening another page asks to discard |  |  |
| D-04 | Select by list and by click on the page. | Selected; clicking never runs the component (button, link, submit) |  |  |
| D-05 | Ctrl+click and Shift+click more components of one type; pick a design, then change a setting. | Design applies to all selected; other items take the first one's design; Preset, Reset and Remove design apply to all |  |  |
| D-06 | Use page toggle: turn on, fill items, submit. | Preview runs the page with the entered values; off again restores click-to-select |  |  |
| D-07 | Apply to all ... on this page. | Every component of that type gets the design; size barely grows (shared CSS block) |  |  |
| D-08 | Basic settings: colours, radius, padding, font size and weight. Label position above and inside (text, date, list). | Preview updates live; inside label stays at the top while typing |  |  |
| D-09 | Arrows (date): change icon, size, colour, background, hover colours, shape, border. | Day arrows and calendar month arrows change; prev at the start, next at the end, date in the middle (also in RTL) |  |  |
| D-10 | Icon (date, list): style, size, colour, hover background, position. | Icon changes and moves; no overlap with the text |  |  |
| D-11 | Show / hide: hide IR search bar and Actions button, region title bar, item label, button icon. | Parts hidden on screen only; APEX feature still works |  |  |
| D-12 | Advanced: shadow, hover and focus colours, font, spacing, text case, width, alignment, animation, ripple, extra CSS declarations. | Each setting visible in the preview; invalid extra CSS is refused or ignored without breaking the page |  |  |
| D-13 | Gallery: point at a thumbnail, move by keyboard (try-on), click one. Click Reset settings. | Try-on shows on the real component and reverts on leave; click keeps it; Reset keeps the design and clears settings |  |  |
| D-14 | Components browser: pick Textarea, Popup LOV and other members. | Designs shown on the member's own sample; the page's components of that member are listed |  |  |
| D-15 | Preview width: Desktop, Tablet (768), Mobile (375). | Preview resizes; layout holds at each width |  |  |
| D-16 | Undo and Redo several changes before saving. | Each step reverts and reapplies; buttons disable at the ends |  |  |
| D-17 | Static ID prompt: select a region or button with no Static ID. | Designer offers to set it; after setting, the component can be styled |  |  |
| D-18 | Save to page on page 19. | Page re-imported; runtime shows the design; user signs in again; no console errors |  |  |
| D-19 | History: open the list, Restore an older saved version. | Versions listed; restored design appears in the designer and on the page after save |  |  |
| D-20 | Presets: Save as preset (name it), open another page, use it from the gallery. Saved designs in the rail. | Preset appears beside built-ins on every page of the application as a draft; click copies design and settings; listed under Saved designs |  |  |
| D-21 | Theme style: select a component after a pushed theme exists. | N/A unless a pushed theme already exists (Push is not tested on app 139) |  |  |
| D-22 | Size meter: watch the size beside Save to page while adding designs. | Amber from 80%, red when over 32,700 (CSS) or 32,767 (JS) |  |  |
| D-23 | Size refusal: use many different looks on page 19 until over the limit, click Save to page. | Save refused with the 3-step fix message; page 19 CSS and JS not changed or corrupted |  |  |
| D-24 | Dark and light appearance, and RTL studio. | Both appearances readable; studio follows the page direction |  |  |
| D-25 | Status dot and top bar. | Shows Connected to APEX inside APEX; the page and application named correctly |  |  |

## 3. Chart Designer

| ID | Check | Pass when | Result | Notes |
| --- | --- | --- | --- | --- |
| CH-01 | Select VDT_CHART, click Open Chart Designer. | Panel opens beside the live page; Done returns to the component list |  |  |
| CH-02 | Engine: Oracle JET. | Chart draws; settings JET cannot draw are shown disabled with a note |  |  |
| CH-03 | Engine: Apache ECharts. | Chart draws from the plug-in's own files (no internet download); gauge, waterfall, heatmap, wheel zoom available |  |  |
| CH-04 | Templates: apply Monthly sales and Statistics on both engines. | Settings fill with the look; every setting stays editable |  |  |
| CH-05 | Parts: Chart, each Series, Points, X, Y, Y2 axis, Labels, Legend, Tooltip, Reference lines. Change one setting in each. | Live page updates with every change |  |  |
| CH-06 | Settings Basic and Advanced; reset one field to its default. | Switch works; reset returns the default value |  |  |
| CH-07 | Save to page, then open the runtime on page 19 with each engine. | Chart renders as designed; SQL, refresh and dynamic actions unchanged; no console errors |  |  |
| CH-08 | vdchartclick: add a dynamic action on the event, click a point or bar, on each engine. | Event fires with series, group and value |  |  |
| CH-09 | Reopen the saved chart in the designer. | Saved settings and engine load back correctly |  |  |

## 4. Layout

All moves on page 19 only.

| ID | Check | Pass when | Result | Notes |
| --- | --- | --- | --- | --- |
| L-01 | Open the Layout board for page 19. | One box per region with its items, grouped by page slot; board stays left to right |  |  |
| L-02 | Drag a region to another position, slot and parent region (VDT_PLAIN_SUB). | Box moves; drop target is clear |  |  |
| L-03 | Drag an item to another position and to another region. | Item moves inside the target region |  |  |
| L-04 | Put a box on the same row as the previous one, then start a new row. | Row placement changes accordingly |  |  |
| L-05 | Drag the right edge to set the span (1 to 12). | Span changes and clamps at 1 and 12 |  |  |
| L-06 | Switch view with unapplied moves. | Offers apply, discard or stay |  |  |
| L-07 | Revert. | All unapplied moves discarded |  |  |
| L-08 | Apply. | One page re-import; live page reloads with the new layout; buttons stay with their region; dynamic actions, processes, validations unchanged |  |  |
| L-09 | Undo apply. | Layout from before the last apply is restored (last 10 applies kept) |  |  |
| L-10 | Apply after changing page 19 in App Builder. | Refused with a request to open the page again |  |  |

## 5. Theme

Push to app, History and Restore are not tested on app 139: they restyle every page of the user's live app.

| ID | Check | Pass when | Result | Notes |
| --- | --- | --- | --- | --- |
| T-01 | Open Theme; set a default style for one type. | Applies in the Gallery preview to every component of the type |  |  |
| T-02 | Add a named style; check the class `vd-<type>-<name>`. | Class shown; Gallery previews it |  |  |
| T-03 | Global: page background, base font, accent colour. | Preview updates; accent used for new styles |  |  |
| T-04 | Preview Gallery and Preview Page (page 19). | Page 19 shown with the theme applied |  |  |
| T-05 | Save draft. | Saved; application unchanged |  |  |
| T-06 | Download CSS. | File downloads and contains the theme rules |  |  |
| T-07 | Export presets. | `vd-presets` JSON downloads with the named styles |  |  |
| T-08 | Import presets from a valid file. | Added as unsaved changes; taken class names get -2, -3; nothing overwritten; Save draft keeps them |  |  |
| T-09 | Import a file with an unknown family, design, setting, or a disallowed value. | Refused with the name of the problem |  |  |
| T-10 | Library view. | Presets grouped by type as cards with preview, design name and class; read-only |  |  |
| T-11 | Push to app, History, Restore. | N/A on app 139: not tested, restyles the live app |  |  |

## 6. Install and upgrade

| ID | Check | Pass when | Result | Notes |
| --- | --- | --- | --- | --- |
| I-01 | Import the built plug-in over the existing install in app 139. | Import succeeds; designer loads after the cache refresh; existing page 19 designs unchanged |  |  |
| I-02 | Run `node tools/build_plugin.js`; check `git status`. | The exported plug-in SQL matches the sources (no stray diff after rebuild) |  |  |
| I-03 | DB suite bootstrap_tests.sql: `node tools/db_test_block.js tests/db/bootstrap_tests.sql <schema> 139 19`, paste into SQL Workshop. | All checks pass |  |  |
| I-04 | DB suite page_code_tests.sql (same command, file changed). | All checks pass |  |  |
| I-05 | DB suite layout_tests.sql (same command, file changed). | All checks pass |  |  |
| I-06 | DB suite theme_tests.sql (same command, file changed). | All checks pass |  |  |
| I-07 | DB suite plugin_api_tests.sql (same command, file changed). | All checks pass |  |  |
| I-08 | Unit tests: `for f in tests/unit/*_test.js; do node "$f" || echo "FAIL $f"; done`. | No FAIL lines |  |  |
| I-09 | Browser smoke test: `cd tests/browser && npm test`. | Exits 0 |  |  |

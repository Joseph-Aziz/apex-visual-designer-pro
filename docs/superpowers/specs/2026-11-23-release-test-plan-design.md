# Release test plan (1.5.0) — design

## Intent
Before pushing the 1.5.0 release to GitHub, test every component type and every designer feature, fix what fails, and push only when the plan is green. Bugs found this release (date step arrows off-centre, broken disabled-state selectors) only showed on a real Universal Theme page with the app's own CSS, which the existing unit and smoke tests do not exercise.

## Goals
- A written checklist (`docs/RELEASE_TEST_PLAN.md`) listing every component type and every feature, each with steps and a pass condition. Reusable for later releases.
- A real-APEX test page: page 19 of app 139 on the dev APEX instance, holding all 13 component types in the states that matter.
- An automated look sweep in local Edge (Playwright): every type × every look rendered on a Universal-Theme-like host, with geometry and computed-style assertions.
- Every failure fixed at its root cause, reviewed, committed on `dev`; push after the user's OK.

## Non-goals
- Not a new permanent CI pipeline. The sweep runs locally with `node`.
- Not rewriting existing unit tests or the smoke test.
- Not testing APEX versions other than 26.2.
- No new designs or features; only fixes for failures found.

## Anti-goals (failure even if it "works")
- Changing any page of app 139 other than page 19 (page 18 is only used as the designer host).
- Touching app 102, the pilot app, the public demo app 138730, apex.oracle.com or `E:\apex-visual-designer-plugin`.
- Pushing the theme to app 139 without the user's explicit OK (it restyles every page of their live app).
- Running `tests/browser/snapshot.js` (overwrites design-handoff/).
- Entering passwords.

## Constraints
- Every Save to page / Layout Apply / Static ID set re-imports the page and ends signed-in sessions of the app; the user signs in again when asked.
- Page CSS and JS each max 32,767 characters, so page 19 is tested one component group at a time, not all looks at once.
- Code edits go to the builder agent (Sonnet); reviews to the reviewer agent (Opus, medium). Plug-in changes need `node tools/build_plugin.js` and a re-import into app 139.
- The designer iframe caches JS under the same URL after a re-import; force-refresh it before testing (seen this release).

## Approaches
1. Real page only (page 19, by hand in the browser). Catches host-CSS problems; too slow to cover every look.
2. Automated local sweep only. Fast and repeatable; misses the real app's CSS, which caused this release's bugs.
3. **Both (chosen by the user).** Sweep covers every look automatically; page 19 covers representative looks plus all features on real APEX; one checklist ties them together.

## Design

### Page 19 contents (built in Page Designer, app 139)
Every component has a Static ID (`VDT_<TYPE>_<STATE>`) so the designer can style it.
- Form region `VDT_FORM`: Text field, Date picker (prev/next arrows on), Select list, Checkbox group, Radio group, Switch, Display only. Each in four states: normal, required, disabled, read-only.
- Button region `VDT_BUTTONS`: hot, normal, icon-only, disabled.
- Report regions on a query over `DUAL`/`ALL_OBJECTS` (no tables): Classic report, Interactive report, Interactive grid.
- Cards region and one Chart region on the same query.
- Plain region with one nested sub-region (Region looks, Layout tests).

### Checklist sections
1. Components: for each of the 13 types, the representative looks (default plus the riskiest: Underline, Glass, Pill, Dashboard where present), each state, LTR and RTL. Pass: no misalignment, disabled shows disabled styling, no console errors, CSS under limit.
2. Designer features: gallery try-on, multi-select edit, Show/Hide, Advanced settings, Undo/Redo, Save to page, History/restore, Static ID prompt, preview widths, size meter and size refusal.
3. Chart Designer: both engines (JET, ECharts), templates, parts, `vdchartclick` event.
4. Layout: drag region/item, span edge, same-row/new-row, Apply, Revert, Undo apply (page 19 only).
5. Theme: default and named styles, Save draft, Download CSS, export/import presets, Library view. Push to app, History and Restore are not tested on app 139 (user's decision: it restyles the live app).
6. Install/upgrade: plug-in import over an existing install, `database/install.sql` DB suites in SQL Workshop.

### Automated sweep (`tests/browser/look_sweep.js`)
- Builds a host page with Universal Theme 26.2 CSS from the APEX instance's static files (downloaded once to a local fixture folder, not committed if licensing forbids) plus a sample of the app's global button/input CSS.
- For each type and look: generate CSS with `flutter-codegen`, render normal/required/disabled/read-only and `dir=rtl` copies, assert: arrow centres match the input centre (±1px), disabled copies change opacity/background when the look sets them, no element overflows its container, generated CSS parses (no dropped rules).
- Exit non-zero on any failure; prints PASS/FAIL per case.

### Fix loop
Failure → systematic-debugging → builder fixes at root cause with a unit test → reviewer → rebuild plug-in → re-import into app 139 → re-run the failing case → commit on `dev`.

## Decisions made by Claude (check these)
- Page 19 is built by Claude through the in-app browser in Page Designer (app 139). The user signs in when asked; no passwords are entered by Claude.
- Sweep host CSS: Claude captures the real stylesheets of a running app 139 page (Universal Theme files plus app/page CSS) into `tests/browser/fixtures/host-css/`, git-ignored, refreshed by a script. Only reads app 139; nothing written.
- "Every look" = `VD.flutterVariants.forType(type)` for each of the 13 types from `VD.flutterVariants.types` (Checkbox and Radio are one type, `choice`). No new API.
- RTL applies to component checks only (the app runs RTL). Chart Designer is tested with both JET (native in 26.2) and ECharts.
- DB suites: Claude prints the blocks with `tools/db_test_block.js` and runs them in SQL Workshop through the browser. Upgrade test = importing 1.5.0 over the existing install in app 139 (already done once this release).

## Left to the builder
- Exact Universal Theme CSS source for the sweep host and how it is vendored.
- Assertion tolerances beyond the arrow ±1px.
- Order of checklist execution.

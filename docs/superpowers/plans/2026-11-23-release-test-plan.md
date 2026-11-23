# Release Test Plan (1.5.0) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Test every component type and designer feature of 1.5.0 on real APEX (page 19, app 139) and in an automated local look sweep, fix what fails, then push.

**Architecture:** A reusable checklist doc drives the run. A Playwright script renders every type × look × state with the real app 139 stylesheets (captured once into a git-ignored folder) and asserts geometry and styles through small pure check functions that have their own unit test. Page 19 covers the real-APEX and feature checks. Failures go through a fix loop: builder (Sonnet) fixes, then reviewer (Opus, medium).

**Tech Stack:** Node, Playwright 1.65.1 (`tests/browser/node_modules`, `channel: 'msedge'`), plain browser JS, Oracle APEX 26.2, Universal Theme.

**Spec:** `docs/superpowers/specs/2026-11-23-release-test-plan-design.md`

## Global Constraints
- Write only to page 19 of app 139 on the dev APEX instance. Page 18 is used only as the designer host. Change no other page.
- Never touch app 102, the pilot app, app 138730, apex.oracle.com or `E:\apex-visual-designer-plugin`.
- Do not test Theme Push to app, History or Restore on app 139.
- Never run `tests/browser/snapshot.js`. Never enter passwords; ask the user to sign in.
- Page CSS and JS each max 32,767 characters.
- After a plug-in re-import, refresh the designer iframe cache (`fetch(url, {cache:'reload'})` for each script, then reload) before testing.
- Rebuild with `node tools/build_plugin.js` after any change under `plugin/files`. Update the golden fixture only for intentional changes.
- Commit on `dev` with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Push only after the user's OK.

## Review Focus
- RTL page (app 139 is `dir=rtl`): arrows and icons must sit on the mirrored side, and the prev glyph must point the right way. Task 3 sweep renders an RTL copy of every case.
- Required + floating label + date arrows together: the required marker must not sit under the prev button. Task 3 `markerClear` check.
- Disabled via `.apex_disabled` on the container vs. a `disabled` attribute: both must show the look's disabled styling. Task 3 renders both.
- A page using many looks at once: the size meter must refuse saves over 32,767 and not corrupt the page's own CSS. Checklist section 2, size refusal step.
- Host app button CSS (`button:not(...)` gap/transform) must not shift step arrows or icon buttons. Task 3 uses the captured app CSS.

---

### Task 1: Release checklist doc

**Files:**
- Create: `docs/RELEASE_TEST_PLAN.md`

- [ ] **Step 1: Write the checklist** with the six sections from the spec (Components, Designer features, Chart Designer, Layout, Theme, Install/upgrade). Each row: ID (`C-01`…), what to do, pass condition, and empty Result/Notes columns. Components rows: one per type (13, from `VD.flutterVariants.types`) × representative looks (default, Underline, Glass, Pill, Dashboard where the type has them) × states (normal, required, disabled, read-only) on page 19. Theme rows exclude Push/History/Restore and say why. Add a header saying how to run the automated sweep (`node tests/browser/look_sweep.js`).
- [ ] **Step 2: Commit** `docs: add release test checklist`.

### Task 2: Host CSS capture

**Files:**
- Create: `tests/browser/host_css_receiver.js`
- Modify: `.gitignore` (add `tests/browser/fixtures/host-css/`)

**Interfaces:**
- Produces: folder `tests/browser/fixtures/host-css/` with `NN-<name>.css` files in page cascade order and `manifest.json` `{ capturedFrom: string, files: string[] }`, read by Task 3.

- [ ] **Step 1: Write `host_css_receiver.js`**: an HTTP server on `127.0.0.1:8765` with permissive CORS. `POST /css` accepts JSON `{ url, sheets: [{ name, text }] }`, writes each sheet in order to the fixture folder, writes the manifest, replies `{ ok: true, count }`, and exits.
- [ ] **Step 2: Capture**: start the receiver, open `f?p=139:2` in the in-app browser (read-only), and run a snippet that collects every `document.styleSheets` entry in order (fetching `href` sheets, plus inline `<style>` text, but excluding the designer's own `/* vd-flutter */` block) and POSTs it. Record the snippet at the top of the receiver file as a comment.
- [ ] **Step 3: Verify**: `manifest.json` lists the Universal Theme core CSS and the app's inline CSS, and `git status` shows no fixture files.
- [ ] **Step 4: Commit** `test: add host CSS capture for the look sweep`.

### Task 3: Automated look sweep

**Files:**
- Create: `tests/browser/look_checks.js` (pure functions, no Playwright)
- Create: `tests/unit/look_checks_test.js`
- Create: `tests/browser/look_sweep.js`

**Interfaces:**
- Consumes: Task 2 fixture folder. VD modules loaded with `vm` as in the existing `equiv.js` approach: `look-selectors`, `component-registry`, `flutter-variants`, `flutter-codegen`. Cases come from `VD.flutterVariants.types` × `VD.flutterVariants.forType(type)`, with samples from `VD.componentRegistry.family(type)`.
- Produces (`look_checks.js`, CommonJS):
  - `arrowCentred(prevRect, inputRect, nextRect, tol = 1) -> { ok: boolean, detail: string }`
  - `disabledStyled(normalStyle, disabledStyle, look) -> { ok, detail }`. Passes when the look sets no disabled values, or when opacity/background/colour differ.
  - `markerClear(markerRect, prevRect) -> { ok, detail }`. Passes when the rects do not overlap.
  - `noOverflow(childRect, parentRect, tol = 1) -> { ok, detail }`
  - `cssComplete(cssText, parsedRuleCount, expectedTopLevelCount) -> { ok, detail }`. Fails when the browser dropped rules.

- [ ] **Step 1: Write failing unit tests** in `tests/unit/look_checks_test.js`, in the style of the other unit tests (plain `assert`, prints PASS):
  - `arrowCentred` passes for centres 262/262/262 and fails for 262/270/262;
  - `disabledStyled` fails when the look sets `disabledOpacity: 0.5` but the styles are equal, and passes when opacity is `0.5` vs `1`;
  - `markerClear` fails for overlapping rects;
  - `noOverflow` fails when the child's right edge is past the parent's by 2px;
  - `cssComplete` fails when 10 are expected and 9 were parsed.
- [ ] **Step 2: Run** `node tests/unit/look_checks_test.js`. Expected: fails with "Cannot find module".
- [ ] **Step 3: Implement `look_checks.js`.**
- [ ] **Step 4: Run** the test again. Expected: all PASS.
- [ ] **Step 5: Write `look_sweep.js`.**
  - Launch msedge headless.
  - For each type × look, build a host page:
    - the fixture CSS in manifest order;
    - `<html dir>` set to `ltr`, then `rtl`;
    - the sample markup for normal, required, disabled (attribute), disabled (`.apex_disabled` on the container) and read-only;
    - the generated `css` plus `stepJs` from `flutterCodegen.generate`.
  - Apply the relevant checks: arrows and marker only for date looks with arrows; `disabledStyled` for the disabled copies; `noOverflow` for every component box against its region; `cssComplete` for every case.
  - Print `PASS|FAIL <type>/<look>/<state>/<dir> <detail>` and exit 1 on any FAIL.
  - Chunk pages (about 15 cases per page) and retry once when the execution context is destroyed.
  - With no fixture folder, print SKIP and exit 0.
- [ ] **Step 6: Run** `node tests/browser/look_sweep.js`. Expected: it completes. Write the FAIL lines into the Task 5 results file. Failures are not fixed here.
- [ ] **Step 7: Commit** `test: add automated look sweep over every type, look and state`.

### Task 4: Build page 19 in app 139

No repo files. Done through the in-app browser, in Page Designer for app 139, page 19 (blank page created by the user).

- [ ] **Step 1:** Region `VDT_FORM` (Static ID). Items `P19_TEXT_*`, `P19_DATE_*`, `P19_SELECT_*`, `P19_CHECK_*`, `P19_RADIO_*`, `P19_SWITCH_*`, `P19_DISPLAY_*`, each with suffixes `N` (normal), `R` (required, value required = Yes), `D` (disabled), `RO` (read-only always). Date items: "Previous and next day arrows" on.
- [ ] **Step 2:** Region `VDT_BUTTONS` with buttons `VDT_BTN_HOT`, `VDT_BTN_NORMAL`, `VDT_BTN_ICON` (icon only) and `VDT_BTN_DISABLED`, each with that Static ID. The disabled one is disabled through a page-load dynamic action `apex.item(...).disable()` or a button condition.
- [ ] **Step 3:** Regions `VDT_CLASSIC`, `VDT_IR`, `VDT_IG`, `VDT_CARDS` and `VDT_CHART` on `select level id, 'Item '||level name, level*10 val from dual connect by level <= 8`.
- [ ] **Step 4:** Region `VDT_PLAIN` with sub-region `VDT_PLAIN_SUB` holding one text item.
- [ ] **Step 5: Verify.** Open page 19 in the designer on page 18 (after a cache refresh). The list shows every component with no "set Static ID first". The page 19 runtime renders with no JS errors (check the console).

### Task 5: Run the checklist and record results

**Files:**
- Create: `docs/release-results/1.5.0.md` (a copy of the checklist rows with Result and Notes filled in, plus the sweep FAIL lines)

- [ ] **Step 1: Sections 1–2 on page 19.** For each component group:
  - apply a look in the designer;
  - try it on in the gallery;
  - save to page 19;
  - check the runtime in LTR, and in RTL if the app language allows. Use DOM reads, and take a screenshot only for visual judgement.
  - Record PASS or FAIL with evidence (numbers or a selector).
- [ ] **Step 2: Sections 3–5.** Chart Designer with JET and ECharts. Layout moves on page 19, then Apply, Revert and Undo apply. Theme draft, Download CSS, preset export/import and Library.
- [ ] **Step 3: Section 6.** Print the DB suites with `node tools/db_test_block.js tests/db/<file>.sql <schema> 139 19`. Run them in SQL Workshop, then record the outcomes.
- [ ] **Step 4: Commit** `docs: record 1.5.0 release test results`.

### Task 6: Fix loop (repeat per FAIL)

**Files:** whatever the root cause needs, plus a unit test in `tests/unit/` that reproduces it.

- [ ] **Step 1:** Use superpowers:systematic-debugging to find the root cause. Write a failing unit test, or a look_checks case, that reproduces it.
- [ ] **Step 2:** The builder agent (Sonnet) fixes it at the root.
- [ ] **Step 3:** Run all unit tests:
  ```
  for f in tests/unit/*_test.js; do node "$f" || echo "FAIL $f"; done
  ```
  Expected: no FAIL lines. Then run `node tools/build_plugin.js`.
- [ ] **Step 4:** The reviewer agent (Opus, medium) reviews the diff. Resolve every High or Medium finding.
- [ ] **Step 5:**
  - re-import the plug-in into app 139;
  - refresh the designer cache;
  - re-run the failing checklist row and the sweep;
  - mark the row FIXED in the results file.
- [ ] **Step 6: Commit** `fix: <root cause>`, one commit per fix.

### Task 7: Release gate

- [ ] **Step 1:** All unit tests pass. `node tests/browser/look_sweep.js` exits 0. `cd tests/browser && npm test` exits 0. Every row in the results file is PASS, FIXED, or N/A with a reason.
- [ ] **Step 2:** Run superpowers:verification-before-completion. Ask the user for the OK to push `dev`.

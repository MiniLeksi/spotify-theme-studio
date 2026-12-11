---
done: false
---
# I-003: Ready-made designs, my own designs, and mixing them

- Status: in progress (U-01 to U-04 done and the tutorial written; waiting for the real-Spotify check and the owner's M3 sign-off, then tag `v0.3.0`)
- Milestone: M3 (`v0.3.0`) · Phase: B (Sonnet)
- Related ADRs: 0006, 0014, 0015, 0016 · *Refined with exact signatures by Phase A (I-002 U-07, 2026-12-11): see "Phase B contract".*

## Intent
The owner can pick from good-looking ready-made **full designs** (colours, fonts, shapes, icons), keep the designs they make, and switch between
favourites in two clicks. Widened 2026-12-10 ([ADR-0014](../docs/adr/0014-design-control-panel.md)): templates are editable, the owner can create their own,
apply a template whole or in layers (only colours / only fonts and shapes / only icons), switch a template off for chosen parts, and copy one part's
style from template A into template B, seeing that part from A next to theirs before accepting.

## Phase B contract (written by Phase A, I-002 U-07, 2026-12-11)
Exact signatures: [engine-api.md](../docs/reference/engine-api.md). Rules: [ADR-0011](../docs/adr/0011-two-phase-model-split.md), [ADR-0015](../docs/adr/0015-theme-file-format-v1.md), [ADR-0016](../docs/adr/0016-adapters-seam-and-fake-pcs.md).
- **Use as is (frozen):** `schemeFromSeed(seed, mode, fill?)` and `schemeFromColours({ accent, surface }, mode, fill?)` (`src/engine/scheme.ts`);
  `Theme`, `ThemeSource` (`{ kind: 'template'; templateId; seed? }`), `PartStyle.off` / `.from`, `parseTheme`, `serialiseTheme` (`src/engine/theme.ts`);
  adapters `saveDesign(id, json)`, `listDesigns() → StoredDesign[]`, `deleteDesign(id)`, `applyTheme(id, files)` (`src/adapters/types.ts`).
  Ids follow the theme id rule `^[a-z0-9]+(-[a-z0-9]+)*-[0-9a-f]{4}$` (e.g. `midnight-0a01`); a built-in has `builtIn: true`, which `serialiseTheme` drops.
- **How the one-colour screen builds a design today:** `oneColourDesign(choice, now)` in `src/ui/design.ts` (same choice → same id). Templates follow the same shape.
- **Add (new engine exports are allowed; document each in engine-api.md, the docs test enforces it):**
  `src/engine/templates.ts`: `TEMPLATES: readonly Theme[]`, `templateById(id: string): Theme | undefined`.
  `src/engine/mix.ts` (U-04): `applyTemplateLayer(design: Theme, template: Theme, layer: 'all' | 'colours' | 'fonts-and-shapes' | 'icons'): Theme`,
  `copyPartStyle(from: Theme, to: Theme, part: PartId): Theme` (sets `from: <template id>`), `switchOffPart(design: Theme, part: PartId): Theme` (`off: true`).
  All pure, test-first, readability re-checked (`enforceReadability`, `enforcePartReadability`).
- **Damaged designs (U-03):** `listDesigns` returns raw text; `parseTheme(JSON.parse(json))` failing (or `JSON.parse` throwing) = "damaged", show `result.error` lines, offer Delete only.

## Units

### U-01: Built-in templates · Phase B · status: done
**Delivers:** `src/engine/templates.ts` (`TEMPLATES`, `templateById`) with 8 templates (Midnight, Ember, Moss, Sakura, Ocean, Lilac, Graphite, Paper-light),
each a full design (seed + mode for colours, plus part styles, fonts and optionally icons), colours run through `schemeFromSeed`.
**Acceptance criteria:**
- [x] A test asserts all 8 pass readability with zero adjustments. Evidence: `templates.test.ts` › `is readable as designed…` (8×); the first choice of colours passed, no tuning was needed.
- [x] Every template passes `parseTheme` and renders with `renderSpicetifyTheme`; ids are unique and follow the id rule. Evidence: `templates.test.ts` (8× `is a built-in template and a valid design file`, `renders to Spicetify files`). No snapshot of one: the render snapshots of a fixed design already cover the renderer.

### U-02: Templates gallery tab · Phase B · status: done
**Acceptance criteria:**
- [x] A grid of cards, each a mini preview in the template's colours. Using one loads it into the preview. Evidence: `App.templates.test.tsx` › `Templates gallery`; e2e `the gallery shows eight templates…`.
- [x] Keyboard-navigable (real buttons; the global focus ring applies). Evidence: all card controls are `<button>`s (`App.templates.test.tsx` finds them by role). Not separately tab-tested.

### U-03: Save / rename / delete (My themes tab) · Phase B · status: done (built as I-009 U-02, "My designs"; delete asks inline instead of an undo toast)
**Acceptance criteria:**
- [ ] "Save theme" asks for a name (default suggested) and stores it via the adapter.
- [ ] My themes lists saved themes with a mini preview. Apply, rename, and delete (with an undo toast lasting 5 s, not a confirm dialog) all work.
- [ ] Damaged files are shown as "damaged", with only Delete available.

### U-04: Mix and match · Phase B · status: done
*(Replaces the old "fine-tune panel" unit: per-role and per-part editing now lives in [I-006](I-006-part-editor.md).)*
**Acceptance criteria:**
- [x] Apply a template in layers: all / colours only / fonts and shapes only / icons only. Evidence: `mix.test.ts` › `applyTemplateLayer` (4 layers + readability regression); `App.templates.test.tsx` › `Just its colours keeps my fonts…`. The icons layer works in the engine; the button is greyed while no template has icons.
- [x] Switch a template off for chosen parts. Evidence: `mix.test.ts` › `switchOffPart`; `App.templates.test.tsx` › `switches a styled part off`. ("Falls back to the layer below" is simplified: off = Spotify's own style.)
- [x] Copy a part's style from a template: a side-by-side preview (template's version, yours now, after copying) before accepting. Evidence: `App.templates.test.tsx` › `mixing one part`; e2e `copying one part from a template…`.
- [x] Editing a built-in template = it is only ever a base; saving makes a new design of the owner's own (built-ins are never written). Evidence: `a template can be saved as my own design and opened again for editing`. "Reset to original" = use the template again from the gallery.

### U-05: Tutorial "first-theme" · Phase B · status: written; M3 sign-off and the real-Spotify check wait for the owner
**Acceptance criteria:**
- [x] `docs/tutorials/first-theme.md` (screenshots to add; the owner's screenshots stay off the public repo).
- [ ] The owner confirms M3 (ask-the-human). Tag `v0.3.0`.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-01, U-02, U-04, U-05 (U-03 = I-009 U-02) | New engine exports (documented, docs test green): `templates.ts` (8 templates from an accent + surface colour via `schemeFromColours`; all pass readability with zero adjustments at the first try), `mix.ts` (`applyTemplateLayer`, `copyPartStyle`, `switchOffPart`; part colours re-checked). UI: `Templates` gallery with CSS mini previews, `PartMix` in the part editor (three-way preview before copying), App `baseOverride` (a template's own colours are the base until the owner picks a colour). **Decisions:** the one-colour scheme cannot express a template's two colours, so a template is held as a base design; Edit on any saved design works (template-based ones reopen with their colours). **Found while testing:** `?start=templates` was missing from the start-screen list (e2e red, fixed). Review (inline): no blockers; nit: template cards show a CSS mock-up, not the full preview | this commit |

# I-003: Ready-made designs, my own designs, and mixing them

- Status: todo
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

### U-01: Built-in templates · Phase B · status: todo
**Delivers:** `src/engine/templates.ts` (`TEMPLATES`, `templateById`) with 8 templates (Midnight, Ember, Moss, Sakura, Ocean, Lilac, Graphite, Paper-light),
each a full design (seed + mode for colours, plus part styles, fonts and optionally icons), colours run through `schemeFromSeed`.
**Acceptance criteria:**
- [ ] A test asserts all 8 pass readability with zero adjustments (`adjustments` empty, `checkReadability(colours)` empty). Tune the seeds until they do.
- [ ] Every template passes `parseTheme` and renders with `renderSpicetifyTheme` (snapshot of one); ids are unique and follow the id rule.

### U-02: Templates gallery tab · Phase B · status: todo
**Acceptance criteria:**
- [ ] A grid of cards, each a mini preview in the template's colours. Clicking one loads it into the preview.
- [ ] Keyboard-navigable. Focus is visible.

### U-03: Save / rename / delete (My themes tab) · Phase B · status: done (built as I-009 U-02, "My designs"; delete asks inline instead of an undo toast)
**Acceptance criteria:**
- [ ] "Save theme" asks for a name (default suggested) and stores it via the adapter.
- [ ] My themes lists saved themes with a mini preview. Apply, rename, and delete (with an undo toast lasting 5 s, not a confirm dialog) all work.
- [ ] Damaged files are shown as "damaged", with only Delete available.

### U-04: Mix and match · Phase B · status: todo
*(Replaces the old "fine-tune panel" unit: per-role and per-part editing now lives in [I-006](I-006-part-editor.md).)*
**Acceptance criteria:**
- [ ] Apply a template in layers: all / colours only / fonts and shapes only / icons only.
- [ ] Switch a template off for chosen parts (those parts fall back to the layer below, finally to Spotify's own style).
- [ ] Copy a part's style from template A to B: a side-by-side preview of that part (A's version, B's current version, B with the change) before accepting.
- [ ] Edit a built-in template = save as a new own design (built-ins stay unchanged). "Reset to original" button.

### U-05: Tutorial "first-theme" · Phase B · status: todo
**Acceptance criteria:**
- [ ] `docs/tutorials/first-theme.md` with screenshots, following the tutorial rules in `docs/tutorials/README.md`.
- [ ] The owner confirms M3 (ask-the-human). Tag `v0.3.0`.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|

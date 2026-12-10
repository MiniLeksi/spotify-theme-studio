# I-003: Ready-made looks and my own saved themes

- Status: todo
- Milestone: M2 (`v0.2.0`) · Phase: B (Sonnet)
- Related ADRs: 0006 · *Phase A (I-002 U-07) refines these units with exact signatures before Phase B starts.*

## Intent
The owner can pick from good-looking ready-made templates, and keep the themes they make, so they can switch
between favourites in two clicks.

## Units

### U-01: Built-in templates · Phase B · status: todo
**Delivers:** `src/engine/templates.ts` with 8 templates (Midnight, Ember, Moss, Sakura, Ocean, Lilac, Graphite, Paper-light),
each `{ id, name, seed, mode }` run through `schemeFromSeed`.
**Acceptance criteria:**
- [ ] A test asserts all 8 pass readability with zero adjustments. Tune the seeds until they do.

### U-02: Templates gallery tab · Phase B · status: todo
**Acceptance criteria:**
- [ ] A grid of cards, each a mini preview in the template's colours. Clicking one loads it into the preview.
- [ ] Keyboard-navigable. Focus is visible.

### U-03: Save / rename / delete (My themes tab) · Phase B · status: todo
**Acceptance criteria:**
- [ ] "Save theme" asks for a name (default suggested) and stores it via the adapter.
- [ ] My themes lists saved themes with a mini preview. Apply, rename, and delete (with an undo toast lasting 5 s, not a confirm dialog) all work.
- [ ] Damaged files are shown as "damaged", with only Delete available.

### U-04: Fine-tune panel · Phase B · status: todo
**Acceptance criteria:**
- [ ] Shows the role swatches. Clicking a swatch opens a colour picker for that role, and readability is re-enforced with the adjustment note shown.
- [ ] A "Reset to generated" button.

### U-05: Tutorial "first-theme" · Phase B · status: todo
**Acceptance criteria:**
- [ ] `docs/tutorials/first-theme.md` with screenshots, following the tutorial rules in `docs/tutorials/README.md`.
- [ ] The owner confirms M2 (ask-the-human). Tag `v0.2.0`.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|

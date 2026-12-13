# My designs and the last applied design

Code: `src/ui/screens/LastApplied.tsx`, `src/ui/screens/MyDesigns.tsx`, helpers `src/ui/myDesigns.ts`, `src/ui/lastApplied.ts`.

## Where they are
The app is one page (I-015): the **My designs** menu in the left column holds **Last applied** (with **Apply again**) at its top and the saved designs below it. The browser tests can start with a menu already open with `?start=colour|photo|templates|parts|icons|menus|designs` (or `settings`), like `?pc=`. What an Apply said (also after Apply again) shows beside the Apply button at the top right of the preview.

## My designs
- **Each card has a small picture** of Spotify wearing that design (the same look-alike as the big preview, scaled down: `screens/DesignPicture.tsx`), including its photo, gradient, icons and buttons. **Last applied** has one too.
- **Resting the cursor on a picture** (or reaching it with the keyboard) shows that design in the big preview in the middle, and the line above it says which. Moving away shows your own design again, with the compare view as it was. Nothing is picked or changed.
- **Save design**: a name (1–40 characters, not already used, ignoring case) stores the current design (colours, part styles, fonts) as `<words>-<4 hex>.json` in the data folder's `themes/` folder (`designs_dir()` in `src-tauri/src/places.rs`), through the existing adapters `saveDesign` / `listDesigns` / `deleteDesign`.
- **Picking a design** (clicking its picture or name) puts it in the preview and in every menu, so each change from then on is made to it. My designs stays open and the card is marked **In the preview now**. The design just saved is marked the same way. Picking a template (all of it) or a new photo starts something new and removes the mark.
- The marked card has **Save changes**: it writes what the preview shows into that design (same file, name and creation date). Picking the card again brings back the saved version.
- Each card has **Apply** (needs Spicetify ready). On a card that is not marked it shows that design in the preview and writes it to Spotify; on the marked card it writes what the preview shows. **Edit** picks the design, opens its One colour or Photo menu and folds My designs. **Rename**, **Delete** (asks first: "Delete … for good?").
- A photo design whose picture cannot be opened says so on its card. The picture is read back from its data URI without `fetch`, because the app's security rule (the CSP in `tauri.conf.json`) refuses that; only the built app has the rule, so `tests/system/photo.spec.ts` covers it.
- A file that cannot be read shows as **Damaged** with the reasons and only **Delete**.
- Id rule: slug of the name + 4 random hex digits, so two designs with similar names never share a file.

## Last applied
After every successful Apply (the current design, a saved one, or "Apply again") the whole design is remembered in the window's storage (`theme-studio.last-applied`), validated with `parseTheme` when read back; damaged text means "nothing applied yet".

## Tests
`myDesigns.test.ts`, `lastApplied.test.ts`, `App.designs.test.tsx` (units), `tests/e2e/home.spec.ts` (journeys + 320–1440 px with large text and a gothic theme), `tests/system/designs.spec.ts` (the real app: a saved design is a file in the data folder and Delete removes it).

## Templates and mixing (I-003)
Eight built-in templates (`src/engine/templates.ts`: Midnight, Ember, Moss, Sakura, Ocean, Lilac, Graphite, Paper light), each built by the engine from an accent and a surface colour so it needs zero readability adjustments (tested). The gallery (`screens/Templates.tsx`) takes one whole, or one layer: colours, fonts and shapes, icons (greyed while a template has none). In the part editor, **Mix with a template** copies one part's style after showing the template's version, yours and the result side by side, or switches the part off (Spotify's own style). Engine functions: `applyTemplateLayer`, `copyPartStyle`, `switchOffPart` (`src/engine/mix.ts`). A template-based design is saved with `source.kind: template` and its Edit button reopens it with its own colours (picking a colour afterwards starts from your colour again).

## Favourites (I-009 U-03)
A star (a real button, labelled "Add X to favourites" / "Remove X from favourites") sits next to every font in the part editor's font picker (Built in, This PC and Google results) and next to every colour in **Your colours** on the colour screen. A font is starred by its **family name**, so the same family is starred wherever it appears. **Favourites only** (a checkbox in the font picker and in Your colours) hides everything not starred; with nothing starred it says how to star something. On the Google tab the filter applies to the search results shown. **Your colours** offers the colour in use, the last 8 colours that were applied, and the starred ones. Stored in the window storage under `theme-studio.favourites` (`src/ui/favourites.ts`); damaged text means no favourites. Starring a font does not choose it for the part.

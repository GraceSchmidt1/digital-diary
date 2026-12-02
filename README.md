# Photo Diary

A scrapbook-style web app for turning phone photos into notebook diaries. Put photos in frames, arrange them on paper pages, flip a photo over to write a note on the back, then add labels, stickers and washi tape. You can keep a separate diary for each trip or anything else.

> **Status:** the full editor works in guest mode (everything is saved in your browser). Accounts with cloud sync, a page-turning read mode, share links and export are next.

## Features

### Working now

- **Instant demo:** open a pre-filled sample diary with no sign-up. Tap a sample photo or an empty slot to swap in your own.
- **Pages:** two-page spreads on desktop, one page on phones. Add pages from layout templates (blank, 1 hero, 2 stacked, 3 collage, 4 grid), then duplicate, reorder or delete them.
- **Editing:** move, resize and rotate anything with mouse or touch, with snap guides, layering, duplicate and delete. Undo/redo, keyboard shortcuts and autosave.
- **Photos:** upload from the camera roll, the camera or by drag-and-drop. HEIC is supported, including in Chrome. Photos are oriented correctly, resized, and stripped of all metadata, including GPS, before they're saved.
- **Crop:** pan and zoom a photo inside its frame.
- **10 frames:** clean, classic, Polaroid, film strip, postage stamp, deckled, photo corners, taped, torn paper and ornate, with a picker that previews your photo in each one.
- **Flip photos:** double-tap a photo and it lifts off the page and turns over, so you can write a note, place and date on the back.
- **Labels:** type directly on the page, with font, size, color, alignment, bold/italic and paper-strip or sticky-note backgrounds.
- **Stickers and washi tape:** 12 original stickers and patterned tape, in any color.
- **Themes:** 5 presets or your own colors, paper style, fonts and text size. Change the page size or a single page's paper, and design the cover.

### Coming next

- Sign in (email link or Google) to sync diaries to the cloud, and bring guest diaries along.
- Read mode with a page-turn animation.
- Read-only share links, and PNG/PDF export.

## How to use

1. Open the app and click **Try it now**, then open the sample diary.
2. Tap a dotted slot or a sample photo to add your own photo there, or use **+ Add photos**. On desktop you can also drag photos onto a page.
3. Drag items to move them. Use the corner handle to resize and the top knob to rotate.
4. With a photo selected, choose a **Frame**, or **Crop** it (or long-press it).
5. Double-tap a photo (or press **F**) to flip it and write on the back. Click **Done** to put it back.
6. Use **+ Add text**, **Stickers** and **+ Add tape** to decorate. Tap a selected label to edit its text.
7. Use **+ Add page…** and the page buttons under the thumbnails to manage pages.
8. Open **Theme & cover** to restyle the diary, change the page size or design the cover.

Keyboard: arrow keys nudge (Shift for bigger steps), Delete removes, Cmd/Ctrl+D duplicates, Cmd/Ctrl+Z undoes, Shift+Cmd/Ctrl+Z redoes, Esc deselects.

## How it works

- **Layouts scale anywhere:** every item's position and size is stored as a fraction of the page, and text is sized relative to the page width. A page renders the same on any screen and survives page-size changes.
- **One renderer:** a single `PageRenderer` draws pages for the editor, the thumbnails and (soon) read mode. Editing happens in a separate layer on top.
- **Storage behind an interface:** UI code only talks to a `DiaryRepository`. Guest mode uses IndexedDB (Dexie); the cloud version will plug in behind the same interface. All data is validated with zod.
- **Editor state:** a Zustand store with immer snapshots for undo/redo. Autosave writes only what changed.
- **Images are processed in the browser:** native APIs handle orientation and resizing; a small byte-level pass removes JPEG metadata. A HEIC decoder loads only when a browser needs it.
- **No canvas:** pages are plain DOM and CSS, which makes the 3D photo flip, inline text editing and accessibility straightforward. Frames, paper, covers and tape are pure CSS.

## Tech stack

Next.js (App Router) · TypeScript (strict) · Tailwind CSS · Zustand + immer · Dexie (IndexedDB) · zod · Vitest · Playwright · Supabase (coming in the cloud milestone)

## Running locally

### Requirements

- Node.js 26 (see `.nvmrc`; with nvm, run `nvm use`)
- npm 11

### Setup

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

To start over with a fresh sample diary, delete the `photo-diary` database in your browser's dev tools (Application → IndexedDB) and reload.

### Testing on a phone

Put the phone on the same Wi-Fi as your computer, then run:

```bash
DEV_ORIGIN=$(ipconfig getifaddr en0) npm run dev   # macOS; use your machine's LAN IP elsewhere
```

Open the `Network:` URL that the dev server prints (e.g. `http://192.168.1.20:3000`) on the phone.

### Checks

| Command             | What it does                                   |
| ------------------- | ---------------------------------------------- |
| `npm run lint`      | ESLint                                         |
| `npm run typecheck` | Generates Next.js route types, then runs `tsc` |
| `npm test`          | Unit tests (Vitest)                            |
| `npm run test:e2e`  | End-to-end tests (Playwright, Chromium)        |
| `npm run format`    | Formats the code with Prettier                 |
| `npm run build`     | Production build                               |

The first time you run end-to-end tests, install the browser:

```bash
npx playwright install chromium
```

`test:e2e` starts the dev server for you if it isn't already running.

In development, http://localhost:3000/dev/frames shows every frame at three sizes.

### Project layout

```
app/                 Next.js routes (landing, library, diary editor, dev frame gallery)
components/diary/    PageRenderer, Spread, Cover
components/editor/   Toolbar, selection layer, flip view, theme panel, pickers
components/items/    Photo (flip card), label, sticker, tape and slot visuals
components/frames/   The 10 photo frames and their registry
components/stickers/ Sticker artwork
lib/schema/          zod schemas and types for the data model
lib/repository/      DiaryRepository interface + LocalRepository (IndexedDB)
lib/editor/          Geometry, operations, templates, crop, autosave, uploads
lib/images/          Photo processing and JPEG metadata stripping
lib/store/           Editor store with undo/redo
lib/theme/           Theme tokens, fonts and presets
lib/seed/            Sample diary
tests/unit/          Vitest tests
tests/e2e/           Playwright tests
```

## Credits

See [CREDITS.md](CREDITS.md) for third-party licenses and artwork sources.

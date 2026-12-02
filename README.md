# Photo Diary

A scrapbook-style web app for turning phone photos into notebook diaries. Put photos in frames, arrange them on paper pages, flip a photo over to write a note on the back, then add labels, stickers and washi tape. You can keep a separate diary for each trip or anything else.

> **Status:** early development. The foundation is done: data model, local storage layer and tooling. The editor and the rest of the UI are still being built.

## Features

- **Diaries:** create several notebooks, each with its own cover, theme and page size.
- **Pages:** start a page from a layout template (1 photo, 2 stacked, collage, grid or blank), then move anything anywhere.
- **Photos:** upload from your phone or computer (HEIC supported). Location data is removed before anything is saved.
- **10 frames:** Polaroid, film strip, postage stamp, taped, torn paper and more.
- **Flip photos:** turn a photo over to write a note, date and place on the back.
- **Labels, stickers and washi tape** to decorate pages.
- **Themes:** paper styles, colors, fonts and sizes, set per diary with per-page overrides.
- **Read mode:** page-turn animation, a read-only share link, and PNG/PDF export.
- **Guest mode:** try it right away with no account (data stays in your browser). Sign in to sync to the cloud.

## How to use

1. Open the app and click **Try it now** to open a sample diary. No sign-up is needed.
2. Add a page and pick a layout template, or start blank.
3. Upload photos and drop them into the empty slots or anywhere on the page.
4. Select a photo to move, resize, rotate or change its frame.
5. Double-tap (or use the flip button) to turn a photo over and write on the back.
6. Add labels, stickers and tape, and use the theme panel to change the paper, colors and fonts.
7. Switch to **Read mode** to flip through the diary like a book.
8. Sign in to save diaries to the cloud, then share a read-only link or export the diary as a PDF.

## Tech stack

Next.js (App Router) · TypeScript (strict) · Tailwind CSS · Supabase (Auth, Postgres, Storage) · Dexie/IndexedDB (guest mode) · zod · Vitest · Playwright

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

The first time you run end-to-end tests, install the browser:

```bash
npx playwright install chromium
```

`test:e2e` starts the dev server for you if it isn't already running.

### Project layout

```
app/              Next.js routes
lib/schema/       zod schemas and types for the data model
lib/repository/   DiaryRepository interface + LocalRepository (IndexedDB)
tests/unit/       Vitest tests
tests/e2e/        Playwright tests
```

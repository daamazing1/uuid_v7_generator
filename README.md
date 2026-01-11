# uuid_v7_generator

## Purpose
Generate UUID v7 values in a simple, repeatable way for apps that need time-ordered identifiers.

## Technology Stack
- Frontend: HTML, CSS, JavaScript (vanilla).

## Site Functionality
- Generates a UUID v7 on demand.
- Displays the generated value for easy copy/paste.

## UUID v7 Ordering
UUID v7 embeds a 48-bit Unix epoch timestamp (milliseconds) into the first 6
bytes of the UUID. Because those bytes are the most significant part of the
value, standard lexicographic ordering (string sort) matches chronological
creation order for IDs generated at different times. The remaining bits are
random, providing uniqueness while keeping the timestamp prefix intact.

In practice this means:
- Sorting UUID v7 strings ascending yields time-ordered results.
- IDs generated in the same millisecond are still unique, but their relative
  order is effectively random because they share the same timestamp prefix.
- UUID v7 is useful for databases and logs where insert order and range scans
  benefit from time locality.

## Usage
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the local dev server:
   ```bash
   npm run dev
   ```
3. Open `http://127.0.0.1:4173` in your browser.
4. Click "generate" to create a UUID v7 and copy it from the read-only field.
5. Use the SQLite panel to inspect or query the stored UUID history.

## Development Notes
- Built with Vite + React; entry point is `src/main.jsx`.
- Core UI lives in `src/App.jsx`; styling in `src/styles.css`.
- UUID history is persisted client-side with `wa-sqlite` in `src/uuidLog.js`.
- The SQLite panel is resizable and collapsible; size is adjusted by dragging the
  resize handle on the left edge of the panel.

## JavaScript Libraries
- `react` / `react-dom`: Render the UI and manage state for the generator,
  language and theme selectors, and the SQLite panel.
- `wa-sqlite`: SQLite compiled to WebAssembly, used for local persistence and an
  in-app SQL console. See "wa-sqlite Details" below.
- `@playwright/test` (dev): End-to-end tests for UI behavior in a real browser.
- `vite` + `@vitejs/plugin-react` (dev): Build/dev server and React fast refresh.

## wa-sqlite Details
The app uses the async ESM build of `wa-sqlite` to run SQLite in the browser and
persist data in IndexedDB:
- `SQLiteAsyncESMFactory` loads the WebAssembly module
  (`wa-sqlite-async.wasm`) and exposes a `sqlite3` API.
- `IDBBatchAtomicVFS` is registered as the virtual file system so SQLite files
  live in IndexedDB, enabling persistent storage across page reloads.
- The database file is `uuid-history.db`, and the `uuid_log` table is created on
  first open with columns for the UUID, ISO timestamp, and browser language.
- `recordUuid` inserts a row with `execWithParams` when a UUID is generated.
- `runQuery` executes arbitrary SQL from the UI and returns columns/rows to the
  results table; errors are surfaced in a toast.

This means the UUID history and SQL console are fully client-side and require a
browser that supports WebAssembly and IndexedDB.

## Testing and Coverage
- Test runner: Playwright (`npm run test`).
- Existing coverage is end-to-end only; no unit tests or coverage percentage
  reporting are configured.
- Current tests verify:
  - UUID v7 format and that the timestamp is within ~10 seconds of "now".
  - The output field remains read-only.
  - Selecting an RTL language updates the document `dir`.
  - Switching to Spanish updates visible labels.

## Theme Selection
- Theme choices: `System`, `Light`, `Dark`.
- `System` removes the `data-theme` attribute so CSS falls back to the
  `prefers-color-scheme` media query and root CSS variables.
- `Light` or `Dark` set `data-theme` on the `<html>` element, overriding the
  system preference via the `:root[data-theme='light']` and
  `:root[data-theme='dark']` variable sets.
- The current theme is stored in React state only (no persistence).

## Language Settings
- Supported locales: `en-US`, `es-ES`, `fr-FR`, `ar-SA`, `he-IL`.
- Initial locale is selected from `navigator.languages` with a prefix fallback
  (e.g., `es` falls back to `es-ES`), otherwise `en-US`.
- The chosen language updates all UI copy via a translations map.
- The `<html>` `lang` and `dir` attributes are set on change; RTL languages set
  `dir="rtl"` to flip layout direction where applicable.

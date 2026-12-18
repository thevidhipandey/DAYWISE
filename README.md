# daywise.

Your days, thoughtfully planned. React, TypeScript, Vite, Tailwind CSS and Supabase.

## Run it

1. `npm install`
2. `npm run dev`

The app needs Supabase keys in `.env`. Without them it shows a short setup note.

`/` shows the landing page (`src/features/landing`) to signed-out visitors and the dashboard to signed-in people. Every other page asks for a sign-in.

## Connect Supabase

1. Create a project at supabase.com.
2. Run `supabase/schema.sql` once in its SQL Editor.
3. If the project was set up from an older `schema.sql`, also run each file in `supabase/migrations/` once, in order (001 adds topic completion times, 002 turns on live updates).
4. Copy `.env.example` to `.env` and fill in the project URL and publishable key. Never use a secret or `service_role` key.
5. In Authentication > URL Configuration, set the Site URL to `http://localhost:5173` and add `http://localhost:5173/**` as a redirect URL.
6. Restart `npm run dev`.

Later database changes go in `supabase/migrations/` as numbered files.

## Where things live

- `src/app`: routes and the navigation list
- `src/components`: brand, layout and shared controls
- `src/features`: one folder per module (home, tasks, planner, habits, notes, academics, wrapped, events, subjects, editor, search, quick-add, auth, theme and account)
- `src/lib`: the Supabase client, row types, dates and query helpers
- `src/index.css`: every Light and Dark token

## How recurring tasks work

The first task of a series keeps the rule (`recurrence_rule`) and its date (`recurrence_date`). Each later occurrence is its own row, linked by `recurrence_parent_id`, and the pair of parent and date is unique, so two open devices can never add the same day twice. The app adds occurrences up to 60 days ahead, and further when the Planner shows a later month. Deleting or editing one occurrence never brings it back, and "This and later" starts a new series from that day.

## Notes

Notes are written in Markdown (with GitHub-style lists and checklists, via `react-markdown` and `remark-gfm`). Raw HTML in a note is shown as text, never run, and links open in a new tab.

## How Weekly Wrapped counts

A week runs Monday to Sunday in the time zone saved on the profile. Tasks done are tasks whose `completed_at` falls in the week; each repeat is its own row, so nothing is counted twice, and "tasks added" leaves out the repeats the app adds by itself. "On time" is the share of tasks due on days already reached that were finished by their due date. Focus time is the length of Planner time blocks that have a start and an end and have already happened. Carried forward lists tasks due in the week that were still open, once per repeating series. Once a week is over, its numbers are saved in `weekly_recap_snapshots` with the reflection, so later edits do not rewrite it. Charts use `recharts`, loaded only on the Wrapped page.

## Sync and offline

- The theme is saved on the device and on the account. A new device follows the account; an open device follows changes made elsewhere. A choice made offline is sent when the connection is back.
- Open tabs and devices update by themselves through Supabase Realtime (`src/lib/realtime.ts`). Changes are gathered for a moment and then refetch only the lists they touch. Row Level Security applies to these updates too.
- A small notice appears while the app cannot reach the network or Supabase.

## Install it

The app is a Progressive Web App (`vite-plugin-pwa`). After `npm run build`, the built site can be installed from the browser, opens without a connection once it has been opened online, and offers a reload when a new version is ready. Your data is never stored by the service worker; only the app itself and its fonts are. Icons live in `public/` (`pwa-192.png`, `pwa-512.png`, `pwa-maskable-512.png`, `apple-touch-icon.png`). Install needs HTTPS or `localhost`.

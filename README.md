# daywise.

Your days, thoughtfully planned. React, TypeScript, Vite, Tailwind CSS and Supabase.

## Run it

1. `npm install`
2. `npm run dev`

The app needs Supabase keys in `.env`. Without them it shows a short setup note.

## Connect Supabase

1. Create a project at supabase.com.
2. Run `supabase/schema.sql` once in its SQL Editor.
3. Copy `.env.example` to `.env` and fill in the project URL and publishable key. Never use a secret or `service_role` key.
4. In Authentication > URL Configuration, set the Site URL to `http://localhost:5173` and add `http://localhost:5173/**` as a redirect URL.
5. Restart `npm run dev`.

Later database changes go in `supabase/migrations/` as numbered files.

## Where things live

- `src/app`: routes and the navigation list
- `src/components`: brand, layout and shared controls
- `src/features`: one folder per module (home, tasks, habits, events, subjects, search, quick-add, auth, theme and account so far)
- `src/lib`: the Supabase client, row types, dates and query helpers
- `src/index.css`: every Light and Dark token

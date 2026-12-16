# Abide

A private community space for prayer and Bible-reading timers, sermon links, personal reflections, end-of-day check-ins, weekly Scripture challenges, and community book recommendations.

## Run locally

1. Install Node.js 20.19+ or 22.12+.
2. Run `npm install`.
3. Run `npm run dev`.

Without Supabase credentials the site opens in preview mode. Entries are stored only in that browser and do not sync between devices.

## Set up private accounts and username sign-in

Supabase authenticates accounts with email and password internally. Members enter their assigned username and password in Abide; the username-to-account lookup happens in a server-side Edge Function. Google sign-in and public registration are not used.

1. Create a Supabase project for your church community.
2. In the Supabase SQL Editor, run [`supabase/schema.sql`](./supabase/schema.sql). It creates member profiles and restricts personal records with row-level security. Signed-in members can read shared practice timing; other personal data remains private.
   For an existing project, run [`supabase/migrations/20261216000000_enable_sermon_session_sharing.sql`](./supabase/migrations/20261216000000_enable_sermon_session_sharing.sql) in the SQL Editor to allow sermon timer sessions and share their timing with signed-in members.
3. In Supabase Auth settings, keep the Email provider enabled, turn off public sign-ups, and do not enable Google.
4. Install and log in to the [Supabase CLI](https://supabase.com/docs/guides/cli), then link the project and deploy the username lookup function:

   ```sh
   supabase link --project-ref YOUR_PROJECT_REF
   supabase secrets set SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co SUPABASE_ANON_KEY=YOUR_ANON_KEY SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
   supabase functions deploy username-login --no-verify-jwt
   ```

   The service-role key is for the Edge Function secret only. Never put it in `.env.local` or any `VITE_` variable.
5. Add each member under **Authentication → Users** in the Supabase dashboard with their email and password, and confirm the account. Then assign a unique username to its profile in the SQL Editor:

   ```sql
   update public.profiles p
   set username = 'alex'
   from auth.users u
   where p.id = u.id and u.email = 'member@example.com';
   ```

   Usernames are 3–30 characters: letters, numbers, dots, underscores, or hyphens. Members sign in with that username and their password. Ask the admin to reset passwords through Supabase if needed.
6. Copy `.env.example` to `.env.local`, fill in the project URL and anon/public key, and restart `npm run dev`.

## Community accountability

**Community rhythms** shows each member’s prayer, Bible-reading, and sermon totals by day for the current week, plus recent session start times and durations. This timing data is visible only to signed-in members. Reflections, saved sermon links, and discipline check-ins are not included in the shared activity view; reflections are shared only when their author explicitly chooses to publish them to the community.

The community book shelf stores recommendations and publisher/author links, not copies of copyrighted books.

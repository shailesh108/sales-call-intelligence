# Sales Call Intelligence

Internal **Next.js 14** app for uploading sales calls, transcribing with **OpenAI Whisper**, and analyzing with an **OpenAI** chat model (default `gpt-4o-mini`). **Supabase** provides Postgres, Auth, Storage, and row-level security.

## Roles

| Role       | Access |
|-----------|--------|
| **Admin** | All calls, signed audio, team directory, role changes |
| **Employee** | Only calls they uploaded |

New signups default to **employee**. Promote an admin in Supabase:

```sql
update public.profiles set role = 'admin' where id = '<auth.users id>';
```

## Setup

1. Create a Supabase project and run `supabase/schema.sql` in the SQL Editor (includes `profiles`, `calls`, `action_items`, RLS, storage bucket, and auth trigger).

2. Environment: use `.env.local` (gitignored). Copy from the template if needed: `cp .env.example .env.local`, then set Supabase URL/anon/service role keys and **OPENAI_API_KEY** (used for both Whisper and analysis). Optionally set **OPENAI_ANALYSIS_MODEL** (see `.env.example`).

3. Enable **Email** (and optionally **Google**) auth in Supabase Authentication settings. Add redirect URL: `http://localhost:3000/auth/callback`.

4. Install and run:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you’ll be redirected to sign in.

### Seed data (admin, employee, sample calls)

With **`.env.local`** filled (including **`SUPABASE_SERVICE_ROLE_KEY`**):

```bash
npm run db:seed
```

This creates (or reuses) two accounts:

| Role       | Email               | Password          |
|-----------|---------------------|-------------------|
| Admin     | `admin@seed.local`  | `SeedPassword123!` |
| Employee  | `employee@seed.local` | `SeedPassword123!` |

It inserts **two completed calls** (one per user) and **action items**, with placeholder `audio_url` paths (no real files in Storage).

Re-run skips call inserts if **`calls` already has rows** (so you don’t duplicate). Empty `calls` and run again to re-seed, or delete seed rows manually.

Optional SQL notes: `supabase/seed.sql`.

### OpenAI: “You exceeded your current quota” / billing

This comes from **OpenAI’s API**, not the app: the key’s org has **no credits left** or **no payment method** on a paid plan.

1. Open [Billing overview](https://platform.openai.com/account/billing) and add payment method or purchase credits.  
2. Confirm [Usage limits](https://platform.openai.com/account/limits) and that the key belongs to the correct project.  
3. See [API error codes](https://platform.openai.com/docs/guides/error-codes/api-errors).

Whisper + chat analysis both bill against the same API key.

### Employee assignment (`agent_user_id`)

Calls are tied to an **employee** (`agent_user_id`) so they see their customer calls even when an **admin** uploaded the file. Run:

**`supabase/migration_agent_user_id.sql`**

after `schema.sql` (or merge into a fresh `schema.sql`). Audio is stored under that employee’s folder in Storage.

### RLS error `42P17` / “infinite recursion” on `profiles`

Older policies queried `profiles` inside other `profiles` policies. Run **`supabase/migration_fix_profiles_rls_recursion.sql`** once in the SQL Editor (adds `public.is_admin(uuid)` and replaces affected policies).

## Scripts

- `npm run dev` — development server  
- `npm run build` — production build  
- `npm run lint` — ESLint  

## Project layout

- `app/dashboard` — overview, calls list, call detail, admin team  
- `app/api/calls` — upload + pipeline, list (RLS)  
- `app/api/admin/users` — admin-only directory + role updates  
- `lib/ai` — Whisper + OpenAI analysis  
- `supabase/schema.sql` — database & policies  
- `supabase/migration_fix_profiles_rls_recursion.sql` — fix RLS recursion if you deployed an older schema  

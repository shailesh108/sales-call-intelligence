-- =============================================================================
-- OPTIONAL: sample rows for calls / action_items only
-- =============================================================================
-- Recommended: use `npm run db:seed` (scripts/seed.mjs) — it creates auth users,
-- profiles (admin + 10 employees), and inserts calls + action_items via the API.
--
-- This file is for advanced use: e.g. you already have two user UUIDs and want
-- pure SQL. Replace the UUIDs below with real values from
--   Dashboard → Authentication → Users
-- Then run in SQL Editor.
-- =============================================================================

-- Example placeholders — MUST replace before running:
--   :admin_id    → auth.users.id for your admin
--   :employee_id → auth.users.id for your employee

/*
insert into public.calls (
  id,
  user_id,
  agent_name,
  audio_url,
  duration,
  status,
  transcript,
  analysis,
  overall_score,
  sentiment,
  agent_talk_pct,
  customer_talk_pct,
  keywords
) values (
  gen_random_uuid(),
  ':employee_id'::uuid,
  'Jordan Lee',
  ':employee_id/seed-demo.wav',
  420,
  'DONE',
  'Sample transcript text…',
  '{"call_summary":"Sample","sentiment":{"overall":"Positive","shifts":[]},"talk_time":{"agent_pct":42,"customer_pct":58,"assessment":"Listening effectively"},"discovery_coverage":[],"top_keywords":["demo"],"action_items":[],"agent_scores":{"communication_clarity":8,"politeness":9,"business_knowledge":7,"problem_handling":8,"listening_ability":8},"overall_score":8,"coaching_notes":"Sample"}'::jsonb,
  8.0,
  'Positive',
  42,
  58,
  array['cabinet','timeline']
);
*/

-- To wipe seed data only (destructive — review IDs first):
-- delete from public.action_items where call_id in (select id from public.calls where audio_url like '%/seed-%');
-- delete from public.calls where audio_url like '%/seed-%';

-- =============================================================================
-- Delete calls that have no file in Storage (audio-recordings bucket)
-- =============================================================================
-- Run in Supabase → SQL Editor.
--
-- Matches public.calls.audio_url to storage.objects.name for bucket
-- "audio-recordings". Rows with NULL/blank audio_url are included.
-- action_items for those calls are removed via ON DELETE CASCADE.
--
-- 1) Preview what would be deleted (run first).
-- 2) Uncomment and run the DELETE when satisfied.
-- =============================================================================

-- --- Preview: list calls that would be deleted --------------------------------
SELECT
  c.id,
  c.agent_name,
  c.audio_url,
  c.status,
  c.created_at
FROM public.calls c
WHERE
  nullif(trim(c.audio_url), '') IS NULL
  OR NOT EXISTS (
    SELECT 1
    FROM storage.objects o
    WHERE o.bucket_id = 'audio-recordings'
      AND o.name = trim(c.audio_url)
  )
ORDER BY c.created_at DESC;

-- --- Count --------------------------------------------------------------------
-- SELECT count(*)::int AS calls_to_delete
-- FROM public.calls c
-- WHERE
--   nullif(trim(c.audio_url), '') IS NULL
--   OR NOT EXISTS (
--     SELECT 1
--     FROM storage.objects o
--     WHERE o.bucket_id = 'audio-recordings'
--       AND o.name = trim(c.audio_url)
--   );

-- --- DELETE (uncomment to execute) --------------------------------------------
-- DELETE FROM public.calls c
-- WHERE
--   nullif(trim(c.audio_url), '') IS NULL
--   OR NOT EXISTS (
--     SELECT 1
--     FROM storage.objects o
--     WHERE o.bucket_id = 'audio-recordings'
--       AND o.name = trim(c.audio_url)
--   );

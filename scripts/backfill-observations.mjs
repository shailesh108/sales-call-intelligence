/**
 * Merge positive_observations + negative_observations into existing call analysis JSON
 * for DONE calls where either list is missing or empty.
 *
 * Uses OpenAI (same key as analysis). Requires in .env.local:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *   OPENAI_API_KEY
 *
 * Usage:
 *   node scripts/backfill-observations.mjs
 *   node scripts/backfill-observations.mjs --dry-run
 *   node scripts/backfill-observations.mjs --limit=5
 */

import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import { readFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

function loadEnvLocal() {
  const path = join(__dirname, "..", ".env.local");
  if (!existsSync(path)) return;
  const raw = readFileSync(path, "utf8");
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const DEFAULT_MODEL = "gpt-4o-mini";

function parseArgs() {
  const dryRun = process.argv.includes("--dry-run");
  let limit = Infinity;
  for (const a of process.argv) {
    if (a.startsWith("--limit=")) {
      const n = parseInt(a.slice("--limit=".length), 10);
      if (!Number.isNaN(n) && n >= 0) limit = n;
    }
  }
  return { dryRun, limit };
}

function needsBackfill(analysis) {
  if (!analysis || typeof analysis !== "object") return false;
  const pos = analysis.positive_observations;
  const neg = analysis.negative_observations;
  const hasPos = Array.isArray(pos) && pos.some((s) => String(s).trim());
  const hasNeg = Array.isArray(neg) && neg.some((s) => String(s).trim());
  return !(hasPos && hasNeg);
}

function normalizeList(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((s) => String(s).trim()).filter(Boolean);
}

async function generateObservations({ transcript, agentName, analysis }) {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const model = process.env.OPENAI_ANALYSIS_MODEL?.trim() || DEFAULT_MODEL;

  const summary = analysis.call_summary ?? "";
  const coaching = analysis.coaching_notes ?? "";
  const transcriptSnippet = (transcript || "").slice(0, 14_000);

  const userContent = `Agent name: ${agentName}

Existing call summary:
${summary}

Existing coaching notes (use as hints; split and refine into strengths vs improvements):
${coaching}

Transcript (may be truncated; if empty, rely on summary and coaching notes):
"""
${transcriptSnippet}
"""

Return ONLY a JSON object with this exact shape:
{"positive_observations":["string"],"negative_observations":["string"]}

Rules:
- 2-4 short bullet-style strings per array when possible.
- positive_observations: what the agent did well.
- negative_observations: gaps, risks, or missed opportunities (keep professional).
- If evidence is thin, still produce concise, plausible items aligned with coaching notes.`;

  const completion = await openai.chat.completions.create({
    model,
    max_tokens: 1024,
    temperature: 0.25,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You output only valid JSON objects. No markdown, no code fences.",
      },
      { role: "user", content: userContent },
    ],
  });

  const text = completion.choices[0]?.message?.content;
  if (!text) throw new Error("Empty OpenAI response");
  const parsed = JSON.parse(text);
  return {
    positive_observations: normalizeList(parsed.positive_observations),
    negative_observations: normalizeList(parsed.negative_observations),
  };
}

async function main() {
  const { dryRun, limit } = parseArgs();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local"
    );
    process.exit(1);
  }
  if (!process.env.OPENAI_API_KEY) {
    console.error("Missing OPENAI_API_KEY in .env.local");
    process.exit(1);
  }

  const supabase = createClient(url, key);
  const pageSize = 100;
  let from = 0;
  /** Successful or dry-run backfills (capped by --limit when finite). */
  let updatesDone = 0;
  let skipped = 0;
  let failed = 0;
  const limitUpdates = Number.isFinite(limit) ? limit : Infinity;
  let hitLimit = false;

  console.log(
    dryRun
      ? "Dry run — no database writes."
      : "Backfilling observations on calls that need it…"
  );
  if (Number.isFinite(limit)) console.log(`Limit: ${limit} backfill(s)`);

  outer: for (;;) {
    const { data: rows, error } = await supabase
      .from("calls")
      .select("id, agent_name, transcript, analysis")
      .eq("status", "DONE")
      .not("analysis", "is", null)
      .order("created_at", { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) {
      console.error("Supabase query error:", error.message);
      process.exit(1);
    }
    if (!rows?.length) break;

    for (const row of rows) {
      const analysis = row.analysis;
      if (!needsBackfill(analysis)) {
        skipped++;
        continue;
      }

      if (updatesDone >= limitUpdates) {
        hitLimit = true;
        break outer;
      }

      if (dryRun) {
        console.log(`[dry-run] would update ${row.id} (${row.agent_name})`);
        updatesDone++;
        continue;
      }

      try {
        const obs = await generateObservations({
          transcript: row.transcript,
          agentName: row.agent_name ?? "Agent",
          analysis,
        });

        if (
          obs.positive_observations.length === 0 &&
          obs.negative_observations.length === 0
        ) {
          console.warn(
            `Skip ${row.id}: model returned empty lists (manual review).`
          );
          failed++;
          continue;
        }

        const merged = {
          ...analysis,
          positive_observations: obs.positive_observations,
          negative_observations: obs.negative_observations,
        };

        const { error: upErr } = await supabase
          .from("calls")
          .update({ analysis: merged })
          .eq("id", row.id);

        if (upErr) {
          console.error(`Update failed ${row.id}:`, upErr.message);
          failed++;
          continue;
        }

        updatesDone++;
        console.log(`Updated ${row.id} (${row.agent_name})`);
      } catch (e) {
        console.error(`Failed ${row.id}:`, e?.message ?? e);
        failed++;
      }

      if (updatesDone >= limitUpdates) {
        hitLimit = true;
        break outer;
      }
    }

    from += pageSize;
    if (rows.length < pageSize) break;
  }

  if (hitLimit && Number.isFinite(limit)) {
    console.log(`Stopped after ${limit} backfill(s) (--limit).`);
  }

  console.log(
    `\nDone. Backfills: ${updatesDone}, skipped (already had both lists): ${skipped}, failed: ${failed}`
  );
}

main();

/**
 * Applies supabase/migration_customer_dashboard.sql using DATABASE_URL.
 *
 * Supabase does not expose DDL through the REST or service-role JS client; you need
 * a direct Postgres connection (same as SQL Editor uses under the hood).
 *
 * 1. Supabase Dashboard → Project Settings → Database
 * 2. Copy "Connection string" → URI (use Session mode or Transaction pooler; include password)
 * 3. Add to .env.local:
 *      DATABASE_URL=postgresql://postgres.[ref]:YOUR_PASSWORD@...
 *
 * Run: npm run db:migrate-customer
 *
 * Requires: npm install (adds devDependency `pg`)
 */

import { readFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import pg from "pg";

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

/**
 * Split on semicolons outside dollar-quoted bodies ($$ ... $$ or $tag$ ... $tag$),
 * line comments (--), and block comments.
 */
function splitSqlStatements(raw) {
  const statements = [];
  let buf = "";
  let i = 0;
  let state = "code";

  function pushBuf() {
    const t = buf.trim();
    if (t.length) statements.push(t);
    buf = "";
  }

  while (i < raw.length) {
    const c = raw[i];
    const next2 = raw.slice(i, i + 2);

    if (state === "code") {
      if (next2 === "--") {
        state = "line_comment";
        i += 2;
        continue;
      }
      if (next2 === "/*") {
        state = "block_comment";
        i += 2;
        continue;
      }
      if (c === "$") {
        const end = skipDollarQuoted(raw, i);
        if (end > i) {
          buf += raw.slice(i, end);
          i = end;
          continue;
        }
      }
      if (c === "'") {
        state = "single_quote";
        buf += c;
        i++;
        continue;
      }
      if (c === ";") {
        pushBuf();
        i++;
        continue;
      }
      buf += c;
      i++;
      continue;
    }

    if (state === "line_comment") {
      if (c === "\n") state = "code";
      i++;
      continue;
    }

    if (state === "block_comment") {
      if (next2 === "*/") {
        state = "code";
        i += 2;
        continue;
      }
      i++;
      continue;
    }

    if (state === "single_quote") {
      buf += c;
      if (c === "'" && raw[i + 1] === "'") {
        buf += "'";
        i += 2;
        continue;
      }
      if (c === "'") state = "code";
      i++;
      continue;
    }
  }

  pushBuf();
  return statements.filter((s) => {
    const t = s.replace(/^\s+/, "");
    return t.length > 0 && !t.startsWith("--");
  });
}

/** If s[i] starts a dollar-quoted string, return index after closing delimiter; else i. */
function skipDollarQuoted(s, start) {
  if (s[start] !== "$") return start;
  let j = start + 1;
  while (j < s.length && s[j] !== "$") j++;
  if (j >= s.length) return start;
  const tag = s.slice(start + 1, j);
  const close = "$" + tag + "$";
  const from = j + 1;
  const closeIdx = s.indexOf(close, from);
  if (closeIdx === -1) return start;
  return closeIdx + close.length;
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");

  const migrationPath = join(
    __dirname,
    "..",
    "supabase",
    "migration_customer_dashboard.sql"
  );
  if (!existsSync(migrationPath)) {
    console.error("Migration file not found:", migrationPath);
    process.exit(1);
  }

  const sqlRaw = readFileSync(migrationPath, "utf8");
  const parts = splitSqlStatements(sqlRaw);

  if (dryRun) {
    console.log(`Dry run: parsed ${parts.length} SQL statement(s).`);
    parts.forEach((p, i) => {
      const head = p.replace(/\s+/g, " ").slice(0, 72);
      console.log(`  ${i + 1}. ${head}…`);
    });
    process.exit(0);
  }

  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    console.error(`
Missing DATABASE_URL in .env.local.

Get it from: Supabase Dashboard → Project Settings → Database → Connection string → URI
(Password is your database password, not the anon/service keys.)

Example:
  DATABASE_URL=postgresql://postgres.xxxx:YOUR_PASSWORD@aws-0-us-east-1.pooler.supabase.com:6543/postgres

Or paste supabase/migration_customer_dashboard.sql into the Supabase SQL Editor manually.
`);
    process.exit(1);
  }

  const client = new pg.Client({
    connectionString: url,
    ssl: url.includes("supabase") ? { rejectUnauthorized: false } : undefined,
  });

  await client.connect();
  console.log(
    `Applying ${parts.length} statement(s) from migration_customer_dashboard.sql…`
  );

  try {
    for (let k = 0; k < parts.length; k++) {
      const stmt = parts[k];
      await client.query(stmt);
      console.log(`  OK ${k + 1}/${parts.length}`);
    }
  } catch (e) {
    console.error("Migration failed:", e.message);
    await client.end();
    process.exit(1);
  }

  await client.end();
  console.log("Customer dashboard migration applied successfully.");
}

main();

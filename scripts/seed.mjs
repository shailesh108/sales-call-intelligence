/**
 * Seed dev data: admin + customer portal user + 10 employees, sample calls,
 * action items, chart calls — and backfills portal email on legacy rows (random name/phone/location
 * per call; same customer@seed.local email so one demo login still sees all calls).
 *
 * Requires in .env.local:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * Run: node scripts/seed.mjs
 * (Loads .env.local from project root automatically.)
 */

import { createClient } from "@supabase/supabase-js";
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

const SEED_PASSWORD = "SeedPassword123!";
const ADMIN_EMAIL = "admin@seed.local";

/** Demo customer portal user — every seeded call uses this email so My calls lists them all. */
const SEED_CUSTOMER_EMAIL = "customer@seed.local";
/** Profile display name for the customer login (not tied to per-call names). */
const SEED_CUSTOMER_PROFILE_NAME = "Demo Customer";

const CUSTOMER_FIRST_NAMES = [
  "Alex",
  "Jordan",
  "Taylor",
  "Riley",
  "Casey",
  "Morgan",
  "Jamie",
  "Quinn",
  "Reese",
  "Skyler",
  "Dakota",
  "Rowan",
  "Cameron",
  "Blake",
  "Logan",
  "Parker",
  "Harper",
  "Emery",
  "Finley",
  "Hayden",
];

const CUSTOMER_LAST_NAMES = [
  "Martinez",
  "O'Brien",
  "Walsh",
  "Patel",
  "Nakamura",
  "Kowalski",
  "Fernández",
  "Okonkwo",
  "Hansen",
  "Reyes",
  "Cohen",
  "Silva",
  "Murphy",
  "Nguyen",
  "Khan",
  "Bergström",
  "Costa",
  "Yamamoto",
  "Dubois",
  "Carvalho",
];

const CUSTOMER_LOCATIONS = [
  "Austin, TX",
  "Denver, CO",
  "Portland, OR",
  "Seattle, WA",
  "Chicago, IL",
  "Atlanta, GA",
  "Phoenix, AZ",
  "Nashville, TN",
  "Boston, MA",
  "San Diego, CA",
  "Minneapolis, MN",
  "Miami, FL",
  "Philadelphia, PA",
  "Salt Lake City, UT",
  "Raleigh, NC",
  "Detroit, MI",
  "Kansas City, MO",
  "Tampa, FL",
  "Charlotte, NC",
  "Las Vegas, NV",
];

const PHONE_AREA_CODES = [
  512, 303, 415, 206, 917, 312, 602, 801, 404, 617, 469, 702, 615, 503, 720,
];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** US-style mobile for demo data (not real numbers). */
function randomCustomerPhone() {
  const area = pick(PHONE_AREA_CODES);
  const exchange = 201 + Math.floor(Math.random() * 798);
  const line = 1000 + Math.floor(Math.random() * 9000);
  return `+1 (${area}) ${exchange}-${line}`;
}

/** Varied name / phone / location; always links to the seed portal email. */
function randomSeedCustomerColumns() {
  return {
    customer_name: `${pick(CUSTOMER_FIRST_NAMES)} ${pick(CUSTOMER_LAST_NAMES)}`,
    customer_phone: randomCustomerPhone(),
    customer_location: pick(CUSTOMER_LOCATIONS),
    customer_email: SEED_CUSTOMER_EMAIL,
  };
}

/** Ten dev employees — each gets at least one call using the same sample audio/analysis payloads. */
const EMPLOYEES = [
  { email: "employee1@seed.local", fullName: "Jordan Lee", agentName: "Jordan Lee" },
  { email: "employee2@seed.local", fullName: "Alex Morgan", agentName: "Alex Morgan" },
  { email: "employee3@seed.local", fullName: "Sam Rivera", agentName: "Sam Rivera" },
  { email: "employee4@seed.local", fullName: "Casey Kim", agentName: "Casey Kim" },
  { email: "employee5@seed.local", fullName: "Taylor Brooks", agentName: "Taylor Brooks" },
  { email: "employee6@seed.local", fullName: "Morgan Patel", agentName: "Morgan Patel" },
  { email: "employee7@seed.local", fullName: "Riley Chen", agentName: "Riley Chen" },
  { email: "employee8@seed.local", fullName: "Jamie Ortiz", agentName: "Jamie Ortiz" },
  { email: "employee9@seed.local", fullName: "Drew Nguyen", agentName: "Drew Nguyen" },
  { email: "employee10@seed.local", fullName: "Avery Singh", agentName: "Avery Singh" },
];

const sampleAnalysis = {
  call_summary:
    "Discovery call about a full kitchen remodel: budget range, timeline for summer install, and cabinet style preferences. Customer requested a follow-up quote and material samples.",
  sentiment: {
    overall: "Positive",
    shifts: [
      {
        timestamp: "02:10",
        emotion: "Interest",
        trigger: "Mentioned quartz countertops",
      },
      {
        timestamp: "08:45",
        emotion: "Concern",
        trigger: "Lead time for custom cabinets",
      },
    ],
  },
  talk_time: {
    agent_pct: 42,
    customer_pct: 58,
    assessment: "Listening effectively",
  },
  discovery_coverage: [
    { topic: "Budget Discussion", asked: true },
    { topic: "Competitor Comparison", asked: false },
    { topic: "Kitchen Size / Scope", asked: true },
    { topic: "Cabinet Style Preference", asked: true },
    { topic: "Remodeling Full Kitchen?", asked: true },
    { topic: "Installation Requirements", asked: false },
    { topic: "Delivery Timeline", asked: true },
    { topic: "Warranty Concerns", asked: false },
  ],
  top_keywords: ["cabinet", "quartz", "timeline", "budget", "warranty"],
  action_items: [
    {
      item: "Send revised quote with two cabinet tiers",
      owner: "agent",
      deadline: "Friday",
    },
    {
      item: "Confirm electrical panel clearance photos",
      owner: "customer",
      deadline: null,
    },
  ],
  agent_scores: {
    communication_clarity: 8,
    politeness: 9,
    business_knowledge: 7,
    problem_handling: 8,
    listening_ability: 8,
  },
  overall_score: 8.0,
  coaching_notes:
    "Strong rapport; consider summarizing next steps at the end of the call to lock commitment.",
  positive_observations: [
    "Agent remained calm and professional when discussing lead times.",
    "Product options were explained clearly with relevant examples.",
    "Good empathy when the customer raised budget concerns.",
  ],
  negative_observations: [
    "Timeline for custom cabinets could have been framed more simply.",
    "Missed a chance to confirm who sends photos for the electrical check.",
    "Warranty discussion was brief relative to customer interest.",
  ],
};

/** Extra DONE calls for dashboard charts — spread over the last 30 days (volume + top-rated). */
const CHART_SEED_COUNT = 20;

const DAY_MS = 86_400_000;

/** Random timestamp in [now - 30d, now] so 1d / 7d / 30d rolling charts all get points. */
function randomCreatedAtInLast30Days() {
  const now = Date.now();
  const start = now - 30 * DAY_MS;
  return new Date(start + Math.random() * (now - start)).toISOString();
}

function analysisWithScore(base, overallScore) {
  const rounded = Math.round(overallScore * 10) / 10;
  return {
    ...base,
    overall_score: rounded,
    agent_scores: {
      ...base.agent_scores,
      communication_clarity: Math.min(10, Math.max(1, Math.round(overallScore))),
    },
  };
}

const sampleTranscript = `Agent: Thanks for joining — can you tell me what prompted the kitchen project?
Customer: We're updating before we sell in two years, but we want it nice for us too.
Agent: Got it. What's a comfortable budget range so I can align options?
Customer: We're thinking forty to fifty-five thousand all in.
Agent: Perfect. For cabinets, are you leaning modern flat panel or something more traditional?
Customer: Modern, handleless if possible.
Agent: Great. On timing, when would you want work to start?
Customer: Ideally June, after school lets out.
Agent: I'll put together two tiers and include quartz options we discussed. I'll follow up by Friday with numbers.
Customer: Sounds good, thanks.`;

async function getOrCreateUser(
  supabase,
  email,
  password,
  fullName,
  profileRole = "employee"
) {
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, role: profileRole },
  });

  if (data?.user) {
    console.log(`Created user: ${email} (${data.user.id})`);
    await supabase
      .from("profiles")
      .update({ role: profileRole, full_name: fullName })
      .eq("id", data.user.id);
    return data.user;
  }

  const msg = error?.message ?? "";
  if (
    msg.includes("already been registered") ||
    msg.includes("already exists") ||
    error?.status === 422
  ) {
    const { data: listData, error: listErr } =
      await supabase.auth.admin.listUsers({ perPage: 1000 });
    if (listErr) throw listErr;
    const found = listData?.users?.find((u) => u.email === email);
    if (found) {
      console.log(`User already exists: ${email} (${found.id})`);
      await supabase
        .from("profiles")
        .update({ role: profileRole, full_name: fullName })
        .eq("id", found.id);
      return found;
    }
  }

  throw error ?? new Error(`Failed to create user ${email}`);
}

/**
 * Assign demo portal customer to calls that predate customer_* columns or uploads
 * without customer_email. Rows with a name already set keep it; random phone/location
 * and portal email are applied per row so customer@seed.local sees them under My calls.
 */
async function backfillCustomerOnCallsMissingPortalLink(adminClient) {
  const pageSize = 500;
  let from = 0;
  let filledFull = 0;
  let keptName = 0;

  for (;;) {
    const { data: rows, error } = await adminClient
      .from("calls")
      .select("id, customer_name, customer_email")
      .order("created_at", { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) {
      if (
        error.code === "42703" ||
        /customer_email|customer_name|column/i.test(error.message)
      ) {
        console.log(
          "  (skip) customer backfill: calls.customer_* columns missing — run: npm run db:migrate-customer"
        );
        console.log(
          "      (needs DATABASE_URL in .env.local — Supabase Dashboard → Database → Connection string),"
        );
        console.log(
          "      or paste supabase/migration_customer_dashboard.sql into the SQL Editor."
        );
        return;
      }
      throw error;
    }
    if (!rows?.length) break;

    const missingEmail = rows.filter(
      (r) => !String(r.customer_email ?? "").trim()
    );

    const noName = missingEmail.filter(
      (r) => !String(r.customer_name ?? "").trim()
    );
    const hasName = missingEmail.filter((r) =>
      String(r.customer_name ?? "").trim()
    );

    for (const r of noName) {
      const { error: up1 } = await adminClient
        .from("calls")
        .update(randomSeedCustomerColumns())
        .eq("id", r.id);
      if (up1) {
        console.error("Backfill (full seed customer) failed:", up1.message);
        process.exit(1);
      }
      filledFull++;
    }

    for (const r of hasName) {
      const c = randomSeedCustomerColumns();
      const { error: up2 } = await adminClient
        .from("calls")
        .update({
          customer_phone: c.customer_phone,
          customer_location: c.customer_location,
          customer_email: c.customer_email,
        })
        .eq("id", r.id);
      if (up2) {
        console.error(
          "Backfill (keep customer_name, add portal fields) failed:",
          up2.message
        );
        process.exit(1);
      }
      keptName++;
    }

    from += pageSize;
    if (rows.length < pageSize) break;
  }

  const total = filledFull + keptName;
  if (total) {
    console.log(
      `Backfilled seed portal customer on ${total} call(s) missing customer_email (${filledFull} with full demo contact, ${keptName} kept existing customer name).`
    );
  } else {
    console.log(
      "Customer backfill: all calls already have customer_email — nothing to do."
    );
  }
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local"
    );
    process.exit(1);
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log("Seeding users…");
  const adminUser = await getOrCreateUser(
    admin,
    ADMIN_EMAIL,
    SEED_PASSWORD,
    "Seed Admin"
  );

  const { error: roleErr } = await admin
    .from("profiles")
    .update({ role: "admin" })
    .eq("id", adminUser.id);

  if (roleErr) {
    console.error("Could not set admin role:", roleErr.message);
    process.exit(1);
  }
  console.log(`Profile role: ${ADMIN_EMAIL} → admin`);

  await getOrCreateUser(
    admin,
    SEED_CUSTOMER_EMAIL,
    SEED_PASSWORD,
    SEED_CUSTOMER_PROFILE_NAME,
    "customer"
  );
  console.log(`Profile role: ${SEED_CUSTOMER_EMAIL} → customer`);

  const employeeUsers = [];
  for (const emp of EMPLOYEES) {
    const u = await getOrCreateUser(admin, emp.email, SEED_PASSWORD, emp.fullName);
    await admin.from("profiles").update({ full_name: emp.fullName }).eq("id", u.id);
    employeeUsers.push({ ...emp, user: u });
  }

  console.log("Inserting sample calls (per-employee idempotent — skip if already present)…");

  async function callExists(agentUserId, audioUrl) {
    const { data, error } = await admin
      .from("calls")
      .select("id")
      .eq("agent_user_id", agentUserId)
      .eq("audio_url", audioUrl)
      .limit(1);
    if (error) throw error;
    return (data?.length ?? 0) > 0;
  }

  const firstEmployee = employeeUsers[0];

  for (const row of employeeUsers) {
    const { user, agentName } = row;
    const pathPrimary = `${user.id}/seed-employee-demo.wav`;

    if (!(await callExists(user.id, pathPrimary))) {
      const { data: call1, error: c1e } = await admin
        .from("calls")
        .insert({
          user_id: user.id,
          agent_user_id: user.id,
          agent_name: agentName,
          ...randomSeedCustomerColumns(),
          audio_url: pathPrimary,
          duration: 420,
          status: "DONE",
          transcript: sampleTranscript,
          analysis: sampleAnalysis,
          overall_score: sampleAnalysis.overall_score,
          sentiment: sampleAnalysis.sentiment.overall,
          agent_talk_pct: sampleAnalysis.talk_time.agent_pct,
          customer_talk_pct: sampleAnalysis.talk_time.customer_pct,
          keywords: sampleAnalysis.top_keywords,
        })
        .select("id")
        .single();

      if (c1e) {
        console.error(`Insert primary call failed (${row.email}):`, c1e.message);
        process.exit(1);
      }

      const { error: aiErr } = await admin.from("action_items").insert([
        {
          call_id: call1.id,
          item: "Send revised quote with two cabinet tiers",
          owner: "agent",
          deadline: "Friday",
          done: false,
        },
        {
          call_id: call1.id,
          item: "Email photos of current electrical panel",
          owner: "customer",
          deadline: null,
          done: false,
        },
      ]);

      if (aiErr) {
        console.error("Insert action_items failed:", aiErr.message);
        process.exit(1);
      }
      console.log(`  + call + actions for ${row.email}`);
    } else {
      console.log(`  (skip) primary call already exists for ${row.email}`);
    }
  }

  const pathAdminOnBehalf = `${firstEmployee.user.id}/seed-admin-upload-demo.wav`;
  if (!(await callExists(firstEmployee.user.id, pathAdminOnBehalf))) {
    const { data: call2, error: c2e } = await admin
      .from("calls")
      .insert({
        user_id: adminUser.id,
        agent_user_id: firstEmployee.user.id,
        agent_name: firstEmployee.agentName,
        ...randomSeedCustomerColumns(),
        audio_url: pathAdminOnBehalf,
        duration: 180,
        status: "DONE",
        transcript:
          "Short follow-up: customer confirmed cabinet color and asked about install week of July 7.",
        analysis: {
          ...sampleAnalysis,
          call_summary:
            "Brief follow-up confirming cabinet finish and install window.",
          overall_score: 7.5,
          talk_time: { agent_pct: 55, customer_pct: 45, assessment: "Balanced" },
        },
        overall_score: 7.5,
        sentiment: "Neutral",
        agent_talk_pct: 55,
        customer_talk_pct: 45,
        keywords: ["install", "July", "cabinets"],
      })
      .select("id")
      .single();

    if (c2e) {
      console.error("Insert admin-on-behalf call failed:", c2e.message);
      process.exit(1);
    }

    const { error: aiErr2 } = await admin.from("action_items").insert([
      {
        call_id: call2.id,
        item: "Block install week of July 7 on internal calendar",
        owner: "agent",
        deadline: "Monday",
        done: true,
      },
    ]);

    if (aiErr2) {
      console.error("Insert action_items (admin call) failed:", aiErr2.message);
      process.exit(1);
    }
    console.log(`  + admin-upload call for ${firstEmployee.email}`);
  } else {
    console.log("  (skip) admin-upload call already exists for employee1");
  }

  console.log(
    `Inserting ${CHART_SEED_COUNT} chart calls (random created_at in last 30 days, idempotent)…`
  );

  let chartInserted = 0;
  for (let i = 1; i <= CHART_SEED_COUNT; i++) {
    const row = employeeUsers[(i - 1) % employeeUsers.length];
    const { user, agentName } = row;
    const audioUrl = `${user.id}/seed-chart-${String(i).padStart(3, "0")}.wav`;
    if (await callExists(user.id, audioUrl)) continue;

    const overallScore = Math.round((6 + Math.random() * 3.5) * 10) / 10;
    const analysis = analysisWithScore(sampleAnalysis, overallScore);
    const createdAt = randomCreatedAtInLast30Days();
    const agentPct = 35 + Math.floor(Math.random() * 26);
    const customerPct = 100 - agentPct;

    const { error: ce } = await admin.from("calls").insert({
      user_id: user.id,
      agent_user_id: user.id,
      agent_name: agentName,
      ...randomSeedCustomerColumns(),
      audio_url: audioUrl,
      duration: 300 + Math.floor(Math.random() * 400),
      status: "DONE",
      transcript: sampleTranscript,
      analysis,
      overall_score: overallScore,
      sentiment: sampleAnalysis.sentiment.overall,
      agent_talk_pct: agentPct,
      customer_talk_pct: customerPct,
      keywords: sampleAnalysis.top_keywords,
      created_at: createdAt,
      updated_at: createdAt,
    });

    if (ce) {
      console.error(`Insert chart call ${i} failed:`, ce.message);
      process.exit(1);
    }
    chartInserted++;
  }
  console.log(
    chartInserted
      ? `  + ${chartInserted} chart call(s) inserted (${CHART_SEED_COUNT - chartInserted} already present).`
      : `  (skip) all ${CHART_SEED_COUNT} chart calls already present.`
  );

  console.log("Backfilling customer on calls missing customer_email…");
  await backfillCustomerOnCallsMissingPortalLink(admin);

  console.log("Done. Sample calls and action items inserted where missing.");
  console.log("\nSeed logins (change password after first login in production):");
  console.log(`  Admin:     ${ADMIN_EMAIL} / ${SEED_PASSWORD}`);
  console.log(
    `  Customer:  ${SEED_CUSTOMER_EMAIL} / ${SEED_PASSWORD} (My calls portal)`
  );
  for (const row of employeeUsers) {
    console.log(`  ${row.email.padEnd(28)} / ${SEED_PASSWORD}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { transcribeAudio } from "@/lib/ai/transcribe";
import { analyseCall } from "@/lib/ai/analyseCall";
import { formatOpenAIPipelineError } from "@/lib/ai/openaiErrors";
import { getProfile, isAdmin, isCustomer } from "@/lib/auth/profile";
import type { CallAnalysis } from "@/types";

export const maxDuration = 300;

function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 180);
}

function normalizeActionOwner(
  raw: string | undefined
): "agent" | "customer" {
  const o = String(raw ?? "agent").toLowerCase().trim();
  return o === "customer" ? "customer" : "agent";
}

export async function GET() {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("calls")
    .select("*, action_items(*)")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get("audio") as File | null;
  const agentName = (formData.get("agentName") as string | null)?.trim();
  const agentUserIdField = (formData.get("agentUserId") as string | null)?.trim();

  if (!file || !agentName) {
    return NextResponse.json(
      { error: "Missing audio file or agent name" },
      { status: 400 }
    );
  }

  const profile = await getProfile(supabase, user.id);
  if (!profile || isCustomer(profile)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const customerName = (formData.get("customerName") as string | null)?.trim();
  const customerPhone = (formData.get("customerPhone") as string | null)?.trim();
  const customerLocation = (
    formData.get("customerLocation") as string | null
  )?.trim();
  const customerEmailRaw = (
    formData.get("customerEmail") as string | null
  )?.trim();

  if (!customerName || !customerPhone || !customerLocation) {
    return NextResponse.json(
      { error: "Customer name, phone, and location are required" },
      { status: 400 }
    );
  }

  let customerEmail: string | null = null;
  if (customerEmailRaw) {
    const lower = customerEmailRaw.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lower)) {
      return NextResponse.json(
        { error: "Customer portal email must be a valid address" },
        { status: 400 }
      );
    }
    customerEmail = lower;
  }

  const admin = isAdmin(profile);

  let agentUserId: string;
  let agentLabel = agentName;

  if (admin) {
    if (!agentUserIdField) {
      return NextResponse.json(
        { error: "Select which employee this call belongs to" },
        { status: 400 }
      );
    }
    const { data: agentProfile, error: apErr } = await supabase
      .from("profiles")
      .select("full_name, role")
      .eq("id", agentUserIdField)
      .single();

    if (apErr || !agentProfile || agentProfile.role !== "employee") {
      return NextResponse.json(
        { error: "Select a valid employee account" },
        { status: 400 }
      );
    }
    agentUserId = agentUserIdField;
    agentLabel =
      agentProfile.full_name?.trim() || agentName || "Sales agent";
  } else {
    agentUserId = user.id;
  }

  const arrayBuffer = await file.arrayBuffer();
  const mimeType = file.type || "audio/mpeg";
  const safeName = sanitizeFileName(file.name);
  const storagePath = `${agentUserId}/${Date.now()}-${safeName}`;

  const buffer = Buffer.from(arrayBuffer);

  const { error: uploadError } = await supabase.storage
    .from("audio-recordings")
    .upload(storagePath, buffer, {
      contentType: mimeType,
      upsert: false,
    });

  if (uploadError) {
    console.error("[POST /api/calls] storage upload:", uploadError);
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const { data: call, error: insertError } = await supabase
    .from("calls")
    .insert({
      user_id: user.id,
      agent_user_id: agentUserId,
      agent_name: agentLabel,
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_location: customerLocation,
      customer_email: customerEmail,
      audio_url: storagePath,
      status: "TRANSCRIBING",
    })
    .select()
    .single();

  if (insertError || !call) {
    console.error("[POST /api/calls] insert:", insertError);
    return NextResponse.json(
      { error: insertError?.message ?? "Insert failed" },
      { status: 500 }
    );
  }

  const callId = call.id as string;

  try {
    const transcript = await transcribeAudio(arrayBuffer, safeName, mimeType);

    await supabase
      .from("calls")
      .update({ transcript, status: "ANALYSING" })
      .eq("id", callId);

    const analysis = (await analyseCall(
      transcript,
      agentLabel,
      0
    )) as unknown as CallAnalysis;

    await supabase
      .from("calls")
      .update({
        analysis: analysis as unknown as Record<string, unknown>,
        status: "DONE",
        overall_score: analysis.overall_score,
        sentiment: analysis.sentiment?.overall ?? null,
        agent_talk_pct: analysis.talk_time?.agent_pct ?? null,
        customer_talk_pct: analysis.talk_time?.customer_pct ?? null,
        keywords: Array.isArray(analysis.top_keywords)
          ? analysis.top_keywords
          : [],
      })
      .eq("id", callId);

    if (analysis.action_items?.length) {
      const { error: aiErr } = await supabase.from("action_items").insert(
        analysis.action_items.map((a) => ({
          call_id: callId,
          item: a.item,
          owner: normalizeActionOwner(a.owner),
          deadline: a.deadline ?? null,
        }))
      );
      if (aiErr) {
        console.error("[POST /api/calls] action_items:", aiErr);
        throw new Error(aiErr.message);
      }
    }

    return NextResponse.json({ callId });
  } catch (e) {
    const { message, status } = formatOpenAIPipelineError(e);
    console.error("[POST /api/calls] pipeline:", e);
    await supabase
      .from("calls")
      .update({ status: "FAILED" })
      .eq("id", callId);
    return NextResponse.json({ error: message }, { status });
  }
}

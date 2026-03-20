import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: call, error } = await supabase
    .from("calls")
    .select("audio_url")
    .eq("id", id)
    .single();

  if (error || !call?.audio_url) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("audio-recordings")
    .createSignedUrl(call.audio_url, 3600);

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: signError?.message ?? "Could not sign URL" },
      { status: 500 }
    );
  }

  return NextResponse.json({ signedUrl: signed.signedUrl });
}

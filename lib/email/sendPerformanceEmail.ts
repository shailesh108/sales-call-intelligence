type PerformanceEmailPayload = {
  to: string;
  employeeName: string;
  totalCalls: number;
  avgScore: number | null;
  openAgentTasks: number;
  /** Short list for the email body */
  taskLines: string[];
};

/**
 * Sends coaching email via Resend HTTP API (no extra npm package).
 * Set RESEND_API_KEY in .env.local. Optional: PERFORMANCE_EMAIL_FROM (default uses Resend trial sender).
 */
export async function sendLowPerformanceEmail(
  payload: PerformanceEmailPayload
): Promise<{ ok: true } | { ok: false; code: "not_configured" | "send_failed"; message?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey?.trim()) {
    return { ok: false, code: "not_configured" };
  }

  const from =
    process.env.PERFORMANCE_EMAIL_FROM?.trim() ||
    "Sales Call IQ <onboarding@resend.dev>";

  const subject = `Coaching follow-up — call performance (${payload.employeeName})`;

  const scoreLine =
    payload.avgScore != null
      ? `Average score (completed calls): ${payload.avgScore.toFixed(1)} / 10`
      : "Average score: not enough completed scored calls yet";

  const tasksHtml =
    payload.taskLines.length > 0
      ? `<ul>${payload.taskLines.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>`
      : "<p>No open agent tasks on your queue right now.</p>";

  const html = `
    <p>Hi ${escapeHtml(payload.employeeName)},</p>
    <p>We wanted to follow up on recent call quality. Here is a quick snapshot:</p>
    <ul>
      <li>Total calls assigned to you: ${payload.totalCalls}</li>
      <li>${scoreLine}</li>
      <li>Open action items assigned to you (agent): ${payload.openAgentTasks}</li>
    </ul>
    <p><strong>Your open tasks</strong></p>
    ${tasksHtml}
    <p>Let&apos;s connect this week to align on next steps and coaching.</p>
    <p>— Sales leadership</p>
  `.trim();

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [payload.to],
      subject,
      html,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    return {
      ok: false,
      code: "send_failed",
      message: errText.slice(0, 200),
    };
  }

  return { ok: true };
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

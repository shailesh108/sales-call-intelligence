import OpenAI from "openai";

const DEFAULT_ANALYSIS_MODEL = "gpt-4o-mini";

export async function analyseCall(
  transcript: string,
  agentName: string,
  durationSeconds: number
) {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const model =
    process.env.OPENAI_ANALYSIS_MODEL?.trim() || DEFAULT_ANALYSIS_MODEL;

  const prompt = `You are an expert sales call analyst AI. Analyze the following sales call transcript and return ONLY a valid JSON object — no explanation, no markdown, no code fences.

Agent Name: ${agentName}
Duration: ${durationSeconds}s

Transcript:
"""
${transcript}
"""

Return this exact JSON structure (all keys present, use null for unknown deadlines only where noted):
{
  "call_summary": "2-3 sentence summary of purpose, topics, outcome",
  "sentiment": {
    "overall": "Positive | Neutral | Negative",
    "shifts": [{ "timestamp": "MM:SS", "emotion": "string", "trigger": "string" }]
  },
  "talk_time": {
    "agent_pct": number,
    "customer_pct": number,
    "assessment": "Listening effectively | Over-talking | Under-engaging"
  },
  "discovery_coverage": [
    { "topic": "Budget Discussion", "asked": true },
    { "topic": "Competitor Comparison", "asked": false },
    { "topic": "Kitchen Size / Scope", "asked": false },
    { "topic": "Cabinet Style Preference", "asked": true },
    { "topic": "Remodeling Full Kitchen?", "asked": false },
    { "topic": "Installation Requirements", "asked": false },
    { "topic": "Delivery Timeline", "asked": true },
    { "topic": "Warranty Concerns", "asked": false }
  ],
  "top_keywords": ["string", "string", "string", "string", "string"],
  "action_items": [
    { "item": "string", "owner": "agent | customer", "deadline": "string or null" }
  ],
  "agent_scores": {
    "communication_clarity": 7,
    "politeness": 8,
    "business_knowledge": 6,
    "problem_handling": 7,
    "listening_ability": 5
  },
  "overall_score": 7.2,
  "coaching_notes": "2-3 sentences of specific improvement suggestions",
  "positive_observations": [
    "2-4 short bullet-style observations of what the agent did well"
  ],
  "negative_observations": [
    "2-4 short bullet-style observations of gaps, risks, or missed opportunities"
  ]
}`;

  const completion = await openai.chat.completions.create({
    model,
    max_tokens: 4096,
    temperature: 0.3,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You output only valid JSON objects for sales call analysis. No markdown.",
      },
      { role: "user", content: prompt },
    ],
  });

  const text = completion.choices[0]?.message?.content;
  if (!text) {
    throw new Error("No analysis response from OpenAI");
  }

  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No valid JSON from OpenAI analysis");
    return JSON.parse(jsonMatch[0]) as Record<string, unknown>;
  }
}

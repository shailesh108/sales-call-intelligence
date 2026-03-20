export type UserRole = "admin" | "employee" | "customer";

export type CallStatus =
  | "PENDING"
  | "TRANSCRIBING"
  | "ANALYSING"
  | "DONE"
  | "FAILED";

export interface AgentScores {
  communication_clarity: number;
  politeness: number;
  business_knowledge: number;
  problem_handling: number;
  listening_ability: number;
}

export interface CallAnalysis {
  call_summary: string;
  sentiment: {
    overall: "Positive" | "Neutral" | "Negative";
    shifts: { timestamp: string; emotion: string; trigger: string }[];
  };
  talk_time: {
    agent_pct: number;
    customer_pct: number;
    assessment: string;
  };
  discovery_coverage: { topic: string; asked: boolean }[];
  top_keywords: string[];
  action_items: {
    item: string;
    owner: "agent" | "customer";
    deadline: string | null;
  }[];
  agent_scores: AgentScores;
  overall_score: number;
  coaching_notes: string;
  /** Structured strengths from analysis (may be absent on older calls). */
  positive_observations?: string[];
  /** Structured improvement areas from analysis (may be absent on older calls). */
  negative_observations?: string[];
}

export interface ActionItem {
  id: string;
  call_id: string;
  item: string;
  owner: "agent" | "customer";
  deadline: string | null;
  done: boolean;
}

export interface Call {
  id: string;
  user_id: string;
  /** Employee whose customer call this is (sees this row; may differ from uploader when admin uploads). */
  agent_user_id?: string;
  agent_name: string;
  /** Party on the call (required on new uploads; may be missing on legacy rows). */
  customer_name?: string;
  customer_phone?: string;
  customer_location?: string;
  /** Lowercased email: customer accounts with this login email can view the call. */
  customer_email?: string | null;
  audio_url: string;
  duration: number;
  status: CallStatus;
  transcript: string | null;
  analysis: CallAnalysis | null;
  overall_score: number | null;
  sentiment: string | null;
  agent_talk_pct: number | null;
  customer_talk_pct: number | null;
  keywords: string[] | null;
  created_at: string;
  action_items?: ActionItem[];
}

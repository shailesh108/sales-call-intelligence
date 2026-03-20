export type AgentActionItem = {
  id: string;
  item: string;
  deadline: string | null;
  call_id: string;
  call_created_at: string;
};

export type EmployeePerformanceRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  total_calls: number;
  avg_score: number | null;
  scored_calls: number;
  open_agent_actions: number;
  agent_action_items: AgentActionItem[];
};

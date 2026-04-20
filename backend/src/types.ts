export type AgentCategory =
  | "file"
  | "news"
  | "weather"
  | "email"
  | "data"
  | "utility"
  | "research";

export interface AgentDefinition {
  id: string;
  name: string;
  description: string;
  category: AgentCategory;
  commands: string[];
}

export interface AgentResult {
  success: boolean;
  agent: string;
  message?: string;
  data?: unknown;
  error?: string;
}

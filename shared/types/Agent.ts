export type AgentCategory =
  | "file"
  | "news"
  | "weather"
  | "email"
  | "data"
  | "utility"
  | "research";

export interface Agent {
  id: string;
  name: string;
  description: string;
  category: AgentCategory;
  commands: string[];
}

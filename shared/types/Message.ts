export interface Message {
  id: string;
  type: "user" | "agent";
  text: string;
  agent?: string;
  timestamp: string;
}

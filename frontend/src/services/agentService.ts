import { api } from "./api";

export async function fetchAgents(): Promise<any[]> {
  const response = await api.get("/chat/agents");
  return response.data.agents || [];
}

export async function sendMessage(message: string): Promise<any> {
  const response = await api.post("/chat/message", { message });
  return response.data;
}

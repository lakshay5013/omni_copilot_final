import { useMemo, useState } from "react";
import { io } from "socket.io-client";
import { sendMessage } from "../services/agentService";
import { formatAgentResponse } from "../utils/formatResponse";

export interface ChatMessage {
  id: string;
  type: "user" | "agent";
  text: string;
  agent?: string;
  timestamp: string;
}

const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);

  const socket = useMemo(() => io(SOCKET_URL, { autoConnect: true }), []);

  async function submit(message: string): Promise<void> {
    const trimmed = message.trim();
    if (!trimmed) {
      return;
    }

    const userMessage: ChatMessage = {
      id: `${Date.now()}-u`,
      type: "user",
      text: trimmed,
      timestamp: new Date().toISOString()
    };

    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);

    try {
      const response = await sendMessage(trimmed);
      socket.emit("chat:message", response);

      const agentMessage: ChatMessage = {
        id: `${Date.now()}-a`,
        type: "agent",
        text: formatAgentResponse(response),
        agent: response.agent,
        timestamp: new Date().toISOString()
      };

      setMessages((prev) => [...prev, agentMessage]);
    } catch (error) {
      const errorText =
        error instanceof Error ? error.message : "Unknown error";
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-e`,
          type: "agent",
          text: `⚠️ ${errorText}`,
          agent: "error",
          timestamp: new Date().toISOString()
        }
      ]);
    } finally {
      setLoading(false);
    }
  }

  return { messages, loading, submit };
}

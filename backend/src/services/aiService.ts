import axios from "axios";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

interface GroqChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface HistoryTurn {
  user: string;
  assistant: string;
}

const MAX_HISTORY_TURNS = 6;
const conversationHistory: HistoryTurn[] = [];

function historyAsMessages(): GroqChatMessage[] {
  return conversationHistory.flatMap((turn) => [
    { role: "user" as const, content: turn.user },
    { role: "assistant" as const, content: turn.assistant }
  ]);
}

function pushHistory(user: string, assistant: string): void {
  conversationHistory.push({ user, assistant });
  if (conversationHistory.length > MAX_HISTORY_TURNS) {
    conversationHistory.splice(0, conversationHistory.length - MAX_HISTORY_TURNS);
  }
}

async function callGroq(messages: GroqChatMessage[], temperature = 0.4): Promise<string> {
  const groqApiKey = process.env.GROQ_API_KEY;
  const groqModel = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

  if (!groqApiKey) {
    throw new Error("GROQ_API_KEY is missing");
  }

  const response = await axios.post(
    GROQ_URL,
    {
      model: groqModel,
      temperature,
      messages
    },
    {
      headers: {
        Authorization: `Bearer ${groqApiKey}`,
        "Content-Type": "application/json"
      },
      timeout: 20000
    }
  );

  const text = response.data?.choices?.[0]?.message?.content;
  if (typeof text === "string" && text.trim()) {
    return text.trim();
  }

  throw new Error("Groq returned an empty response");
}

export async function summarizeWithGroq(options: {
  task: string;
  input: string;
  fallback: string;
  maxWords?: number;
}): Promise<string> {
  const { task, input, fallback, maxWords = 120 } = options;

  try {
    return await callGroq(
      [
        {
          role: "system",
          content:
            "You are Omni AI. Write concise, actionable summaries. Avoid markdown tables."
        },
        {
          role: "user",
          content: [
            `Task: ${task}`,
            `Limit: ${maxWords} words`,
            "Input:",
            input
          ].join("\n")
        }
      ],
      0.3
    );
  } catch {
    return fallback;
  }
}

export async function generateAssistantResponse(message: string): Promise<string> {
  const normalized = message.trim();

  if (!normalized) {
    return "Send a message or slash command like /news technology, /weather London, or /read notes.txt.";
  }

  if (!process.env.GROQ_API_KEY) {
    return [
      "Groq API key is missing.",
      "Set GROQ_API_KEY in backend/.env.",
      `Echo: ${normalized}`
    ].join("\n");
  }

  try {
    const response = await callGroq(
      [
        {
          role: "system",
          content:
            "You are Omni AI, a concise assistant for file operations, research, weather, communication, and analytics."
        },
        ...historyAsMessages(),
        { role: "user", content: normalized }
      ],
      0.4
    );

    pushHistory(normalized, response);
    return response;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const detail = typeof error.response?.data === "string" ? error.response.data : "Request failed";
      return `Groq request failed (${status ?? "no-status"}): ${detail}`;
    }

    return error instanceof Error ? error.message : "Unexpected AI service error";
  }
}

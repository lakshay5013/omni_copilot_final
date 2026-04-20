import { getAgentByCommand } from "../services/agentService";

export interface ParsedCommand {
  agent: string;
  action: string;
  params: Record<string, unknown>;
  rawInput: string;
}

export function parseCommand(input: string): ParsedCommand {
  const trimmed = input.trim();

  if (!trimmed) {
    return {
      agent: "ai-assistant",
      action: "chat",
      params: { message: "" },
      rawInput: input
    };
  }

  if (trimmed.startsWith("/")) {
    const parts = trimmed.slice(1).split(" ").filter(Boolean);
    const command = (parts[0] ?? "chat").toLowerCase();
    const args = parts.slice(1);
    const mapped = getAgentByCommand(command);

    return {
      agent: mapped?.id ?? "ai-assistant",
      action: command,
      params: {
        args,
        raw: args.join(" "),
        command
      },
      rawInput: input
    };
  }

  return {
    agent: "ai-assistant",
    action: "chat",
    params: { message: input },
    rawInput: input
  };
}

import { AgentResult } from "../types";

export function ok(agent: string, data: unknown, message?: string): AgentResult {
  return {
    success: true,
    agent,
    message,
    data
  };
}

export function fail(agent: string, error: string): AgentResult {
  return {
    success: false,
    agent,
    error
  };
}

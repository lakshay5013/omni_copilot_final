export interface Command {
  rawInput: string;
  action: string;
  agent: string;
  params: Record<string, unknown>;
}

import { AgentBrowser } from "./AgentBrowser";
import { FileManager } from "./FileManager";

interface DashboardProps {
  onRunCommand?: (command: string) => void;
  disabled?: boolean;
}

export function Dashboard({ onRunCommand, disabled }: DashboardProps) {
  return (
    <div className="space-y-6">
      <AgentBrowser onRunCommand={onRunCommand} disabled={disabled} />
      <FileManager />
    </div>
  );
}

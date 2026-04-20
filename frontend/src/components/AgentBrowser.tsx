import { useAgent } from "../hooks/useAgent";

interface AgentBrowserProps {
  onRunCommand?: (command: string) => void;
  disabled?: boolean;
}

const defaultArgs: Record<string, string> = {
  "read": "package.json",
  "edit": "sample.txt Hello Omni AI!",
  "analyze-file": "package.json",
  "convert": "package.json csv",
  "dir": ".",
  "find-file": "package",
  "merge": "file1.txt file2.txt",
  "file-op": "copy sample.txt copy.txt",
  "desktop-read": "Projects/today.md",
  "d-read": "Projects/today.md",
  "d-list": "Projects",
  "news": "technology",
  "research": "AI capabilities",
  "summarize": "The future of AI is very promising...",
  "scrape": "https://example.com",
  "trends": "",
  "news-filter": "technology AI",
  "kb": "react",
  "verify-source": "https://reuters.com",
  "weather": "London",
  "forecast": "New York",
  "aqi": "Los Angeles",
  "timezone": "Tokyo",
  "geo": "Paris",
  "email-draft": "team@example.com Update professional",
  "email-send": "team@example.com Status Everything is green",
  "email-summary": "Did you finish the task? Yes, all done.",
  "email-classify": "Please find the invoice attached.",
  "invite": "team@example.com 2026-05-01 10:00 Planning",
  "followup": "our recent project meeting",
  "analyze-data": "120 132 128 141 150 147",
  "chart": "line 120 132 128 141 150 147",
  "profile-csv": "data.csv",
  "outliers": "10 12 11 15 10 100",
  "aggregate": "sum 10 20 30",
  "report": "Status Report All systems operational.",
  "insights": "We saw a 20% increase in productivity this week.",
  "chat": "Hello, what can you help me with?",
  "schedule": "Team Sync 2026-05-01T10:00:00Z",
  "note": "A quick note for my records.",
  "image": "logo.png metadata",
  "tts": "Hello from Omni AI",
  "audio": "sample.mp3 analyze",
  "translate": "Hello World es"
};

export function AgentBrowser({ onRunCommand, disabled }: AgentBrowserProps) {
  const { agents, loading, error } = useAgent();

  if (loading) {
    return <section className="rounded-2xl border border-white/15 bg-slate-900/65 p-4 text-slate-200">Loading agents...</section>;
  }

  if (error) {
    return (
      <section className="rounded-2xl border border-white/15 bg-slate-900/65 p-4">
        <h2 className="text-lg font-semibold text-white">Agent Browser</h2>
        <p className="mt-2 text-sm text-red-400">{error}</p>
        <p className="mt-1 text-xs text-slate-400">Make sure the backend is running on the correct port.</p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-white/15 bg-slate-900/65 p-4">
      <h2 className="text-lg font-semibold text-white">Agent Browser</h2>
      <p className="text-sm text-slate-300">Total agents: {agents.length} — Click an agent to run it</p>
      <div className="mt-3 grid grid-cols-1 gap-2 h-[380px] overflow-y-auto pr-1 sm:grid-cols-2">
        {agents.map((agent) => (
          <button
            key={agent.id}
            disabled={disabled}
            onClick={() => {
              const cmd = agent.commands?.[0];
              if (cmd && onRunCommand) {
                const arg = defaultArgs[cmd] ? ` ${defaultArgs[cmd]}` : "";
                onRunCommand(`/${cmd}${arg}`);
              }
            }}
            className="rounded-xl border border-white/10 bg-black/20 p-3 text-left transition hover:border-cyan-300/30 hover:bg-cyan-200/5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <h3 className="text-sm font-semibold text-white">{agent.name}</h3>
            <p className="text-xs text-slate-300">{agent.description}</p>
            <div className="mt-1 flex items-center gap-2">
              <span className="inline-block text-[11px] uppercase tracking-widest text-cyan-200">{agent.category}</span>
              <span className="text-[10px] text-slate-400">/{agent.commands?.[0]}</span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

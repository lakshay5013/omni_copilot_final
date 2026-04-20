interface QuickCommandsProps {
  onPick: (command: string) => void;
  onSubmit?: (command: string) => void;
  disabled?: boolean;
}

const commandGroups = [
  {
    title: "Research",
    commands: [
      "/news technology 5",
      "/trends",
      "/research agentic AI for support automation",
      "/summarize Paste your article or notes here"
    ]
  },
  {
    title: "Utility",
    commands: [
      "/weather Chandigarh",
      "/timezone Tokyo",
      "/d-list Projects",
      "/d-read Projects/today.md",
      "/email-draft manager@example.com ProjectUpdate professional",
      "/report WeeklyStatus Completed sprint goals and closed blockers"
    ]
  }
];

export function QuickCommands({ onPick, onSubmit, disabled }: QuickCommandsProps) {
  function handleClick(command: string) {
    if (onSubmit) {
      onSubmit(command);
    } else {
      onPick(command);
    }
  }

  return (
    <div className="mt-4 rounded-xl border border-white/15 bg-black/20 p-3">
      <h3 className="text-sm font-semibold text-white">Quick Commands</h3>
      <div className="mt-3 space-y-3">
        {commandGroups.map((group) => (
          <div key={group.title}>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-slate-400">{group.title}</p>
            <div className="flex flex-wrap gap-2">
              {group.commands.map((command) => (
                <button
                  key={command}
                  disabled={disabled}
                  className="rounded-full border border-cyan-300/30 bg-cyan-200/10 px-3 py-1 text-xs text-cyan-100 transition hover:bg-cyan-200/20 disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={() => handleClick(command)}
                >
                  {command}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

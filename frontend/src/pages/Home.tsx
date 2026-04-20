import { useEffect, useMemo, useState } from "react";
import { ChatInterface } from "../components/ChatInterface";
import { useChat } from "../hooks/useChat";
import { disconnectGoogleAuth, getGoogleAuthStatus } from "../services/authService";

export function Home() {
  const { messages, loading, submit } = useChat();
  const [authLoading, setAuthLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [connectedEmail, setConnectedEmail] = useState<string | null>(null);
  const [authUrl, setAuthUrl] = useState("http://localhost:5000/auth/google");

  useEffect(() => {
    let active = true;

    async function loadAuthStatus() {
      try {
        const status = await getGoogleAuthStatus();
        if (!active) {
          return;
        }

        setConnected(Boolean(status.connected));
        setConnectedEmail(status.email || null);
      } catch {
        if (!active) {
          return;
        }

        setConnected(false);
        setConnectedEmail(null);
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    }

    loadAuthStatus();

    if (typeof window !== "undefined") {
      setAuthUrl(`${window.location.protocol}//${window.location.hostname}:5000/auth/google`);
    }

    return () => {
      active = false;
    };
  }, []);

  function openGoogleAuth() {
    window.location.href = authUrl;
  }

  async function handleDisconnect() {
    try {
      await disconnectGoogleAuth();
      setConnected(false);
      setConnectedEmail(null);
    } catch {
      // Keep UI stable; status will be refreshed on reload.
    }
  }

  const chatLocked = authLoading || !connected;
  const quickActions = [
    {
      category: "Research",
      actions: [
        { label: "Fetch top tech news", command: "/news technology 5" },
        { label: "See global AI trends", command: "/trends" }
      ]
    },
    {
      category: "Utility",
      actions: [
        { label: "Check Chandigarh weather", command: "/weather Chandigarh" },
        { label: "Get Tokyo timezone", command: "/timezone Tokyo" },
        { label: "List D drive Projects folder", command: "/d-list Projects" }
      ]
    }
  ];
  const recentPrompts = useMemo(() => {
    const userTexts = messages
      .filter((message) => message.type === "user")
      .map((message) => message.text.trim())
      .filter(Boolean);

    const uniqueRecent = [...new Set(userTexts.reverse())];
    return uniqueRecent.slice(0, 5);
  }, [messages]);

  return (
    <main className="flex h-[calc(100vh-56px)] bg-gradient-to-br from-[#0f172a] via-[#020617] to-black">
      <aside className="hidden w-72 border-r border-white/10 bg-slate-950/40 backdrop-blur-xl md:flex md:flex-col md:overflow-y-auto">
        <div className="flex-1 space-y-8 p-6">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.9)]" />
            <h1 className="text-lg font-bold text-white">OmniCopilot</h1>
          </div>

          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">Integrations</h3>
            <div className="grid grid-cols-3 gap-2">
              {["Gmail", "Calendar", "Drive", "Zoom", "Discord", "Forms"].map((tool) => (
                <div
                  key={tool}
                  className="group flex flex-col items-center gap-1 rounded-lg border border-white/10 bg-white/5 p-3 text-center transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-300/40 hover:bg-white/10 hover:shadow-[0_8px_24px_rgba(6,182,212,0.16)]"
                >
                  <div className="h-2 w-2 rounded-full bg-green-400 shadow-[0_0_6px_rgba(74,222,128,0.8)]" />
                  <span className="text-xs font-medium text-slate-300 group-hover:text-white">{tool}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">Quick Actions</h3>
            <div className="space-y-3">
              {quickActions.map((group) => (
                <div key={group.category} className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">{group.category}</p>
                  {group.actions.map((action) => (
                    <button
                      key={action.label}
                      onClick={() => {
                        if (!chatLocked) {
                          submit(action.command);
                        }
                      }}
                      disabled={chatLocked}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-left text-xs font-medium text-slate-300 transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-300/40 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">Recent Chats</h3>
            <div className="space-y-1">
              {!recentPrompts.length && (
                <div className="rounded-lg border border-dashed border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-500">
                  No recent prompts yet.
                </div>
              )}
              {recentPrompts.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => {
                    if (!chatLocked) {
                      submit(prompt);
                    }
                  }}
                  disabled={chatLocked}
                  className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-left text-xs text-slate-300 transition-all duration-300 hover:border-cyan-300/40 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                  title={prompt}
                >
                  {prompt.length > 48 ? `${prompt.slice(0, 48)}...` : prompt}
                </button>
              ))}
            </div>
          </section>
        </div>
      </aside>

      <section className="flex flex-1 flex-col overflow-hidden">
        <div className="border-b border-white/10 bg-slate-950/30 px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-white">Omni Copilot</h2>
              <p className="text-xs text-slate-400">AI Automation Assistant</p>
            </div>
            {connected ? (
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300 backdrop-blur-xl">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                  {connectedEmail ? `Connected: ${connectedEmail}` : "Connected"}
                </div>
                <button
                  onClick={handleDisconnect}
                  className="inline-flex items-center gap-2 rounded-full border border-rose-300/40 bg-rose-300/20 px-3 py-1 text-xs font-semibold text-rose-100 backdrop-blur-xl transition-all hover:bg-rose-300/30"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button
                onClick={openGoogleAuth}
                className="inline-flex items-center gap-2 rounded-full border border-cyan-300/40 bg-cyan-300/20 px-3 py-1 text-xs font-semibold text-cyan-100 backdrop-blur-xl transition-all hover:bg-cyan-300/30"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
                Connect Google
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <ChatInterface
            messages={messages}
            loading={loading}
            submit={submit}
            disabled={chatLocked}
            disabledMessage={
              authLoading
                ? "Checking Google connection..."
                : "Please connect your Google account first. After that, all automations run on the same connected account."
            }
          />
        </div>
      </section>
    </main>
  );
}

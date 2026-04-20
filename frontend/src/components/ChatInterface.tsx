import { FormEvent, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ChatMessage } from "../hooks/useChat";

interface ChatInterfaceProps {
  messages: ChatMessage[];
  loading: boolean;
  submit: (message: string) => Promise<void>;
  disabled?: boolean;
  disabledMessage?: string;
}

export function ChatInterface({ messages, loading, submit, disabled = false, disabledMessage }: ChatInterfaceProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const canPickDesktopFile = typeof window !== "undefined" && typeof window.omniDesktop?.pickDesktopFile === "function";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const value = inputRef.current?.value ?? "";
    if (!value.trim()) {
      return;
    }

    if (inputRef.current) {
      inputRef.current.value = "";
    }

    if (disabled) {
      return;
    }

    await submit(value);
  }

  async function handlePickDesktopFile() {
    const desktopApi = window.omniDesktop;
    if (disabled || loading || !desktopApi) {
      return;
    }

    const picked = await desktopApi.pickDesktopFile();
    if (picked.canceled || !picked.relativePath) {
      return;
    }

    if (inputRef.current) {
      inputRef.current.value = "";
    }

    await submit(`/desktop-read ${picked.relativePath}`);
  }

  return (
    <section>
      <header>
        <h2 className="text-2xl font-bold text-white">Omni AI Chatbot</h2>
        <p className="mt-1 text-sm text-slate-300">
          40+ specialized agents for file operations, research, weather, communication, and analytics.
        </p>
      </header>

      <div className="mt-4 flex max-h-[420px] flex-col gap-3 overflow-y-auto pr-1">
        {disabled && (
          <div className="rounded-xl border border-amber-300/35 bg-amber-200/10 p-4 text-amber-100">
            <h3 className="font-medium text-amber-50">Google Account Required</h3>
            <p className="text-sm">{disabledMessage || "Connect your Google account first to start chat and run automations."}</p>
          </div>
        )}

        {!messages.length && (
          <div className="rounded-xl border border-dashed border-white/20 bg-black/20 p-4 text-slate-300">
            <h3 className="font-medium text-white">Start with a slash command</h3>
            <p className="text-sm">Try /d-list Projects or type: in D drive tell me content of Projects folder</p>
          </div>
        )}

        {messages.map((message) => (
          <article
            key={message.id}
            className={`max-w-[90%] rounded-xl border p-3 ${message.type === "user"
                ? "ml-auto border-cyan-300/40 bg-cyan-300/20"
                : "border-white/15 bg-white/10"
              }`}
          >
            {message.agent && message.agent !== "error" && (
              <span className="mb-1 inline-block text-[11px] uppercase tracking-widest text-cyan-200">
                {message.agent}
              </span>
            )}
            {message.agent === "error" && (
              <span className="mb-1 inline-block text-[11px] uppercase tracking-widest text-red-400">
                error
              </span>
            )}
            <pre className="mono whitespace-pre-wrap break-words text-xs text-slate-100">{message.text}</pre>
          </article>
        ))}
      </div>

      <form className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_auto]" onSubmit={handleSubmit}>
        <input
          ref={inputRef}
          placeholder={disabled ? "Connect Google account to start chat..." : "Type command or ask anything..."}
          disabled={loading || disabled}
          className="rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-400 focus:border-cyan-300/50"
        />
        {canPickDesktopFile && (
          <Button
            type="button"
            variant="ghost"
            onClick={handlePickDesktopFile}
            disabled={loading || disabled}
            className="h-auto rounded-xl border border-cyan-300/40 bg-cyan-300/20 px-4 py-3 font-semibold text-cyan-50 hover:bg-cyan-300/30"
          >
            Pick D Drive File
          </Button>
        )}
        <Button
          type="submit"
          variant="ghost"
          disabled={loading || disabled}
          className="h-auto rounded-xl border border-white/15 bg-white/90 px-5 py-3 font-semibold text-black hover:bg-white"
        >
          {loading ? "Running..." : "Send"}
        </Button>
      </form>
    </section>
  );
}

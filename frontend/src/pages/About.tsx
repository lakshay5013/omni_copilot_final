export function About() {
  return (
    <section className="container py-10">
      <div className="rounded-2xl border border-white/15 bg-slate-900/70 p-6">
        <h2 className="text-2xl font-bold text-white">About Omni AI</h2>
        <p className="mt-3 text-slate-200">
          Omni AI is a modular chatbot workspace with 40+ specialist agents grouped by file operations,
          research, weather, communication, analytics, and utilities.
        </p>
        <p className="mt-3 text-slate-300">
          The architecture is optimized for rapid extension: add a command mapping, implement a controller,
          and the new agent appears instantly in the browser.
        </p>
      </div>
    </section>
  );
}

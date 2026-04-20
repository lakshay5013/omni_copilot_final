export function Settings() {
  return (
    <section className="container py-10">
      <div className="rounded-2xl border border-white/15 bg-slate-900/70 p-6">
        <h2 className="text-2xl font-bold text-white">Settings</h2>
        <p className="mt-2 text-slate-300">Configure API keys and model preferences with environment variables.</p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-slate-200">
          <li>VITE_API_URL for backend endpoint</li>
          <li>OPENAI_API_KEY and NEWS_API_KEY on backend</li>
          <li>SMTP credentials for email sending</li>
        </ul>
      </div>
    </section>
  );
}

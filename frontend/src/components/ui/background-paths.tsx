"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

const features = [
  {
    title: "Natural Language Actions",
    description: "Turn chat into execution with AI-driven intent detection and tool routing."
  },
  {
    title: "Connected Workflows",
    description: "Email, Drive, Calendar, Zoom, and Discord automation from one unified copilot."
  },
  {
    title: "Human-in-the-Loop",
    description: "Omni Copilot asks for missing parameters before executing sensitive operations."
  }
];

const integrations = ["Gmail", "Google Drive", "Google Calendar", "Zoom", "Discord", "Google Forms"];



export function BackgroundPaths({
  title = "Omni AI",
  onDiscover
}: {
  title?: string;
  onDiscover?: () => void;
}) {
  const words = title.split(" ");

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-gradient-to-b from-[#020617] via-[#030712] to-black pt-16">
      <div className="pointer-events-none absolute -left-28 top-10 h-72 w-72 rounded-full bg-cyan-500/20 blur-[90px]" />
      <div className="pointer-events-none absolute -right-28 top-36 h-96 w-96 rounded-full bg-blue-600/20 blur-[110px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-indigo-500/10 blur-[120px]" />

      <div className="relative z-10 container mx-auto px-4 pb-16 md:px-6 md:pb-24">
        <section className="mx-auto max-w-5xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.5 }}
            className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium tracking-wide text-slate-300 backdrop-blur-xl"
          >
            <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.9)]" />
            Autonomous AI Workflow Platform
          </motion.div>

          <h1 className="mb-6 text-5xl font-bold tracking-tight sm:text-6xl md:mb-8 md:text-8xl">
            {words.map((word, wordIndex) => (
              <span key={wordIndex} className="mr-4 inline-block last:mr-0">
                {word.split("").map((letter, letterIndex) => (
                  <motion.span
                    key={`${wordIndex}-${letterIndex}`}
                    initial={{ y: 90, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{
                      delay: wordIndex * 0.1 + letterIndex * 0.03,
                      type: "spring",
                      stiffness: 150,
                      damping: 24
                    }}
                    className="inline-block bg-gradient-to-r from-white via-cyan-200 to-blue-300 bg-clip-text text-transparent"
                  >
                    {letter}
                  </motion.span>
                ))}
              </span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="mx-auto mb-10 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg"
          >
            Build, automate, and execute workflows in plain language.
            <span className="ml-1 bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent">
              Omni Copilot
            </span>
            transforms intent into real actions across your apps.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.45, delay: 0.15 }}
            className="flex flex-col items-center justify-center gap-4 sm:flex-row"
          >
            <div className="group relative inline-block overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-500/80 to-blue-500/80 p-px shadow-[0_0_30px_rgba(56,189,248,0.35)] transition-shadow duration-300 hover:shadow-[0_0_44px_rgba(59,130,246,0.45)]">
              <Button
                variant="ghost"
                onClick={onDiscover}
                className="rounded-[0.95rem] border border-white/10 bg-slate-950/90 px-8 py-6 text-lg font-semibold text-white backdrop-blur-md transition-all duration-300 hover:scale-[1.03] hover:bg-slate-900"
              >
                Launch Omni Copilot
                <span className="ml-2 transition-transform duration-300 group-hover:translate-x-1">-&gt;</span>
              </Button>
            </div>

            <Button
              variant="ghost"
              className="rounded-2xl border border-white/20 bg-white/5 px-8 py-6 text-base font-semibold text-slate-100 backdrop-blur-xl transition-all duration-300 hover:scale-[1.03] hover:bg-white/10"
            >
              View Integrations
            </Button>
          </motion.div>
        </section>

        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6 }}
          className="mx-auto mt-14 grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {features.map((feature, idx) => (
            <motion.article
              key={feature.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              className="group rounded-2xl border border-white/10 bg-white/[0.06] p-6 text-left backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:scale-[1.01] hover:border-cyan-300/35 hover:shadow-[0_16px_45px_rgba(6,182,212,0.18)]"
            >
              <h3 className="mb-3 text-lg font-semibold text-white">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-slate-300">{feature.description}</p>
            </motion.article>
          ))}
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65 }}
          className="mx-auto mt-12 max-w-6xl rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-2xl md:p-8"
        >
          <div className="mb-6 flex flex-col items-start justify-between gap-3 text-left sm:flex-row sm:items-center">
            <h2 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
              Integrations Built For
              <span className="ml-2 bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent">
                Action
              </span>
            </h2>
            <p className="text-sm text-slate-300">Connect once. Automate everything.</p>
          </div>

          <div className="grid gap-3 text-left sm:grid-cols-2 lg:grid-cols-3">
            {integrations.map((integration, idx) => (
              <motion.div
                key={integration}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="rounded-xl border border-white/10 bg-slate-950/50 px-4 py-3 text-sm font-medium text-slate-200 backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-300/40 hover:text-white hover:shadow-[0_10px_30px_rgba(14,116,144,0.24)]"
              >
                {integration}
              </motion.div>
            ))}
          </div>
        </motion.section>
      </div>
    </div>
  );
}

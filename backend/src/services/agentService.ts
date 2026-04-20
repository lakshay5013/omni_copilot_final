import { AgentDefinition } from "../types";

export const AGENT_CATALOG: AgentDefinition[] = [
  { id: "file-reader", name: "File Reader", description: "Read local files", category: "file", commands: ["read"] },
  { id: "file-editor", name: "File Editor", description: "Edit file content", category: "file", commands: ["edit"] },
  { id: "file-analyzer", name: "File Analyzer", description: "Summarize file statistics", category: "file", commands: ["analyze-file"] },
  { id: "file-converter", name: "File Converter", description: "Convert between formats", category: "file", commands: ["convert"] },
  { id: "directory-manager", name: "Directory Manager", description: "List directories", category: "file", commands: ["dir"] },
  { id: "file-search", name: "File Search", description: "Search file names", category: "file", commands: ["find-file"] },
  { id: "file-merger", name: "File Merger", description: "Merge text files", category: "file", commands: ["merge"] },
  { id: "file-manager", name: "File Manager", description: "Move/copy/delete/rename files", category: "file", commands: ["file-op"] },
  { id: "desktop-file-reader", name: "D Drive Reader", description: "Read, list, and write files in D drive", category: "file", commands: ["desktop-read", "d-read", "d-list", "d-write"] },

  { id: "news-fetcher", name: "News Fetcher", description: "Get top headlines", category: "news", commands: ["news"] },
  { id: "research-agent", name: "Research Agent", description: "Topic research synthesis", category: "research", commands: ["research"] },
  { id: "article-summarizer", name: "Article Summarizer", description: "Summarize long text", category: "research", commands: ["summarize"] },
  { id: "web-scraper", name: "Web Scraper", description: "Fetch webpage text", category: "research", commands: ["scrape"] },
  { id: "trend-analyzer", name: "Trend Analyzer", description: "Highlight major trends", category: "news", commands: ["trends"] },
  { id: "news-filter", name: "News Filter", description: "Filter news feed", category: "news", commands: ["news-filter"] },
  { id: "knowledge-base", name: "Knowledge Base", description: "Retrieve curated references", category: "research", commands: ["kb"] },
  { id: "source-verifier", name: "Source Verifier", description: "Check source credibility", category: "research", commands: ["verify-source"] },

  { id: "weather-fetcher", name: "Weather Fetcher", description: "Current weather", category: "weather", commands: ["weather"] },
  { id: "forecast-agent", name: "Forecast Agent", description: "Multi-day forecast", category: "weather", commands: ["forecast"] },
  { id: "air-quality-agent", name: "Air Quality Agent", description: "AQI insights", category: "weather", commands: ["aqi"] },
  { id: "timezone-agent", name: "Timezone Agent", description: "City timezone", category: "weather", commands: ["timezone"] },
  { id: "geo-lookup", name: "Geo Lookup", description: "Geocoding utility", category: "weather", commands: ["geo"] },

  { id: "email-composer", name: "Email Composer", description: "Draft email", category: "email", commands: ["email-draft"] },
  { id: "email-sender", name: "Email Sender", description: "Send via SMTP", category: "email", commands: ["email-send"] },
  { id: "email-summarizer", name: "Email Summarizer", description: "Summarize threads", category: "email", commands: ["email-summary"] },
  { id: "email-classifier", name: "Email Classifier", description: "Classify mail intent", category: "email", commands: ["email-classify"] },
  { id: "meeting-invite-agent", name: "Meeting Invite Agent", description: "Create invites", category: "email", commands: ["invite"] },
  { id: "followup-agent", name: "Follow-up Agent", description: "Generate follow-ups", category: "email", commands: ["followup"] },

  { id: "data-analyzer", name: "Data Analyzer", description: "Basic statistics", category: "data", commands: ["analyze-data"] },
  { id: "chart-generator", name: "Chart Generator", description: "Chart-ready series", category: "data", commands: ["chart"] },
  { id: "csv-profiler", name: "CSV Profiler", description: "Detect column patterns", category: "data", commands: ["profile-csv"] },
  { id: "anomaly-detector", name: "Anomaly Detector", description: "Detect outliers", category: "data", commands: ["outliers"] },
  { id: "aggregation-agent", name: "Aggregation Agent", description: "Aggregate records", category: "data", commands: ["aggregate"] },
  { id: "report-generator", name: "Report Generator", description: "Generate reports", category: "data", commands: ["report"] },
  { id: "insight-agent", name: "Insight Agent", description: "Insight extraction", category: "data", commands: ["insights"] },

  { id: "ai-assistant", name: "AI Assistant", description: "Primary assistant", category: "utility", commands: ["chat"] },
  { id: "scheduler", name: "Scheduler", description: "Schedule tasks", category: "utility", commands: ["schedule"] },
  { id: "note-taker", name: "Note Taker", description: "Capture notes", category: "utility", commands: ["note"] },
  { id: "image-processor", name: "Image Processor", description: "Image operations", category: "utility", commands: ["image"] },
  { id: "tts-agent", name: "TTS Agent", description: "Text to speech", category: "utility", commands: ["tts"] },
  { id: "audio-processor", name: "Audio Processor", description: "Audio operations", category: "utility", commands: ["audio"] },
  { id: "translator", name: "Translator", description: "Translate content", category: "utility", commands: ["translate"] }
];

export function getAgentByCommand(command: string): AgentDefinition | undefined {
  const normalized = command.toLowerCase();
  return AGENT_CATALOG.find((agent) => agent.commands.includes(normalized));
}

export function getAllAgents(): AgentDefinition[] {
  return AGENT_CATALOG;
}

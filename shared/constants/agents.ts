import { Agent } from "../types/Agent";

export const agents: Agent[] = [
  { id: "file-reader", name: "File Reader", description: "Read files", category: "file", commands: ["read"] },
  { id: "file-editor", name: "File Editor", description: "Edit files", category: "file", commands: ["edit"] },
  { id: "file-analyzer", name: "File Analyzer", description: "Analyze files", category: "file", commands: ["analyze-file"] },
  { id: "file-converter", name: "File Converter", description: "Convert formats", category: "file", commands: ["convert"] },
  { id: "directory-manager", name: "Directory Manager", description: "List directory contents", category: "file", commands: ["dir"] },
  { id: "file-search", name: "File Search", description: "Search files", category: "file", commands: ["find-file"] },
  { id: "file-merger", name: "File Merger", description: "Merge files", category: "file", commands: ["merge"] },
  { id: "file-manager", name: "File Manager", description: "Move/rename/copy/delete", category: "file", commands: ["file-op"] },

  { id: "news-fetcher", name: "News Fetcher", description: "Top headlines", category: "news", commands: ["news"] },
  { id: "research-agent", name: "Research Agent", description: "Topic research", category: "research", commands: ["research"] },
  { id: "article-summarizer", name: "Article Summarizer", description: "Summarize text", category: "research", commands: ["summarize"] },
  { id: "web-scraper", name: "Web Scraper", description: "Extract web text", category: "research", commands: ["scrape"] },
  { id: "trend-analyzer", name: "Trend Analyzer", description: "Find trends", category: "news", commands: ["trends"] },
  { id: "news-filter", name: "News Filter", description: "Filter feed", category: "news", commands: ["news-filter"] },
  { id: "knowledge-base", name: "Knowledge Base", description: "Knowledge retrieval", category: "research", commands: ["kb"] },
  { id: "source-verifier", name: "Source Verifier", description: "Verify sources", category: "research", commands: ["verify-source"] },

  { id: "weather-fetcher", name: "Weather Fetcher", description: "Current weather", category: "weather", commands: ["weather"] },
  { id: "forecast-agent", name: "Forecast Agent", description: "Weather forecast", category: "weather", commands: ["forecast"] },
  { id: "air-quality-agent", name: "Air Quality Agent", description: "Air quality", category: "weather", commands: ["aqi"] },
  { id: "timezone-agent", name: "Timezone Agent", description: "Timezones", category: "weather", commands: ["timezone"] },
  { id: "geo-lookup", name: "Geo Lookup", description: "Geolocation", category: "weather", commands: ["geo"] },

  { id: "email-composer", name: "Email Composer", description: "Compose email", category: "email", commands: ["email-draft"] },
  { id: "email-sender", name: "Email Sender", description: "Send email", category: "email", commands: ["email-send"] },
  { id: "email-summarizer", name: "Email Summarizer", description: "Summarize email", category: "email", commands: ["email-summary"] },
  { id: "email-classifier", name: "Email Classifier", description: "Classify email", category: "email", commands: ["email-classify"] },
  { id: "meeting-invite-agent", name: "Meeting Invite Agent", description: "Meeting invites", category: "email", commands: ["invite"] },
  { id: "followup-agent", name: "Follow-up Agent", description: "Follow-ups", category: "email", commands: ["followup"] },

  { id: "data-analyzer", name: "Data Analyzer", description: "Stats", category: "data", commands: ["analyze-data"] },
  { id: "chart-generator", name: "Chart Generator", description: "Chart data", category: "data", commands: ["chart"] },
  { id: "csv-profiler", name: "CSV Profiler", description: "CSV profiling", category: "data", commands: ["profile-csv"] },
  { id: "anomaly-detector", name: "Anomaly Detector", description: "Outlier detection", category: "data", commands: ["outliers"] },
  { id: "aggregation-agent", name: "Aggregation Agent", description: "Aggregation", category: "data", commands: ["aggregate"] },
  { id: "report-generator", name: "Report Generator", description: "Generate reports", category: "data", commands: ["report"] },
  { id: "insight-agent", name: "Insight Agent", description: "Insights", category: "data", commands: ["insights"] },

  { id: "ai-assistant", name: "AI Assistant", description: "Main assistant", category: "utility", commands: ["chat"] },
  { id: "scheduler", name: "Scheduler", description: "Task scheduling", category: "utility", commands: ["schedule"] },
  { id: "note-taker", name: "Note Taker", description: "Take notes", category: "utility", commands: ["note"] },
  { id: "image-processor", name: "Image Processor", description: "Image edits", category: "utility", commands: ["image"] },
  { id: "tts-agent", name: "TTS Agent", description: "Text to speech", category: "utility", commands: ["tts"] },
  { id: "audio-processor", name: "Audio Processor", description: "Audio tools", category: "utility", commands: ["audio"] },
  { id: "translator", name: "Translator", description: "Language translation", category: "utility", commands: ["translate"] }
];

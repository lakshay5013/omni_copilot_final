/**
 * Converts a backend AgentResult into a human-readable string.
 * Handles every agent type so the chat never shows raw JSON.
 */
export function formatAgentResponse(response: any): string {
  if (!response) return "No response received.";

  // Error responses
  if (!response.success) {
    return `⚠️ Error: ${response.error || "Something went wrong."}`;
  }

  const agent: string = response.agent || "";
  const data: any = response.data;
  const message: string = response.message || "";

  // If there's no data, use the message
  if (!data && message) return message;
  if (!data) return "Done.";

  switch (agent) {
    // ── AI Assistant ──
    case "ai-assistant":
      return typeof data.response === "string" ? data.response : stringify(data);

    // ── File Operations ──
    case "file-reader":
      return buildLines(
        `📄 **${data.filename}** (${data.format}, ${data.size} bytes)`,
        data.aiSummary ? `\n${data.aiSummary}` : "",
        data.content ? `\n\`\`\`\n${truncate(data.content, 1500)}\n\`\`\`` : ""
      );

    case "file-editor":
      return `✅ File **${data.filename}** updated (${data.contentLength} characters).`;

    case "file-analyzer":
      return buildLines(
        `📊 ${data.summary}`,
        ...(data.insights || []).map((i: string) => `  • ${i}`),
        data.aiSummary ? `\n${data.aiSummary}` : ""
      );

    case "file-search":
      return data.results?.length
        ? `🔍 Found ${data.results.length} file(s):\n${data.results.map((f: string) => `  • ${f}`).join("\n")}`
        : "🔍 No matching files found.";

    case "directory-manager":
      return buildLines(
        `📁 Directories: ${(data.directories || []).join(", ") || "none"}`,
        `📄 Files: ${(data.files || []).join(", ") || "none"}`
      );

    case "file-converter":
      return buildLines(
        `🔄 Converted **${data.source}** to ${data.targetFormat}`,
        `\`\`\`\n${truncate(data.converted, 2000)}\n\`\`\``
      );

    case "file-merger":
      return buildLines(
        `📎 Merged ${data.files?.length || 0} files:`,
        ...(data.files || []).map((f: string) => `  • ${f}`),
        `\n\`\`\`\n${truncate(data.merged, 2000)}\n\`\`\``
      );

    case "file-manager":
      return data.success
        ? `✅ File operation **${data.operation}** completed: ${data.source}${data.destination ? " → " + data.destination : ""}`
        : `❌ File operation failed.`;

    // ── News & Research ──
    case "news-fetcher":
      return buildLines(
        data.aiSummary || "",
        "",
        ...(data.news || []).slice(0, 6).map(
          (item: any, i: number) =>
            `${i + 1}. **${item.title}** (${item.source})\n   ${item.description || "No description"}\n   🔗 ${item.url}`
        )
      );

    case "news-filter":
      return buildLines(
        `📰 ${data.total} result(s) for "${data.keyword || "all"}" in ${data.category}:`,
        ...(data.news || []).slice(0, 6).map(
          (item: any, i: number) => `${i + 1}. **${item.title}** (${item.source})`
        )
      );

    case "research-agent":
      return buildLines(
        `🔬 Research: ${data.research?.topic}`,
        `Depth: ${data.research?.depth}`,
        ...(data.research?.highlights || []).map((h: string) => `  • ${h}`)
      );

    case "article-summarizer":
      return `📝 Summary:\n${data.summary}`;

    case "web-scraper":
      return buildLines(
        `🌐 Scraped ${data.url} (${data.length} chars)`,
        `\n${truncate(data.extractedText, 2000)}`
      );

    case "knowledge-base":
      return buildLines(
        `📚 Knowledge Base: ${data.topic}`,
        ...(data.resources || []).map((r: any) => `  • ${r.topic}: ${r.resource}`)
      );

    case "source-verifier":
      return buildLines(
        `🔎 Source: ${data.sourceUrl}`,
        `Domain: ${data.domain}`,
        `HTTPS: ${data.checks?.https ? "✅" : "❌"}`,
        `Trusted: ${data.checks?.likelyTrusted ? "✅ Likely credible" : "⚠️ Verify manually"}`,
        `Verdict: **${data.verdict}**`
      );

    case "trend-analyzer":
      return buildLines(
        "📈 Current Trends:",
        ...(data.trends || []).map((t: string, i: number) => `  ${i + 1}. ${t}`)
      );

    // ── Weather ──
    case "weather-fetcher":
      if (data.weather?.note) return `🌤️ ${data.weather.note}`;
      const w = data.weather || {};
      return buildLines(
        `🌤️ Weather in **${w.city || "Unknown"}**`,
        `🌡️ Temperature: ${w.temperature}°C`,
        `💧 Humidity: ${w.humidity}%`,
        `💨 Wind: ${w.windSpeed} m/s`,
        `☁️ Condition: ${w.condition} — ${w.description}`,
        data.aiSummary ? `\n${data.aiSummary}` : ""
      );

    case "forecast-agent":
      if (data.note) return `🌦️ ${data.city}: ${data.note}`;
      return buildLines(
        `🌦️ Forecast for **${data.city}**:`,
        ...(data.forecast || []).map(
          (f: any) => `  • ${f.time}: ${f.temp}°C, ${f.condition}`
        )
      );

    case "air-quality-agent":
      if (data.note) return `🏭 ${data.city}: ${data.note}`;
      return `🏭 Air Quality in **${data.city}**: AQI = ${data.aqi}`;

    case "timezone-agent":
      return `🕐 **${data.city}** (${data.timezone})\n   ${data.localTime}`;

    case "geo-lookup":
      if (data.note) return `🗺️ ${data.city}: ${data.note}`;
      return buildLines(
        `🗺️ Geo results for **${data.city}**:`,
        ...(data.results || []).map(
          (r: any) => `  • ${r.name}, ${r.state || ""} ${r.country} (${r.lat}, ${r.lon})`
        )
      );

    // ── Email & Communication ──
    case "email-composer": {
      const e = data.email || {};
      return buildLines(
        `✉️ Draft Email`,
        `To: ${e.to}`,
        `Subject: ${e.subject}`,
        `\n${e.body}`
      );
    }

    case "email-sender":
      return message
        ? `✅ ${message} (ID: ${data.messageId})`
        : `✅ Email sent (ID: ${data.messageId})`;

    case "email-summarizer":
      return `📧 Email Summary:\n${data.summary}`;

    case "email-classifier":
      return `🏷️ Classification: **${data.label}** (confidence: ${(data.confidence * 100).toFixed(0)}%)`;

    case "meeting-invite-agent": {
      const inv = data.invite || {};
      return buildLines(
        `📅 Meeting Invite`,
        `To: ${inv.to}`,
        `Subject: ${inv.subject}`,
        `Starts: ${inv.startsAt}`,
        `Agenda:`,
        ...(inv.agenda || []).map((a: string) => `  • ${a}`)
      );
    }

    case "followup-agent":
      return `📨 Follow-up:\n${data.followup}`;

    case "upload_to_drive":
      if (data.fallback) {
        return buildLines(
          "⚠️ Google Drive API is currently disabled.",
          data.message || "Upload has been stored locally.",
          data.localPath ? `📁 Local queue path: ${data.localPath}` : ""
        );
      }
      return buildLines(
        "✅ File uploaded to Google Drive.",
        data.fileId ? `File ID: ${data.fileId}` : "",
        data.webViewLink ? `Open: ${data.webViewLink}` : ""
      );

    case "schedule_zoom_meeting":
      return buildLines(
        data.instant ? "🎥 Instant Zoom meeting created." : "🎥 Zoom meeting scheduled.",
        data.id ? `Meeting ID: ${data.id}` : "",
        data.startTime ? `Start time: ${data.startTime}` : "",
        data.joinUrl ? `Join link: ${data.joinUrl}` : ""
      );

    case "create_google_form":
      if (data.fallback) {
        return buildLines(
          "⚠️ Google Forms API is currently disabled.",
          data.message || "A local draft has been created instead.",
          data.localPath ? `📄 Draft saved at: ${data.localPath}` : ""
        );
      }
      return buildLines(
        "✅ Google Form created successfully.",
        data.formId ? `Form ID: ${data.formId}` : "",
        data.responderUri ? `Responder link: ${data.responderUri}` : ""
      );

    // ── Data & Analytics ──
    case "data-analyzer": {
      const s = data.statistics || {};
      return buildLines(
        "📊 Statistics:",
        `  Mean: ${s.mean?.toFixed(2)}`,
        `  Median: ${s.median}`,
        `  Mode: ${s.mode}`,
        `  Std Dev: ${s.stdDev?.toFixed(2)}`,
        `  Min: ${s.min}  |  Max: ${s.max}`
      );
    }

    case "chart-generator": {
      const c = data.chart || {};
      return buildLines(
        `📊 Chart (${c.type})`,
        `Labels: ${(c.labels || []).join(", ")}`,
        `Data: ${(c.datasets?.[0]?.data || []).join(", ")}`
      );
    }

    case "csv-profiler":
      return buildLines(
        `📋 CSV Profile: ${data.rows} rows, ${data.columns} columns`,
        ...(data.profile || []).map(
          (p: any) =>
            `  • **${p.column}**: ${p.uniqueCount} unique, ${p.nonEmptyCount} non-empty, ${(p.numericRatio * 100).toFixed(0)}% numeric`
        )
      );

    case "anomaly-detector":
      return buildLines(
        `🔍 Anomaly Detection`,
        `  Mean: ${data.mean?.toFixed(2)}`,
        `  Std Dev: ${data.stdDev?.toFixed(2)}`,
        `  Outliers (${data.outlierCount}): ${(data.outliers || []).join(", ") || "none"}`
      );

    case "aggregation-agent":
      return `📊 ${data.operation}(${(data.values || []).join(", ")}) = **${data.result}**`;

    case "report-generator":
      return data.report || stringify(data);

    case "insight-agent":
      return `💡 Insights:\n${data.insights}`;

    // ── Utility ──
    case "scheduler":
      return `📅 Scheduled **${data.task}** for ${data.scheduledFor} (${data.status})`;

    case "note-taker":
      return data.saved
        ? `📝 Note saved to ${data.notesFile}`
        : "❌ Failed to save note.";

    case "image-processor": {
      const m = data.metadata || {};
      return buildLines(
        `🖼️ Image: ${data.filename} (${data.operation})`,
        `  Size: ${m.size} bytes`,
        `  Extension: ${m.extension}`,
        `  Modified: ${m.modifiedAt}`
      );
    }

    case "tts-agent":
      return buildLines(
        `🔊 TTS: "${data.text}"`,
        data.note || ""
      );

    case "audio-processor":
      return `🎵 Audio: ${data.filename} (${data.operation})\n${data.result}`;

    case "translator":
      return buildLines(
        `🌐 Translation`,
        `  Original: ${data.originalText}`,
        `  Target: ${data.targetLanguage}`,
        `  Result: ${data.translatedText}`
      );

    // ── Fallback ──
    default:
      // Try to find any human-readable message
      if (data.message) return data.message;
      if (data.response) return data.response;
      if (data.summary) return data.summary;
      return stringify(data);
  }
}

function buildLines(...lines: string[]): string {
  return lines.filter(Boolean).join("\n");
}

function truncate(text: string, maxLength: number): string {
  if (!text) return "";
  return text.length > maxLength ? text.slice(0, maxLength) + "\n... (truncated)" : text;
}

function stringify(data: any, indent = 0): string {
  try {
    if (typeof data !== "object" || data === null) {
      return String(data);
    }
    const lines: string[] = [];
    const spaces = " ".repeat(indent);
    for (const [key, value] of Object.entries(data)) {
      if (typeof value === "object" && value !== null) {
        lines.push(`${spaces}• **${key}**:`);
        lines.push(stringify(value, indent + 2));
      } else {
        lines.push(`${spaces}• **${key}**: ${value}`);
      }
    }
    return lines.join("\n");
  } catch {
    return String(data);
  }
}

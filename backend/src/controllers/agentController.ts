import axios from "axios";
import fs from "fs/promises";
import path from "path";
import { AgentResult } from "../types";
import { generateAssistantResponse, summarizeWithGroq } from "../services/aiService";
import { composeEmail, sendEmail } from "../services/emailService";
import { listDirectory, readFileContent, searchFiles, writeFileContent } from "../services/fileService";
import { fetchNews } from "../services/newsService";
import { fetchWeather } from "../services/weatherService";
import { fail, ok } from "../utils/responseFormatter";

const NOTES_DIR = path.join(process.cwd(), "notes");
const DESKTOP_MAX_BYTES = Number(process.env.MAX_UPLOAD_SIZE_MB || 15) * 1024 * 1024;
const DESKTOP_ALLOWED_EXTENSIONS = (process.env.ALLOWED_UPLOAD_EXT || ".txt,.md,.json,.csv")
  .split(",")
  .map((value) => value.trim().toLowerCase());
const D_DRIVE_ROOT = path.resolve(process.env.DRIVE_ACCESS_ROOT || "D:\\");

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asArray(params: Record<string, unknown>): string[] {
  const args = params.args;
  return Array.isArray(args) ? args.map((arg) => String(arg)) : [];
}

function resolveWorkspacePath(relativeOrAbsolute: string): string {
  const baseDir = process.cwd();
  const resolved = path.resolve(baseDir, relativeOrAbsolute);
  if (!resolved.startsWith(baseDir)) {
    throw new Error("Path is outside workspace scope");
  }
  return resolved;
}

function parseNumericArgs(values: string[]): number[] {
  return values.map((item) => Number(item)).filter((value) => Number.isFinite(value));
}

function isSubPathOfRoot(targetPath: string, rootPath: string): boolean {
  const normalizedTarget = path.resolve(targetPath).toLowerCase();
  const resolvedRoot = path.resolve(rootPath).toLowerCase();
  const normalizedRoot = resolvedRoot.replace(/[\\/]+$/, "");
  return normalizedTarget === resolvedRoot || normalizedTarget.startsWith(`${normalizedRoot}${path.sep}`);
}

function resolveDDrivePath(inputPath: string): { driveRoot: string; absolutePath: string } {
  const driveRoot = D_DRIVE_ROOT;
  const normalized = inputPath
    .trim()
    .replace(/^d\s*drive[\\/\s]*/i, "")
    .replace(/^d:[\\/]?/i, "");
  const cleanedPath = normalized
    .replace(/^\/d(?:rive)?[\\/]?/i, "")
    .trim();
  const absolutePath = path.isAbsolute(cleanedPath)
    ? path.resolve(cleanedPath)
    : path.resolve(driveRoot, cleanedPath || ".");

  if (!isSubPathOfRoot(absolutePath, driveRoot)) {
    throw new Error("Path is outside D drive scope");
  }

  return { driveRoot, absolutePath };
}

function parseWritePayload(raw: string): { targetPath: string; content: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  const quotedDouble = trimmed.match(/^"([^"]+)"\s+([\s\S]+)$/);
  if (quotedDouble) {
    return { targetPath: quotedDouble[1].trim(), content: quotedDouble[2] };
  }

  const quotedSingle = trimmed.match(/^'([^']+)'\s+([\s\S]+)$/);
  if (quotedSingle) {
    return { targetPath: quotedSingle[1].trim(), content: quotedSingle[2] };
  }

  const withDelimiter = trimmed.match(/^(.+?)\s+::\s+([\s\S]+)$/);
  if (withDelimiter) {
    return { targetPath: withDelimiter[1].trim(), content: withDelimiter[2] };
  }

  return null;
}

async function readTextFileFlexible(filename: string): Promise<{
  filename: string;
  content: string;
  size: number;
  format: string;
  lastModified: Date;
}> {
  try {
    return await readFileContent(filename);
  } catch {
    const absolute = resolveWorkspacePath(filename);
    const stats = await fs.stat(absolute);
    const content = await fs.readFile(absolute, "utf-8");
    return {
      filename,
      content,
      size: stats.size,
      format: path.extname(filename).toLowerCase(),
      lastModified: stats.mtime
    };
  }
}

export async function fileReader(params: Record<string, unknown>): Promise<AgentResult> {
  try {
    const args = asArray(params);
    const filename = args[0] || asString(params.filename);
    const data = await readTextFileFlexible(filename);
    const snippet = data.content.slice(0, 3000);
    const aiSummary = await summarizeWithGroq({
      task: "Summarize the file content and provide 3 practical insights",
      input: `Filename: ${data.filename}\nFormat: ${data.format}\nContent:\n${snippet}`,
      fallback: `Loaded ${data.filename} (${data.format}, ${data.size} bytes).`
    });

    return ok("file-reader", { ...data, aiSummary });
  } catch (error) {
    return fail("file-reader", error instanceof Error ? error.message : "Failed to read file");
  }
}

export async function fileEditor(params: Record<string, unknown>): Promise<AgentResult> {
  try {
    const args = asArray(params);
    const filename = args[0];
    const content = args.slice(1).join(" ") || asString(params.content);
    await writeFileContent(filename, content);
    return ok("file-editor", { filename, contentLength: content.length }, "File updated successfully");
  } catch (error) {
    return fail("file-editor", error instanceof Error ? error.message : "Failed to edit file");
  }
}

export async function fileAnalyzer(params: Record<string, unknown>): Promise<AgentResult> {
  try {
    const args = asArray(params);
    const filename = args[0];
    const file = await readTextFileFlexible(filename);
    const words = file.content.split(/\s+/).filter(Boolean);

    const basicSummary = `File ${filename} contains ${words.length} words, ${file.content.length} characters, and ${file.content.split("\n").length} lines.`;
    const aiSummary = await summarizeWithGroq({
      task: "Analyze this file and provide a short executive summary",
      input: `Summary stats: ${basicSummary}\nPreview:\n${file.content.slice(0, 3000)}`,
      fallback: basicSummary
    });

    return ok("file-analyzer", {
      summary: `File ${filename} contains ${words.length} words`,
      insights: [
        `Characters: ${file.content.length}`,
        `Lines: ${file.content.split("\n").length}`,
        `Format: ${file.format}`
      ],
      wordCount: words.length,
      aiSummary
    });
  } catch (error) {
    return fail("file-analyzer", error instanceof Error ? error.message : "Failed to analyze file");
  }
}

export async function fileSearch(params: Record<string, unknown>): Promise<AgentResult> {
  try {
    const args = asArray(params);
    const query = args[0] || "";
    const location = args[1] || ".";
    const results = await searchFiles(query, location);
    return ok("file-search", { results });
  } catch (error) {
    return fail("file-search", error instanceof Error ? error.message : "Failed to search files");
  }
}

export async function directoryManager(params: Record<string, unknown>): Promise<AgentResult> {
  try {
    const args = asArray(params);
    const target = args[0] || ".";
    const data = await listDirectory(target);
    return ok("directory-manager", data);
  } catch (error) {
    return fail("directory-manager", error instanceof Error ? error.message : "Failed to list directory");
  }
}

export async function newsFetcher(params: Record<string, unknown>): Promise<AgentResult> {
  try {
    const args = asArray(params);
    const category = args[0] || "general";
    const limit = Number(args[1] || 5);
    const news = await fetchNews(category, limit);

    const compact = news
      .slice(0, 8)
      .map((item, index) => `${index + 1}. ${item.title} (${item.source}) - ${item.description || "No description"}`)
      .join("\n");
    const aiSummary = await summarizeWithGroq({
      task: "Summarize top headlines and extract key trends",
      input: `Category: ${category}\nHeadlines:\n${compact}`,
      fallback: `Fetched ${news.length} ${category} headlines.`
    });

    return ok("news-fetcher", { news, aiSummary });
  } catch (error) {
    return fail("news-fetcher", error instanceof Error ? error.message : "Failed to fetch news");
  }
}

export async function weatherFetcher(params: Record<string, unknown>): Promise<AgentResult> {
  try {
    const args = asArray(params);
    const city = args.join(" ") || "New York";
    const weather = await fetchWeather(city);

    const weatherText = JSON.stringify(weather);
    const aiSummary = await summarizeWithGroq({
      task: "Explain current weather in plain language and suggest what to plan for today",
      input: `City: ${city}\nWeather JSON: ${weatherText}`,
      fallback: `Weather fetched for ${city}.`
    });

    return ok("weather-fetcher", { weather, aiSummary });
  } catch (error) {
    return fail("weather-fetcher", error instanceof Error ? error.message : "Failed to fetch weather");
  }
}

export async function desktopFileReader(params: Record<string, unknown>): Promise<AgentResult> {
  try {
    const args = asArray(params);
    const action = asString(params.command).toLowerCase();
    const requestedPath = args.join(" ").trim() || asString(params.raw).trim();

    if (!requestedPath && action !== "d-write") {
      return fail("desktop-file-reader", "Usage: /d-read <path> or /d-list <folder>");
    }

    if (action === "d-write") {
      const parsed = parseWritePayload(asString(params.raw));
      if (!parsed) {
        return fail("desktop-file-reader", "Usage: /d-write \"folder/file.txt\" <content> or /d-write folder/file.txt :: content");
      }

      const { driveRoot, absolutePath } = resolveDDrivePath(parsed.targetPath);
      const ext = path.extname(absolutePath).toLowerCase();
      if (!ext || !DESKTOP_ALLOWED_EXTENSIONS.includes(ext)) {
        return fail("desktop-file-reader", `Unsupported file format: ${ext || "(none)"}`);
      }

      await fs.mkdir(path.dirname(absolutePath), { recursive: true });
      await fs.writeFile(absolutePath, parsed.content, "utf-8");

      return ok("desktop-file-reader", {
        driveRoot,
        path: path.relative(driveRoot, absolutePath).replace(/\\/g, "/"),
        bytesWritten: Buffer.byteLength(parsed.content, "utf-8")
      }, "File saved in D drive successfully");
    }

    const { driveRoot, absolutePath } = resolveDDrivePath(requestedPath);

    if (action === "d-list") {
      const folderEntries = await fs.readdir(absolutePath, { withFileTypes: true });
      const files = folderEntries.filter((entry) => entry.isFile()).map((entry) => entry.name);
      const directories = folderEntries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
      const relativeToDrive = path.relative(driveRoot, absolutePath).replace(/\\/g, "/") || ".";

      return ok("desktop-file-reader", {
        driveRoot,
        folder: relativeToDrive,
        files,
        directories
      });
    }

    const stats = await fs.stat(absolutePath);

    if (stats.isDirectory()) {
      const folderEntries = await fs.readdir(absolutePath, { withFileTypes: true });
      const files = folderEntries.filter((entry) => entry.isFile()).map((entry) => entry.name);
      const directories = folderEntries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
      const relativeToDrive = path.relative(driveRoot, absolutePath).replace(/\\/g, "/") || ".";

      return ok("desktop-file-reader", {
        driveRoot,
        folder: relativeToDrive,
        files,
        directories
      });
    }

    if (!stats.isFile()) {
      return fail("desktop-file-reader", "Provided path is not a file");
    }

    if (stats.size > DESKTOP_MAX_BYTES) {
      return fail("desktop-file-reader", `File too large. Max ${DESKTOP_MAX_BYTES} bytes`);
    }

    const ext = path.extname(absolutePath).toLowerCase();
    if (!DESKTOP_ALLOWED_EXTENSIONS.includes(ext)) {
      return fail("desktop-file-reader", `Unsupported file format: ${ext}`);
    }

    const content = await fs.readFile(absolutePath, "utf-8");
    const relativeToDrive = path.relative(driveRoot, absolutePath).replace(/\\/g, "/");

    const aiSummary = await summarizeWithGroq({
      task: "Summarize this file and provide 3 practical takeaways",
      input: `D drive file: ${relativeToDrive}\nContent:\n${content.slice(0, 3000)}`,
      fallback: `Loaded D:/${relativeToDrive} successfully.`
    });

    return ok("desktop-file-reader", {
      driveRoot,
      path: relativeToDrive,
      size: stats.size,
      format: ext,
      content,
      aiSummary
    });
  } catch (error) {
    return fail("desktop-file-reader", error instanceof Error ? error.message : "Failed to read desktop file");
  }
}

export async function emailComposer(params: Record<string, unknown>): Promise<AgentResult> {
  const args = asArray(params);
  const recipient = args[0] || "recipient@example.com";
  const subject = args[1] || "Professional Inquiry";
  const tone = args[2] || "professional";
  return ok("email-composer", { email: composeEmail(recipient, subject, tone) });
}

export async function emailSender(params: Record<string, unknown>): Promise<AgentResult> {
  try {
    const args = asArray(params);
    const to = args[0];
    const subject = args[1] || "Omni AI Message";
    const body = args.slice(2).join(" ") || "Hello from Omni AI";
    const sent = await sendEmail({ to, subject, body });
    return ok("email-sender", sent, "Email sent");
  } catch (error) {
    return fail("email-sender", error instanceof Error ? error.message : "Failed to send email");
  }
}

export async function dataAnalyzer(params: Record<string, unknown>): Promise<AgentResult> {
  try {
    const args = asArray(params);
    const numbers = args.map((item) => Number(item)).filter((item) => Number.isFinite(item));

    if (!numbers.length) {
      return fail("data-analyzer", "Provide numeric values, e.g. /analyze-data 10 20 30");
    }

    const sorted = [...numbers].sort((a, b) => a - b);
    const mean = numbers.reduce((acc, value) => acc + value, 0) / numbers.length;
    const median =
      sorted.length % 2 === 0
        ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
        : sorted[Math.floor(sorted.length / 2)];

    const frequency = new Map<number, number>();
    sorted.forEach((value) => frequency.set(value, (frequency.get(value) || 0) + 1));
    const mode = [...frequency.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const variance = numbers.reduce((acc, value) => acc + (value - mean) ** 2, 0) / numbers.length;

    return ok("data-analyzer", {
      statistics: {
        mean,
        median,
        mode,
        stdDev: Math.sqrt(variance),
        min: sorted[0],
        max: sorted[sorted.length - 1]
      }
    });
  } catch (error) {
    return fail("data-analyzer", error instanceof Error ? error.message : "Failed to analyze data");
  }
}

export async function chartGenerator(params: Record<string, unknown>): Promise<AgentResult> {
  const args = asArray(params);
  const type = (args[0] || "bar") as "bar" | "line" | "pie" | "histogram";
  const values = args.slice(1).map((item) => Number(item)).filter((item) => Number.isFinite(item));

  return ok("chart-generator", {
    chart: {
      type,
      labels: values.map((_, index) => `Point ${index + 1}`),
      datasets: [{ label: "Series 1", data: values }]
    }
  });
}

export async function translator(params: Record<string, unknown>): Promise<AgentResult> {
  const args = asArray(params);
  return ok("translator", {
    originalText: args[0] || "",
    targetLanguage: args[1] || "en",
    translatedText: "Translation API integration pending"
  });
}

export async function trendAnalyzer(): Promise<AgentResult> {
  return ok("trend-analyzer", {
    trends: ["AI Agents", "Edge AI", "Autonomous Workflows", "Secure AI Operations", "Spatial Computing"]
  });
}

export async function researchAgent(params: Record<string, unknown>): Promise<AgentResult> {
  const args = asArray(params);
  const topic = args.join(" ") || "general";

  return ok("research-agent", {
    research: {
      topic,
      depth: "basic",
      highlights: [
        "Define objective and constraints",
        "Gather multiple trusted sources",
        "Synthesize patterns and counter-arguments"
      ]
    }
  });
}

export async function aiAssistant(params: Record<string, unknown>): Promise<AgentResult> {
  const message = asString(params.message) || asString(params.raw) || asArray(params).join(" ");
  const response = await generateAssistantResponse(message);
  return ok("ai-assistant", { response });
}

export async function genericAgent(agentId: string, params: Record<string, unknown>): Promise<AgentResult> {
  const args = asArray(params);

  try {
    switch (agentId) {
      case "file-converter": {
        const filename = args[0];
        const targetFormat = (args[1] || "txt").replace(".", "").toLowerCase();
        if (!filename) {
          return fail(agentId, "Usage: /convert <filename> <targetFormat>");
        }

        let originalContent = "";
        let format = path.extname(filename).toLowerCase();
        try {
          const file = await readFileContent(filename);
          originalContent = file.content;
          format = file.format;
        } catch {
          const absolute = resolveWorkspacePath(filename);
          originalContent = await fs.readFile(absolute, "utf-8");
        }

        let converted = originalContent;

        if (format === ".json" && targetFormat === "csv") {
          const parsed = JSON.parse(originalContent);
          const rows = Array.isArray(parsed) ? parsed : [parsed];
          const headers = Array.from(new Set(rows.flatMap((row) => Object.keys(row || {}))));
          converted = [headers.join(","), ...rows.map((row) => headers.map((h) => JSON.stringify(row?.[h] ?? "")).join(","))].join("\n");
        } else if (format === ".csv" && targetFormat === "json") {
          const lines = originalContent.split(/\r?\n/).filter(Boolean);
          const headers = (lines[0] || "").split(",").map((h) => h.trim());
          const jsonRows = lines.slice(1).map((line) => {
            const values = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
            return Object.fromEntries(headers.map((h, i) => [h, values[i] ?? ""]));
          });
          converted = JSON.stringify(jsonRows, null, 2);
        } else if (targetFormat === "json") {
          converted = JSON.stringify({ text: originalContent }, null, 2);
        }

        return ok(agentId, { source: filename, targetFormat, converted });
      }

      case "file-merger": {
        if (args.length < 2) {
          return fail(agentId, "Usage: /merge <file1> <file2> [file3...]");
        }

        const chunks = await Promise.all(args.map((name) => readTextFileFlexible(name)));
        const merged = chunks.map((chunk, index) => `--- ${args[index]} ---\n${chunk.content}`).join("\n\n");
        return ok(agentId, { files: args, merged });
      }

      case "file-manager": {
        const operation = (args[0] || "").toLowerCase();
        const source = args[1];
        const destination = args[2];

        if (!operation || !source) {
          return fail(agentId, "Usage: /file-op <rename|move|copy> <source> [destination]");
        }

        if (operation === "delete") {
          return fail(agentId, "Delete operation is disabled by security policy");
        }

        const sourcePath = resolveWorkspacePath(source);

        if (!destination) {
          return fail(agentId, "Destination is required for rename/move/copy operations");
        }

        const destinationPath = resolveWorkspacePath(destination);
        if (operation === "rename" || operation === "move") {
          await fs.rename(sourcePath, destinationPath);
          return ok(agentId, { success: true, operation, source, destination });
        }

        if (operation === "copy") {
          await fs.copyFile(sourcePath, destinationPath);
          return ok(agentId, { success: true, operation, source, destination });
        }

        return fail(agentId, `Unsupported file operation: ${operation}`);
      }

      case "article-summarizer": {
        const article = args.join(" ");
        if (!article) {
          return fail(agentId, "Usage: /summarize <article text>");
        }

        const summary = await summarizeWithGroq({
          task: "Summarize this article in clear bullet-style prose",
          input: article,
          fallback: article.slice(0, 280)
        });
        return ok(agentId, { summary });
      }

      case "web-scraper": {
        const url = args[0];
        if (!url) {
          return fail(agentId, "Usage: /scrape <url>");
        }

        const response = await axios.get(url, { timeout: 12000 });
        const html = String(response.data ?? "");
        const text = html
          .replace(/<script[\s\S]*?<\/script>/gi, " ")
          .replace(/<style[\s\S]*?<\/style>/gi, " ")
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim();

        return ok(agentId, { url, extractedText: text.slice(0, 3000), length: text.length });
      }

      case "news-filter": {
        const category = args[0] || "general";
        const keyword = (args[1] || "").toLowerCase();
        const news = await fetchNews(category, 10);
        const filtered = keyword
          ? news.filter((item) => `${item.title} ${item.description || ""}`.toLowerCase().includes(keyword))
          : news;
        return ok(agentId, { category, keyword, total: filtered.length, news: filtered });
      }

      case "knowledge-base": {
        const topic = (args.join(" ") || "general").toLowerCase();
        const entries = [
          { topic: "ai", resource: "https://platform.openai.com/docs/overview" },
          { topic: "react", resource: "https://react.dev/learn" },
          { topic: "typescript", resource: "https://www.typescriptlang.org/docs/" },
          { topic: "node", resource: "https://nodejs.org/en/docs" },
          { topic: "mongodb", resource: "https://www.mongodb.com/docs/" }
        ];
        const matches = entries.filter((entry) => topic.includes(entry.topic));
        return ok(agentId, { topic, resources: matches.length ? matches : entries.slice(0, 3) });
      }

      case "source-verifier": {
        const sourceUrl = args[0];
        if (!sourceUrl) {
          return fail(agentId, "Usage: /verify-source <url>");
        }

        const parsed = new URL(sourceUrl);
        const domain = parsed.hostname.toLowerCase();
        const reputable = [".gov", ".edu", "reuters.com", "apnews.com", "bbc.com", "nature.com"];
        const likelyTrusted = reputable.some((marker) => domain.endsWith(marker) || domain.includes(marker));
        return ok(agentId, {
          sourceUrl,
          domain,
          checks: {
            https: parsed.protocol === "https:",
            likelyTrusted
          },
          verdict: likelyTrusted ? "likely-credible" : "verify-manually"
        });
      }

      case "forecast-agent": {
        const city = args.join(" ") || "New York";
        const apiKey = process.env.WEATHER_API_KEY;
        if (!apiKey) {
          return ok(agentId, { city, note: "Set WEATHER_API_KEY to enable live forecast." });
        }

        try {
          const response = await axios.get("https://api.openweathermap.org/data/2.5/forecast", {
            params: { q: city, appid: apiKey, units: "metric" },
            timeout: 12000
          });
          const list = Array.isArray(response.data?.list) ? response.data.list.slice(0, 8) : [];
          const forecast = list.map((item: any) => ({
            time: item.dt_txt,
            temp: item.main?.temp,
            condition: item.weather?.[0]?.main
          }));
          return ok(agentId, { city, forecast });
        } catch {
          return ok(agentId, { city, note: "Live forecast unavailable with current weather key." });
        }
      }

      case "air-quality-agent": {
        const city = args.join(" ") || "New York";
        const apiKey = process.env.WEATHER_API_KEY;
        if (!apiKey) {
          return ok(agentId, { city, note: "Set WEATHER_API_KEY to enable AQI checks." });
        }

        try {
          const geo = await axios.get("https://api.openweathermap.org/geo/1.0/direct", {
            params: { q: city, limit: 1, appid: apiKey },
            timeout: 12000
          });
          const first = geo.data?.[0];
          if (!first) {
            return ok(agentId, { city, note: "No geolocation found for city." });
          }

          const aqiRes = await axios.get("https://api.openweathermap.org/data/2.5/air_pollution", {
            params: { lat: first.lat, lon: first.lon, appid: apiKey },
            timeout: 12000
          });
          const aqi = aqiRes.data?.list?.[0]?.main?.aqi;
          return ok(agentId, { city, coordinates: { lat: first.lat, lon: first.lon }, aqi });
        } catch {
          return ok(agentId, { city, note: "Live AQI unavailable with current weather key." });
        }
      }

      case "timezone-agent": {
        const city = args.join(" ") || "UTC";
        const map: Record<string, string> = {
          london: "Europe/London",
          delhi: "Asia/Kolkata",
          chandigarh: "Asia/Kolkata",
          newyork: "America/New_York",
          tokyo: "Asia/Tokyo",
          sydney: "Australia/Sydney"
        };
        const key = city.toLowerCase().replace(/\s+/g, "");
        const timezone = map[key] || "UTC";
        const now = new Intl.DateTimeFormat("en-GB", {
          dateStyle: "full",
          timeStyle: "long",
          timeZone: timezone
        }).format(new Date());
        return ok(agentId, { city, timezone, localTime: now });
      }

      case "geo-lookup": {
        const city = args.join(" ");
        if (!city) {
          return fail(agentId, "Usage: /geo <city>");
        }
        const apiKey = process.env.WEATHER_API_KEY;
        if (!apiKey) {
          return ok(agentId, { city, note: "Set WEATHER_API_KEY to enable geocoding." });
        }

        try {
          const response = await axios.get("https://api.openweathermap.org/geo/1.0/direct", {
            params: { q: city, limit: 3, appid: apiKey },
            timeout: 12000
          });
          const results = (response.data || []).map((entry: any) => ({
            name: entry.name,
            state: entry.state,
            country: entry.country,
            lat: entry.lat,
            lon: entry.lon
          }));
          return ok(agentId, { city, results });
        } catch {
          return ok(agentId, { city, note: "Geocoding unavailable with current weather key." });
        }
      }

      case "email-summarizer": {
        const thread = args.join(" ");
        if (!thread) {
          return fail(agentId, "Usage: /email-summary <email thread text>");
        }
        const summary = await summarizeWithGroq({
          task: "Summarize this email thread and list action items",
          input: thread,
          fallback: thread.slice(0, 280)
        });
        return ok(agentId, { summary });
      }

      case "email-classifier": {
        const text = args.join(" ").toLowerCase();
        if (!text) {
          return fail(agentId, "Usage: /email-classify <email text>");
        }

        let label = "general";
        if (/invoice|payment|billing|receipt/.test(text)) label = "finance";
        if (/meeting|schedule|calendar|invite/.test(text)) label = "meeting";
        if (/urgent|asap|immediately/.test(text)) label = "urgent";
        if (/job|interview|resume|hiring/.test(text)) label = "recruitment";

        return ok(agentId, { label, confidence: 0.72 });
      }

      case "meeting-invite-agent": {
        const invitee = args[0] || "team@example.com";
        const date = args[1] || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        const time = args[2] || "10:00";
        const topic = args.slice(3).join(" ") || "Project Sync";
        return ok(agentId, {
          invite: {
            to: invitee,
            subject: `${topic} - Meeting Invite`,
            startsAt: `${date} ${time}`,
            agenda: ["Status updates", "Risks/blockers", "Next actions"]
          }
        });
      }

      case "followup-agent": {
        const context = args.join(" ") || "our recent discussion";
        return ok(agentId, {
          followup: `Hi, following up on ${context}. Could you please share an update when convenient? Thanks.`
        });
      }

      case "csv-profiler": {
        const filename = args[0];
        if (!filename) {
          return fail(agentId, "Usage: /profile-csv <filename>");
        }

        const file = await readTextFileFlexible(filename);
        const lines = file.content.split(/\r?\n/).filter(Boolean);
        const headers = (lines[0] || "").split(",").map((h) => h.trim());
        const rows = lines.slice(1).map((line) => line.split(",").map((v) => v.trim()));
        const profile = headers.map((header, index) => {
          const values = rows.map((row) => row[index] ?? "");
          const unique = new Set(values);
          const numeric = values.filter((value) => value !== "" && Number.isFinite(Number(value))).length;
          return {
            column: header,
            uniqueCount: unique.size,
            nonEmptyCount: values.filter(Boolean).length,
            numericRatio: values.length ? numeric / values.length : 0
          };
        });
        return ok(agentId, { rows: rows.length, columns: headers.length, profile });
      }

      case "anomaly-detector": {
        const numbers = parseNumericArgs(args);
        if (!numbers.length) {
          return fail(agentId, "Usage: /outliers <n1> <n2> <n3> ...");
        }
        const mean = numbers.reduce((sum, n) => sum + n, 0) / numbers.length;
        const variance = numbers.reduce((sum, n) => sum + (n - mean) ** 2, 0) / numbers.length;
        const stdDev = Math.sqrt(variance) || 1;
        const outliers = numbers.filter((n) => Math.abs((n - mean) / stdDev) > 2);
        return ok(agentId, { mean, stdDev, outliers, outlierCount: outliers.length });
      }

      case "aggregation-agent": {
        const operation = (args[0] || "sum").toLowerCase();
        const numbers = parseNumericArgs(args.slice(1));
        if (!numbers.length) {
          return fail(agentId, "Usage: /aggregate <sum|avg|min|max|count> <n1> <n2> ...");
        }

        const resultMap: Record<string, number> = {
          sum: numbers.reduce((a, b) => a + b, 0),
          avg: numbers.reduce((a, b) => a + b, 0) / numbers.length,
          min: Math.min(...numbers),
          max: Math.max(...numbers),
          count: numbers.length
        };
        const result = resultMap[operation];
        if (typeof result === "undefined") {
          return fail(agentId, `Unsupported operation: ${operation}`);
        }
        return ok(agentId, { operation, result, values: numbers });
      }

      case "report-generator": {
        const topic = args[0] || "Omni AI Status";
        const points = args.slice(1).join(" ") || "No additional notes provided.";
        const report = [
          `# ${topic}`,
          "",
          `Generated: ${new Date().toISOString()}`,
          "",
          "## Summary",
          points,
          "",
          "## Next Steps",
          "- Review progress",
          "- Resolve blockers",
          "- Plan next iteration"
        ].join("\n");
        return ok(agentId, { report });
      }

      case "insight-agent": {
        const text = args.join(" ");
        if (!text) {
          return fail(agentId, "Usage: /insights <text>");
        }
        const aiSummary = await summarizeWithGroq({
          task: "Extract concise insights and recommendations",
          input: text,
          fallback: "Provide more detailed input to generate strong insights."
        });
        return ok(agentId, { insights: aiSummary });
      }

      case "scheduler": {
        const title = args[0] || "Untitled Task";
        const date = args[1] || new Date(Date.now() + 60 * 60 * 1000).toISOString();
        return ok(agentId, { task: title, scheduledFor: date, status: "scheduled" });
      }

      case "note-taker": {
        const note = args.join(" ");
        if (!note) {
          return fail(agentId, "Usage: /note <text>");
        }
        await fs.mkdir(NOTES_DIR, { recursive: true });
        const notesFile = path.join(NOTES_DIR, "notes.md");
        const line = `- [${new Date().toISOString()}] ${note}\n`;
        await fs.appendFile(notesFile, line, "utf-8");
        return ok(agentId, { saved: true, notesFile: "notes/notes.md" });
      }

      case "image-processor": {
        const filename = args[0];
        const operation = args[1] || "metadata";
        if (!filename) {
          return fail(agentId, "Usage: /image <filename> [operation]");
        }
        const fullPath = resolveWorkspacePath(filename);
        const stats = await fs.stat(fullPath);
        return ok(agentId, {
          filename,
          operation,
          metadata: {
            size: stats.size,
            extension: path.extname(filename),
            modifiedAt: stats.mtime.toISOString()
          }
        });
      }

      case "tts-agent": {
        const text = args.join(" ") || "Hello from Omni AI";
        return ok(agentId, {
          text,
          note: "TTS job created. Integrate provider (e.g., ElevenLabs/Azure) to generate real audio.",
          mockAudioUrl: "memory://tts-output.wav"
        });
      }

      case "audio-processor": {
        const filename = args[0] || "audio-file";
        const operation = args[1] || "analyze";
        return ok(agentId, {
          filename,
          operation,
          result: "Audio job accepted. Add speech-to-text or effects provider for advanced processing."
        });
      }

      default:
        return ok(agentId, {
          message: `${agentId} executed with provided parameters.`,
          params
        });
    }
  } catch (error) {
    return fail(agentId, error instanceof Error ? error.message : "Agent execution failed");
  }
}

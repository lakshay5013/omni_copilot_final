import axios from "axios";
import { generateAssistantResponse } from "../services/aiService";

export type OmniToolName =
  | "send_email"
  | "upload_to_drive"
  | "create_calendar_event"
  | "schedule_zoom_meeting"
  | "send_discord_message"
  | "create_google_form";

export interface OmniAiResult {
  tool: OmniToolName | null;
  parameters: Record<string, unknown>;
  message: string;
  missingParameters?: string[];
}

const TOOL_DEFINITIONS = [
  {
    type: "function",
    function: {
      name: "send_email",
      description: "Send an email with recipient, subject and body",
      parameters: {
        type: "object",
        properties: {
          to: { type: "string", description: "Recipient email address" },
          subject: { type: "string", description: "Email subject" },
          body: { type: "string", description: "Email body content" }
        },
        required: ["to", "subject", "body"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "upload_to_drive",
      description: "Upload a file from D drive to Google Drive (preferred) or upload text content as a file",
      parameters: {
        type: "object",
        properties: {
          file_name: { type: "string", description: "Name of the file to create" },
          file_path: { type: "string", description: "D drive file path to upload, e.g. coursera 1st year/IBM certificate.pdf" },
          content: { type: "string", description: "Optional text content when file_path is not provided" }
        },
        required: []
      }
    }
  },
  {
    type: "function",
    function: {
      name: "create_calendar_event",
      description: "Create a Google Calendar event",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "Event title" },
          date: { type: "string", description: "Date in YYYY-MM-DD" },
          time: { type: "string", description: "Time in HH:mm 24-hour format" },
          attendees: {
            type: "array",
            items: { type: "string" },
            description: "Optional attendee email addresses"
          }
        },
        required: ["title", "date", "time"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "schedule_zoom_meeting",
      description: "Schedule a Zoom meeting",
      parameters: {
        type: "object",
        properties: {
          topic: { type: "string", description: "Meeting topic" },
          date: { type: "string", description: "Date in YYYY-MM-DD" },
          time: { type: "string", description: "Time in HH:mm 24-hour format" },
          participants: {
            type: "array",
            items: { type: "string" },
            description: "Optional participant names or emails"
          }
        },
        required: ["topic", "date", "time"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "send_discord_message",
      description: "Send a message to Discord using webhook",
      parameters: {
        type: "object",
        properties: {
          channel: { type: "string", description: "Discord channel name" },
          message: { type: "string", description: "Message content" }
        },
        required: ["channel", "message"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "create_google_form",
      description: "Create a Google Form from title and question list",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "Form title" },
          questions: {
            type: "array",
            items: { type: "string" },
            description: "Questions to include in the form"
          }
        },
        required: ["title", "questions"]
      }
    }
  }
] as const;

const REQUIRED_FIELDS: Record<OmniToolName, string[]> = {
  send_email: ["to", "subject", "body"],
  upload_to_drive: [],
  create_calendar_event: ["title", "date", "time"],
  schedule_zoom_meeting: ["topic", "date", "time"],
  send_discord_message: ["channel", "message"],
  create_google_form: ["title", "questions"]
};

function normalizeBooleanField(value: unknown): boolean | undefined {
  if (typeof value === "boolean") {
    return value;
  }
  if (typeof value === "string") {
    const v = value.trim().toLowerCase();
    if (["true", "1", "yes", "y"].includes(v)) return true;
    if (["false", "0", "no", "n"].includes(v)) return false;
  }
  return undefined;
}

function isInstantMeetingRequest(message: string): boolean {
  return /\b(instant|now|right now|immediately|abhi)\b/i.test(message);
}

function normalizeArrayField(value: unknown): string[] | undefined {
  if (Array.isArray(value)) {
    return value.map((item) => String(item)).filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return undefined;
}

function normalizeParameters(
  tool: OmniToolName,
  params: Record<string, unknown>
): Record<string, unknown> {
  const normalized: Record<string, unknown> = { ...params };

  if (tool === "create_calendar_event") {
    const attendees = normalizeArrayField(params.attendees);
    if (attendees) {
      normalized.attendees = attendees;
    }
  }

  if (tool === "schedule_zoom_meeting") {
    const participants = normalizeArrayField(params.participants);
    if (participants) {
      normalized.participants = participants;
    }
    const instant = normalizeBooleanField(params.instant);
    if (typeof instant === "boolean") {
      normalized.instant = instant;
    }
  }

  if (tool === "create_google_form") {
    const questions = normalizeArrayField(params.questions);
    if (questions) {
      normalized.questions = questions;
    }
  }

  return normalized;
}

function missingRequired(tool: OmniToolName, params: Record<string, unknown>): string[] {
  if (tool === "upload_to_drive") {
    const hasFilePath = typeof params.file_path === "string" && params.file_path.trim().length > 0;
    const hasContent = typeof params.content === "string" && params.content.trim().length > 0;
    if (hasFilePath || hasContent) {
      return [];
    }
    return ["file_path or content"];
  }

  const requiredFields =
    tool === "schedule_zoom_meeting" && params.instant === true
      ? ["topic"]
      : REQUIRED_FIELDS[tool];

  return requiredFields.filter((field) => {
    const value = params[field];
    if (Array.isArray(value)) {
      return value.length === 0;
    }
    return value === undefined || value === null || String(value).trim() === "";
  });
}

function safeParseJson(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

const MONTHS: Record<string, number> = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  sept: 9,
  oct: 10,
  nov: 11,
  dec: 12
};

function formatDateLocal(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromParts(day: number, month: number, year: number): string | undefined {
  if (!Number.isInteger(day) || !Number.isInteger(month) || !Number.isInteger(year)) {
    return undefined;
  }

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return undefined;
  }

  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return undefined;
  }

  return formatDateLocal(d);
}

function parseExplicitDate(message: string): string | undefined {
  const now = new Date();

  const isoMatch = message.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (isoMatch) {
    return dateFromParts(Number(isoMatch[3]), Number(isoMatch[2]), Number(isoMatch[1]));
  }

  const dmyNumeric = message.match(/\b(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})\b/);
  if (dmyNumeric) {
    return dateFromParts(Number(dmyNumeric[1]), Number(dmyNumeric[2]), Number(dmyNumeric[3]));
  }

  const dmyText = message.match(/\b(\d{1,2})\s+([a-zA-Z]+)\s*(\d{4})?\b/i);
  if (dmyText) {
    const day = Number(dmyText[1]);
    const month = MONTHS[dmyText[2].toLowerCase()];
    const year = dmyText[3] ? Number(dmyText[3]) : now.getFullYear();
    if (month) {
      return dateFromParts(day, month, year);
    }
  }

  const mdyText = message.match(/\b([a-zA-Z]+)\s+(\d{1,2})(?:,)?\s*(\d{4})?\b/i);
  if (mdyText) {
    const month = MONTHS[mdyText[1].toLowerCase()];
    const day = Number(mdyText[2]);
    const year = mdyText[3] ? Number(mdyText[3]) : now.getFullYear();
    if (month) {
      return dateFromParts(day, month, year);
    }
  }

  return undefined;
}

function parseRelativeDate(message: string): string | undefined {
  const lower = message.toLowerCase();
  const now = new Date();

  if (lower.includes("day after tomorrow") || lower.includes("parso")) {
    const d = new Date(now);
    d.setDate(d.getDate() + 2);
    return formatDateLocal(d);
  }

  if (lower.includes("tomorrow") || lower.includes("kal")) {
    const d = new Date(now);
    d.setDate(d.getDate() + 1);
    return formatDateLocal(d);
  }

  if (lower.includes("today") || lower.includes("aaj")) {
    return formatDateLocal(now);
  }

  return undefined;
}

function parseTime(message: string): string | undefined {
  const lower = message.toLowerCase();

  const rangeMatch = lower.match(/\b(\d{1,2})(?::(\d{2}))?\s*(?:-|to|until|till)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  if (rangeMatch) {
    let hours = Number(rangeMatch[1]);
    const minutes = Number(rangeMatch[2] || "00");
    const ampm = rangeMatch[5];

    if (ampm === "pm" && hours < 12) {
      hours += 12;
    }
    if (ampm === "am" && hours === 12) {
      hours = 0;
    }

    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  }

  const ampmMatch = lower.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  if (ampmMatch) {
    let hours = Number(ampmMatch[1]);
    const minutes = Number(ampmMatch[2] || "00");
    const ampm = ampmMatch[3];

    if (ampm === "pm" && hours < 12) {
      hours += 12;
    }
    if (ampm === "am" && hours === 12) {
      hours = 0;
    }
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  }

  const hhmmMatch = lower.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (hhmmMatch) {
    return `${String(hhmmMatch[1]).padStart(2, "0")}:${hhmmMatch[2]}`;
  }

  const bajeMatch = lower.match(/\b(\d{1,2})(?::(\d{2}))?\s*baje\b/);
  if (bajeMatch) {
    let hours = Number(bajeMatch[1]);
    const minutes = Number(bajeMatch[2] || "00");
    const isPmContext = /\b(evening|shaam|raat|night)\b/.test(lower);
    const isAmContext = /\b(morning|subah)\b/.test(lower);

    if (isPmContext && hours < 12) {
      hours += 12;
    }
    if (isAmContext && hours === 12) {
      hours = 0;
    }

    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  }

  return undefined;
}

function extractDateAndTime(message: string): { date?: string; time?: string } {
  const date = parseExplicitDate(message) || parseRelativeDate(message);
  const time = parseTime(message);
  return { date, time };
}

function cleanMeetingTitle(raw: string): string | undefined {
  const cleaned = raw
    .replace(/\b(on\s+\d{4}-\d{2}-\d{2})\b/gi, "")
    .replace(/\b(on\s+\d{1,2}[\/-]\d{1,2}[\/-]\d{4})\b/gi, "")
    .replace(/\b(on\s+\d{1,2}\s+[a-zA-Z]+\s*\d{0,4})\b/gi, "")
    .replace(/\b(\d{4}-\d{2}-\d{2})\b/g, "")
    .replace(/\b(\d{1,2}[\/-]\d{1,2}[\/-]\d{4})\b/g, "")
    .replace(/\b(\d{1,2}\s+[a-zA-Z]+\s*\d{0,4})\b/g, "")
    .replace(/\b(at\s+\d{1,2}(?::\d{2})?\s*(am|pm)?)\b/gi, "")
    .replace(/\b(\d{1,2}(?::\d{2})?\s*(am|pm))\b/gi, "")
    .replace(/\b(\d{1,2}(?::\d{2})?\s*baje)\b/gi, "")
    .replace(/\b(tomorrow|today|kal|aaj|parso|day after tomorrow)\b/gi, "")
    .replace(/\b(schedule|book|create|add|meeting|event|call)\b/gi, "")
    .replace(/[.,;:-]+$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  if (!cleaned || /^(tomorrow|today|kal|aaj|parso)$/i.test(cleaned)) {
    return undefined;
  }

  return cleaned;
}

function extractMeetingTitle(message: string): string | undefined {
  const forPattern = message.match(/\b(?:for|about|regarding)\s+(.+)$/i)?.[1]?.trim();
  if (forPattern) {
    const cleaned = cleanMeetingTitle(forPattern);
    if (cleaned) {
      return cleaned;
    }
  }

  const stripped = cleanMeetingTitle(message.replace(/^\s*(schedule|book|create|add)\s+/i, ""));
  if (stripped) {
    return stripped;
  }

  const compact = message
    .replace(/\b(schedule|book|create|add)\b/gi, "")
    .replace(/\b(on\s+\d{4}-\d{2}-\d{2}|on\s+\d{1,2}[\/-]\d{1,2}[\/-]\d{4}|on\s+\d{1,2}\s+[a-zA-Z]+\s*\d{0,4})\b/gi, "")
    .replace(/\b(at\s+\d{1,2}(?::\d{2})?\s*(am|pm)?)\b/gi, "")
    .replace(/\b(\d{1,2}(?::\d{2})?\s*(am|pm)|\d{1,2}(?::\d{2})?\s*baje)\b/gi, "")
    .replace(/\b(tomorrow|today|kal|aaj|parso|day after tomorrow)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  if (!compact) {
    return undefined;
  }

  const tailTokens = compact.split(/\s+/).filter(Boolean);
  if (tailTokens.length === 0) {
    return undefined;
  }

  return tailTokens.slice(-6).join(" ").trim();
}

function fallbackToolFromMessage(message: string): OmniAiResult | null {
  const lower = message.toLowerCase();
  const emails = message.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];

  if (lower.includes("email") || lower.includes("mail bhej") || lower.includes("send mail")) {
    const subjectMatch = message.match(/subject\s*[:=-]?\s*([^\n,;]+)/i);
    const bodyMatch = message.match(/(?:body|message)\s*[:=-]?\s*([\s\S]+)/i);
    const sayingMatch = message.match(/\bsaying\s+([\s\S]+)/i);
    const parameters: Record<string, unknown> = {
      to: emails[0],
      subject: subjectMatch?.[1]?.trim() || "Message from Omni Copilot",
      body: bodyMatch?.[1]?.trim() || sayingMatch?.[1]?.trim()
    };
    const missing = missingRequired("send_email", parameters);
    return {
      tool: "send_email",
      parameters,
      missingParameters: missing.length ? missing : undefined,
      message: missing.length
        ? `I can send this email. Please provide: ${missing.join(", ")}.`
        : "Executing email send."
    };
  }

  if (lower.includes("zoom")) {
    const instant = isInstantMeetingRequest(message);
    const meetingDateTime: { date?: string; time?: string } = instant ? {} : extractDateAndTime(message);
    const topic = extractMeetingTitle(message) || "Zoom Meeting";
    const parameters: Record<string, unknown> = {
      topic,
      date: instant ? undefined : meetingDateTime.date,
      time: instant ? undefined : meetingDateTime.time,
      instant,
      participants: emails
    };
    const missing = missingRequired("schedule_zoom_meeting", parameters);
    return {
      tool: "schedule_zoom_meeting",
      parameters,
      missingParameters: missing.length ? missing : undefined,
      message: missing.length
        ? `I can schedule this Zoom meeting. Please provide: ${missing.join(", ")}.`
        : instant
          ? "Creating instant Zoom meeting now."
          : "Executing Zoom meeting scheduling."
    };
  }

  const isCalendarIntent =
    lower.includes("calendar") ||
    lower.includes("event") ||
    /\bmeet\w*\b/.test(lower) ||
    lower.includes("meeting fix") ||
    lower.includes("schedule meeting") ||
    lower.includes("add event");

  if (isCalendarIntent) {
    const { date, time } = extractDateAndTime(message);
    const title = extractMeetingTitle(message) || "Meeting";
    const parameters: Record<string, unknown> = {
      title,
      date,
      time,
      attendees: emails
    };
    const missing = missingRequired("create_calendar_event", parameters);
    return {
      tool: "create_calendar_event",
      parameters,
      missingParameters: missing.length ? missing : undefined,
      message: missing.length
        ? `I can schedule this meeting. Please provide: ${missing.join(", ")}.`
        : "Executing calendar event creation."
    };
  }

  if (lower.includes("drive") || lower.includes("upload")) {
    const quotedPath = message.match(/["']([^"']+)["']/)?.[1]?.trim();
    const explicitPath = message.match(/\b[dD]:[\\/][^\n]+/)?.[0]?.trim();
    const inferredPath = message.match(/(?:upload|drive)\s+(?:this\s+)?(?:file\s+)?(?:from\s+|of\s+)?([^\n]+?)(?:\s+to\s+google\s+drive|\s+on\s+google\s+drive|\s+with\s+.+?name|$)/i)?.[1]?.trim();
    const filePath = (quotedPath || explicitPath || inferredPath || "")
      .replace(/\s+with\s+.+?name$/i, "")
      .trim();
    const fileNameMatch = message.match(/(?:with|as)\s+([\w\-. ]+)\s+name/i) || message.match(/(?:file|name)\s*[:=-]?\s*([\w\-. ]+)/i);
    const contentMatch = message.match(/content\s*[:=-]?\s*([\s\S]+)/i);
    const parameters: Record<string, unknown> = {
      file_name: fileNameMatch?.[1]?.trim() || "omni-note.txt",
      content: contentMatch?.[1]?.trim(),
      file_path: filePath || undefined
    };
    const missing = missingRequired("upload_to_drive", parameters);
    return {
      tool: "upload_to_drive",
      parameters,
      missingParameters: missing.length ? missing : undefined,
      message: missing.length
        ? `I can upload this to Drive. Please provide: ${missing.join(", ")}.`
        : "Executing Drive upload."
    };
  }

  const hasFormKeyword = lower.includes("google form") || lower.includes("form banao") || lower.includes("create form");
  const hasFormLikePattern = /\btitle\b\s*[:=-]/i.test(message) && /\b(?:question|que|q)\s*\d*\s*[:=-]/i.test(message);

  if (hasFormKeyword || hasFormLikePattern) {
    const titleMatch = message.match(/(?:title|form)\s*[:=-]?\s*([^\n,;]+)/i);
    const questionMatches = Array.from(message.matchAll(/(?:question|que|q)\s*\d*\s*[:=-]?\s*([^\n;]+)/gi));
    const questions = questionMatches.map((m) => m[1]?.trim()).filter(Boolean) as string[];
    const parameters: Record<string, unknown> = {
      title: titleMatch?.[1]?.trim(),
      questions
    };
    const missing = missingRequired("create_google_form", parameters);
    return {
      tool: "create_google_form",
      parameters,
      missingParameters: missing.length ? missing : undefined,
      message: missing.length
        ? `I can create this form. Please provide: ${missing.join(", ")}.`
        : "Executing Google Form creation."
    };
  }

  if (lower.includes("discord")) {
    const channelMatch = message.match(/#([a-zA-Z0-9_-]+)/);
    const payloadMatch = message.match(/(?:say|message|send)\s+([\s\S]+)/i);
    const parameters: Record<string, unknown> = {
      channel: channelMatch?.[1] || "general",
      message: payloadMatch?.[1]?.trim() || message
    };
    return {
      tool: "send_discord_message",
      parameters,
      message: "Executing Discord message send."
    };
  }

  return null;
}

export async function handleOmniMessage(message: string): Promise<OmniAiResult> {
  const apiKey = process.env.OPENAI_API_KEY;

  // Fall back to Groq if OpenAI is not configured
  if (!apiKey) {
    const fallbackTool = fallbackToolFromMessage(message);
    if (fallbackTool) {
      return fallbackTool;
    }

    return {
      tool: null,
      parameters: {},
      message: await generateAssistantResponse(message)
    };
  }

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  try {
    // Call OpenAI with function calling
    const response = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      {
        model,
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content: [
              "You are Omni Copilot, an action-oriented AI automation assistant.",
              "Understand mixed English/Hindi/Hinglish commands like: mail bhej de, discord pe bhej, kal 5 baje meeting schedule kar.",
              "If the user asks for a real-world action, pick exactly one tool.",
              "If required fields are missing, infer what you can and keep missing fields empty in tool arguments.",
              "If no tool action is needed, respond naturally as assistant text."
            ].join(" ")
          },
          {
            role: "user",
            content: message
          }
        ],
        tools: TOOL_DEFINITIONS,
        tool_choice: "auto"
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        timeout: 25000
      }
    );

    const choice = response.data?.choices?.[0]?.message;
    const toolCall = choice?.tool_calls?.[0];

    // No tool call - respond as assistant
    if (!toolCall?.function?.name) {
      const fallback = typeof choice?.content === "string" && choice.content.trim()
        ? choice.content.trim()
        : await generateAssistantResponse(message);

      return {
        tool: null,
        parameters: {},
        message: fallback
      };
    }

    // Extract tool info
    const toolName = toolCall.function.name as OmniToolName;
    const rawParams = safeParseJson(toolCall.function.arguments || "{}");
    const parameters = normalizeParameters(toolName, rawParams);
    if (toolName === "schedule_zoom_meeting" && isInstantMeetingRequest(message)) {
      parameters.instant = true;
      parameters.date = parameters.date ?? undefined;
      parameters.time = parameters.time ?? undefined;
    }

    const missing = missingRequired(toolName, parameters);

    // Check for missing required fields
    if (missing.length) {
      return {
        tool: toolName,
        parameters,
        missingParameters: missing,
        message: `I can do that. Please provide: ${missing.join(", ")}.`
      };
    }

    // Tool ready to execute
    return {
      tool: toolName,
      parameters,
      message: "Executing requested action."
    };

  } catch (error) {
    console.error("OpenAI API error:", error instanceof Error ? error.message : error);
    const fallbackTool = fallbackToolFromMessage(message);
    if (fallbackTool) {
      return fallbackTool;
    }

    // Fall back to Groq if OpenAI fails (rate limit, invalid key, network error, etc.)
    const groqResponse = await generateAssistantResponse(message);
    return {
      tool: null,
      parameters: {},
      message: groqResponse
    };
  }
}

import { OmniToolName } from "../ai/ai_handler";
import { create_calendar_event } from "./calendar_service";
import { send_discord_message } from "./discord_service";
import { send_email } from "./email_service";
import { create_google_form } from "./forms_service";
import { upload_to_drive } from "./drive_service";
import { schedule_zoom_meeting } from "./zoom_service";

function asString(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${field} is required`);
  }
  return value.trim();
}

function asBoolean(value: unknown): boolean | undefined {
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

function asStringArray(value: unknown): string[] | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (!Array.isArray(value)) {
    throw new Error("Expected an array of strings");
  }

  return value.map((item) => String(item).trim()).filter(Boolean);
}

export async function executeOmniTool(
  tool: OmniToolName,
  parameters: Record<string, unknown>
): Promise<unknown> {
  switch (tool) {
    case "send_email":
      return send_email({
        to: asString(parameters.to, "to"),
        subject: asString(parameters.subject, "subject"),
        body: asString(parameters.body, "body")
      });

    case "upload_to_drive":
      return upload_to_drive({
        file_name: typeof parameters.file_name === "string" ? parameters.file_name : undefined,
        content: typeof parameters.content === "string" ? parameters.content : undefined,
        file_path: typeof parameters.file_path === "string" ? parameters.file_path : undefined
      });

    case "create_calendar_event":
      return create_calendar_event({
        title: asString(parameters.title, "title"),
        date: asString(parameters.date, "date"),
        time: asString(parameters.time, "time"),
        attendees: asStringArray(parameters.attendees)
      });

    case "schedule_zoom_meeting":
      {
      const instant = asBoolean(parameters.instant) === true;
      return schedule_zoom_meeting({
        topic: asString(parameters.topic, "topic"),
        date: instant ? undefined : asString(parameters.date, "date"),
        time: instant ? undefined : asString(parameters.time, "time"),
        instant,
        participants: asStringArray(parameters.participants)
      });
      }

    case "send_discord_message":
      return send_discord_message({
        channel: asString(parameters.channel, "channel"),
        message: asString(parameters.message, "message")
      });

    case "create_google_form":
      return create_google_form({
        title: asString(parameters.title, "title"),
        questions: asStringArray(parameters.questions) || []
      });

    default:
      throw new Error(`Unsupported tool: ${tool}`);
  }
}

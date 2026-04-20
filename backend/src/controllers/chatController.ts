import { Request, Response } from "express";
import { handleOmniMessage } from "../ai/ai_handler";
import { executeOmniTool } from "../services/omni_tool_executor";
import { routeToAgent } from "../utils/agentRouter";
import { parseCommand } from "../utils/commandParser";
import { send_email } from "../services/email_service";
import { getStoredUserEmail } from "../services/google_auth_service";

function extractPathFromNaturalMessage(message: string): string | null {
  const quoted = message.match(/["']([^"']+)["']/);
  if (quoted?.[1]) {
    return quoted[1].trim();
  }

  const driveAbsolute = message.match(/\b[dD]:[\\/][^\n]+/);
  if (driveAbsolute?.[0]) {
    return driveAbsolute[0].trim();
  }

  const afterOf = message.match(/(?:of|in|inside)\s+(.+)$/i);
  if (afterOf?.[1]) {
    return afterOf[1].trim().replace(/[?.!,]+$/, "");
  }

  const afterDDrive = message.match(/d\s*drive(?:\s+me|\s+mein)?\s+(.+)$/i);
  if (afterDDrive?.[1]) {
    return afterDDrive[1]
      .replace(/\b(?:tell me|show me|read|list|content|ka|ki|ke|hai|h|batao?|please)\b/gi, " ")
      .replace(/\b(?:folder|directory|file|files)\b/gi, " ")
      .replace(/[?.!,]+$/g, "")
      .trim();
  }

  return null;
}

function mapNaturalDDriveCommand(message: string): string | null {
  const text = message.trim();
  const lower = text.toLowerCase();
  const mentionsDDrive = /\bd\s*drive\b|\bd:\\|\bd:\/|(?:^|\s)\/d(?:\s|$|[\\/])/i.test(lower);
  const asksFileOperation = /\b(content|read|open|list|folder|directory|file|files|write|save)\b/i.test(lower);
  const hasPathHint = /\bd:[\\/]|(?:^|\s)\/d(?:\s|$|[\\/])|[\\/]/i.test(text);

  // Only auto-route to D-drive commands when user explicitly references D drive,
  // or when the request clearly looks like a file operation with a path-like hint.
  if (!mentionsDDrive && !(asksFileOperation && hasPathHint)) {
    return null;
  }

  const rawPath = extractPathFromNaturalMessage(text);
  const path = rawPath
    ?.replace(/^d\s*drive[\\/\s]*/i, "")
    .replace(/^d:[\\/]?/i, "")
    .replace(/^\/d(?:rive)?[\\/]?/i, "")
    .trim();
  const isDriveRootReference = !path || path === "/" || path === "\\" || path === ".";

  if (isDriveRootReference) {
    return "/d-list .";
  }

  const writePattern = text.match(/(?:write|save|create|update)\s+(?:file\s+)?(?:in\s+)?(.+?)\s*(?:with|:|->)\s*([\s\S]+)/i);
  if (writePattern?.[1] && writePattern?.[2]) {
    const writePath = writePattern[1]
      .replace(/^d\s*drive[\\/\s]*/i, "")
      .replace(/^d:[\\/]?/i, "")
      .replace(/^\/d(?:rive)?[\\/]?/i, "")
      .trim();
    if (writePath) {
      return `/d-write "${writePath}" ${writePattern[2].trim()}`;
    }
  }

  if (/\bfolder\b|\bdirectory\b|\blist\b|\bfiles\b/.test(lower)) {
    return `/d-list ${path}`;
  }

  if (/\bfile\b|\bread\b|\bopen\b|\bcontent\b/.test(lower)) {
    return `/d-read ${path}`;
  }

  return null;
}

function isLocalDriveCommand(message: string): boolean {
  const trimmed = message.trim().toLowerCase();
  return trimmed.startsWith("/d-read") || trimmed.startsWith("/d-list") || trimmed.startsWith("/d-write") || trimmed.startsWith("/desktop-read");
}

function formatConfirmationEmail(
  tool: string,
  parameters: Record<string, unknown>,
  result: unknown
): string {
  const toolName = tool.replace(/_/g, " ").toUpperCase();
  
  const toolDetails: Record<string, string> = {
    send_email: `Email sent to: ${parameters.to}\nSubject: ${parameters.subject}`,
    create_calendar_event: `Meeting: ${parameters.title}\nDate: ${parameters.date} at ${parameters.time}${
      parameters.attendees ? `\nAttendees: ${(parameters.attendees as string[]).join(", ")}` : ""
    }`,
    upload_to_drive: `File uploaded: ${parameters.file_name}`,
    schedule_zoom_meeting: `Meeting: ${parameters.topic}\nDate: ${parameters.date} at ${parameters.time}`,
    send_discord_message: `Message sent to #${parameters.channel}`,
    create_google_form: `Form created: ${parameters.title}`
  };

  const details = toolDetails[tool] || JSON.stringify(parameters);

  return `Hi there!

Your Omni Copilot action has been completed successfully:

📋 Action: ${toolName}
✅ Status: Completed

Details:
${details}

Timestamp: ${new Date().toLocaleString()}

---
Omni Copilot - Your AI Automation Assistant`;
}

export async function handleMessage(req: Request, res: Response): Promise<void> {
  try {
    const { message } = req.body as { message?: string };

    if (!message) {
      res.status(400).json({ success: false, error: "message is required" });
      return;
    }

    const normalizedNaturalCommand = mapNaturalDDriveCommand(message);
    const incomingCommand = normalizedNaturalCommand || message;
    const localDriveRequest = isLocalDriveCommand(incomingCommand);

    if (message.trim().startsWith("/") || normalizedNaturalCommand) {
      const command = parseCommand(incomingCommand);
      const result = await routeToAgent(command);
      res.json(result);
      return;
    }

    const connectedEmail = await getStoredUserEmail();
    if (!connectedEmail && !localDriveRequest) {
      const authUrl = `${req.protocol}://${req.get("host")}/auth/google`;
      res.json({
        success: true,
        agent: "omni-copilot",
        data: {
          needsAuth: true,
          authUrl,
          response: "Please connect your Google account first. After connection, all actions will run on that same account (Calendar, Gmail, Drive, Forms)."
        }
      });
      return;
    }

    const aiResult = await handleOmniMessage(message);

    if (!aiResult.tool) {
      res.json({
        success: true,
        agent: "omni-copilot",
        data: {
          response: aiResult.message
        }
      });
      return;
    }

    if (aiResult.missingParameters?.length) {
      res.json({
        success: true,
        agent: "omni-copilot",
        data: {
          needsInput: true,
          tool: aiResult.tool,
          missingParameters: aiResult.missingParameters,
          response: aiResult.message
        }
      });
      return;
    }

    let toolResult: unknown;
    try {
      toolResult = await executeOmniTool(aiResult.tool, aiResult.parameters);
    } catch (toolError) {
      res.json({
        success: false,
        agent: aiResult.tool,
        error: toolError instanceof Error ? toolError.message : "Tool execution failed"
      });
      return;
    }

    // Send confirmation email for non-email actions only.
    // For send_email itself, this avoids a confusing second email to the connected account.
    if (aiResult.tool !== "send_email") {
      try {
        const userEmail = await getStoredUserEmail();
        if (userEmail) {
          const confirmationMessage = formatConfirmationEmail(
            aiResult.tool,
            aiResult.parameters,
            toolResult
          );

          await send_email({
            to: userEmail,
            subject: `✅ Omni Copilot: ${aiResult.tool.replace(/_/g, " ")} Completed`,
            body: confirmationMessage
          }).catch(err => console.error("Failed to send confirmation email:", err));
        }
      } catch (err) {
        console.error("Confirmation email error:", err);
        // Don't fail the request if email fails
      }
    }

    let responseText = aiResult.tool === "send_email"
      ? `✅ Email sent to ${String(aiResult.parameters.to || "recipient")}.`
      : "✅ Action completed! Check your email for confirmation.";
    
    // Add specific responses for different tools
    if (aiResult.tool === "create_google_form") {
      const formResult = toolResult as { formId?: string; responderUri?: string; message?: string };
      if (formResult.responderUri) {
        responseText = `✅ Google Form created!\n\n📋 Form: ${aiResult.parameters.title}\n🔗 Link: ${formResult.responderUri}`;
      } else if (formResult.message) {
        responseText = `⚠️ ${formResult.message}`;
      }
    } else if (aiResult.tool === "upload_to_drive") {
      const driveResult = toolResult as { fileId?: string; webViewLink?: string; localPath?: string };
      if (driveResult.webViewLink) {
        responseText = `✅ File uploaded to Google Drive!\n\n📄 File: ${aiResult.parameters.file_name}\n🔗 Link: ${driveResult.webViewLink}`;
      } else if (driveResult.localPath) {
        responseText = `⚠️ Google Drive API unavailable. File saved locally at: ${driveResult.localPath}`;
      }
    } else if (aiResult.tool === "schedule_zoom_meeting") {
      const zoomResult = toolResult as { id?: string; joinUrl?: string; startTime?: string; instant?: boolean };
      if (zoomResult.joinUrl) {
        const timeInfo = zoomResult.instant ? "Instant" : `${aiResult.parameters.date} at ${aiResult.parameters.time}`;
        responseText = `✅ Zoom Meeting Scheduled!\n\n📹 Meeting: ${aiResult.parameters.topic}\n⏰ Time: ${timeInfo}\n🔗 Join: ${zoomResult.joinUrl}`;
      }
    }
    
    res.json({
      success: true,
      agent: "omni-copilot",
      data: {
        tool: aiResult.tool,
        parameters: aiResult.parameters,
        result: toolResult,
        response: responseText
      }
    });
    return;

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Internal server error"
    });
  }
}

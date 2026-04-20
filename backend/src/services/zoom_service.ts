import axios from "axios";

export interface ScheduleZoomMeetingParams {
  topic: string;
  date?: string;
  time?: string;
  instant?: boolean;
  participants?: string[];
}

function decodeJwtExp(token: string): number | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(parts[1], "base64").toString("utf-8")) as { exp?: number };
    return typeof payload.exp === "number" ? payload.exp : null;
  } catch {
    return null;
  }
}

async function getZoomAccessToken(): Promise<string> {
  const accountId = process.env.ZOOM_ACCOUNT_ID;
  const clientId = process.env.ZOOM_CLIENT_ID;
  const clientSecret = process.env.ZOOM_CLIENT_SECRET;

  // Preferred: generate fresh Server-to-Server OAuth access token per request.
  if (accountId && clientId && clientSecret) {
    const authHeader = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const tokenResponse = await axios.post(
      "https://zoom.us/oauth/token",
      null,
      {
        params: {
          grant_type: "account_credentials",
          account_id: accountId
        },
        headers: {
          Authorization: `Basic ${authHeader}`
        },
        timeout: 15000
      }
    );

    const accessToken = tokenResponse.data?.access_token;
    if (!accessToken) {
      throw new Error("Failed to obtain Zoom access token from account credentials");
    }
    return String(accessToken);
  }

  const staticToken = process.env.ZOOM_API_KEY;
  if (!staticToken) {
    throw new Error("Zoom credentials missing. Set ZOOM_ACCOUNT_ID + ZOOM_CLIENT_ID + ZOOM_CLIENT_SECRET (recommended) or ZOOM_API_KEY");
  }

  const exp = decodeJwtExp(staticToken);
  if (exp && Date.now() >= exp * 1000) {
    throw new Error("Zoom token is expired. Generate a fresh token or configure Server-to-Server OAuth credentials.");
  }

  return staticToken;
}

export async function schedule_zoom_meeting(params: ScheduleZoomMeetingParams): Promise<{
  id: string;
  joinUrl: string;
  startTime?: string;
  instant: boolean;
}> {
  const accessToken = await getZoomAccessToken();

  const instant = params.instant === true;
  const startTime = instant
    ? undefined
    : new Date(`${params.date}T${params.time}:00`).toISOString();

  let response;
  try {
    response = await axios.post(
      "https://api.zoom.us/v2/users/me/meetings",
      {
        topic: params.topic,
        type: instant ? 1 : 2,
        ...(startTime ? { start_time: startTime } : {}),
        settings: {
          join_before_host: false,
          waiting_room: true,
          participant_video: true
        }
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        timeout: 15000
      }
    );
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const zoomMessage =
        typeof error.response.data === "object" && error.response.data
          ? JSON.stringify(error.response.data)
          : "Unauthorized";
      throw new Error(
        `Zoom authentication failed (401). ${zoomMessage}. Use Server-to-Server OAuth credentials (ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET) or refresh ZOOM_API_KEY.`
      );
    }
    throw error;
  }

  return {
    id: String(response.data?.id || ""),
    joinUrl: String(response.data?.join_url || ""),
    startTime,
    instant
  };
}

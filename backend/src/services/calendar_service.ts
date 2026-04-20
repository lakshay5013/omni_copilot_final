import { google } from "googleapis";
import { getAuthorizedGoogleClient } from "./google_auth_service";

export interface CreateCalendarEventParams {
  title: string;
  date: string;
  time: string;
  attendees?: string[];
}

function buildDateTime(date: string, time: string): Date {
  const base = new Date(`${date}T${time}:00`);
  if (Number.isNaN(base.getTime())) {
    throw new Error("Invalid date/time. Use date as YYYY-MM-DD and time as HH:mm");
  }
  return base;
}

export async function create_calendar_event(params: CreateCalendarEventParams): Promise<{
  eventId: string;
  htmlLink: string;
  start: string;
  end: string;
}> {
  const auth = await getAuthorizedGoogleClient();
  const calendar = google.calendar({ version: "v3", auth });

  const startDate = buildDateTime(params.date, params.time);
  const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);

  const event = await calendar.events.insert({
    calendarId: "primary",
    requestBody: {
      summary: params.title,
      start: { dateTime: startDate.toISOString() },
      end: { dateTime: endDate.toISOString() },
      attendees: (params.attendees || []).map((email) => ({ email }))
    }
  });

  const eventId = event.data.id;
  if (!eventId) {
    throw new Error("Calendar event created but id missing");
  }

  return {
    eventId,
    htmlLink: event.data.htmlLink || "",
    start: startDate.toISOString(),
    end: endDate.toISOString()
  };
}

# Omni Copilot Test Cases

Use `POST /api/chat/message` with body:

```json
{ "message": "<test prompt>" }
```

## Action Prompts

1. Send email to test@gmail.com saying hello
Expected: `tool=send_email` and email service call (or missing fields prompt if subject/body not inferred).

2. Upload notes to drive
Expected: `tool=upload_to_drive`; if content is missing, response asks for required parameter.

3. Schedule meeting tomorrow at 5 PM
Expected: `tool=create_calendar_event` or `tool=schedule_zoom_meeting` depending on intent.
If date conversion is ambiguous, response asks for `date` in `YYYY-MM-DD`.

4. Send message to Discord channel general
Expected: `tool=send_discord_message`; asks for message text if missing.

## Multilingual Intent Checks

1. mail bhej de Rahul ko
2. schedule meeting kal 5 baje
3. discord pe bhej general channel me
4. upload this to drive

Expected: intent detected even in Hinglish; missing fields requested explicitly.

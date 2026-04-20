import axios from "axios";

export interface SendDiscordMessageParams {
  channel: string;
  message: string;
}

export async function send_discord_message(params: SendDiscordMessageParams): Promise<{ delivered: boolean; channel: string }> {
  const webhook = process.env.DISCORD_WEBHOOK_URL;
  if (!webhook) {
    throw new Error("DISCORD_WEBHOOK_URL is missing");
  }

  await axios.post(
    webhook,
    {
      content: `#${params.channel}\n${params.message}`
    },
    { timeout: 12000 }
  );

  return { delivered: true, channel: params.channel };
}

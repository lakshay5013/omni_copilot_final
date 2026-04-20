import { google } from "googleapis";
import { Credentials } from "google-auth-library";
import { clearEncryptedJson, readEncryptedJson, writeEncryptedJson } from "./secure_token_store";
import { decode } from "jsonwebtoken";

export const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/drive.file",
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/forms.body",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile"
];

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

export function createOAuthClient() {
  return new google.auth.OAuth2(
    requireEnv("GOOGLE_CLIENT_ID"),
    requireEnv("GOOGLE_CLIENT_SECRET"),
    requireEnv("GOOGLE_REDIRECT_URI")
  );
}

export function getGoogleAuthUrl(state = "omni-copilot"): string {
  const client = createOAuthClient();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: GOOGLE_SCOPES,
    state
  });
}

interface StoredGoogleTokens {
  tokens: Credentials;
  userEmail: string;
  updatedAt: string;
}

export async function storeGoogleTokens(tokens: Credentials): Promise<string> {
  // Extract email from ID token
  let userEmail = "";
  
  if (tokens.id_token) {
    try {
      const decoded = decode(tokens.id_token) as { email?: string } | null;
      userEmail = decoded?.email || "";
    } catch (err) {
      console.error("Failed to decode ID token:", err);
    }
  }
  
  if (!userEmail) {
    throw new Error("Could not extract email from Google account. Please try again.");
  }

  await writeEncryptedJson({
    tokens,
    userEmail,
    updatedAt: new Date().toISOString()
  });

  return userEmail;
}

export async function getStoredGoogleTokens(): Promise<Credentials | null> {
  const payload = await readEncryptedJson<StoredGoogleTokens>();
  return payload?.tokens ?? null;
}

export async function getStoredUserEmail(): Promise<string | null> {
  const payload = await readEncryptedJson<StoredGoogleTokens>();
  if (!payload) {
    return null;
  }

  if (payload.userEmail) {
    return payload.userEmail;
  }

  // Backfill email for legacy token payloads that were stored before userEmail existed.
  if (payload.tokens?.access_token || payload.tokens?.refresh_token) {
    try {
      const client = createOAuthClient();
      client.setCredentials(payload.tokens);
      const oauth2 = google.oauth2({ version: "v2", auth: client });
      const me = await oauth2.userinfo.get();
      const email = me.data.email || null;

      if (email) {
        await writeEncryptedJson({
          tokens: payload.tokens,
          userEmail: email,
          updatedAt: new Date().toISOString()
        });
      }

      return email;
    } catch {
      return null;
    }
  }

  return null;
}

export async function getAuthorizedGoogleClient() {
  const client = createOAuthClient();
  const tokens = await getStoredGoogleTokens();

  if (!tokens?.access_token && !tokens?.refresh_token) {
    throw new Error("Google account is not connected. Visit /auth/google first.");
  }

  client.setCredentials(tokens);
  return client;
}

export async function disconnectGoogleAccount(): Promise<void> {
  const tokens = await getStoredGoogleTokens();

  if (tokens?.access_token) {
    try {
      const client = createOAuthClient();
      await client.revokeToken(tokens.access_token);
    } catch {
      // Even if revoke fails, continue clearing local tokens.
    }
  }

  await clearEncryptedJson();
}

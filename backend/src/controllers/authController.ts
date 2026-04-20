import { Request, Response } from "express";
import {
  createOAuthClient,
  disconnectGoogleAccount,
  getGoogleAuthUrl,
  getStoredGoogleTokens,
  getStoredUserEmail,
  storeGoogleTokens
} from "../services/google_auth_service";

function getFrontendBaseUrl(req: Request): string {
  const configured = process.env.FRONTEND_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  const host = req.hostname || "localhost";
  return `${req.protocol}://${host}:5173`;
}

export function startGoogleAuth(_req: Request, res: Response): void {
  try {
    const url = getGoogleAuthUrl();
    res.redirect(url);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Failed to start Google auth"
    });
  }
}

export async function handleGoogleCallback(req: Request, res: Response): Promise<void> {
  try {
    const code = typeof req.query.code === "string" ? req.query.code : "";
    if (!code) {
      res.status(400).json({ success: false, error: "Missing OAuth code" });
      return;
    }

    const client = createOAuthClient();
    const { tokens } = await client.getToken(code);
    
    // Store tokens and extract email
    const userEmail = await storeGoogleTokens(tokens);

    const redirectTarget = `${getFrontendBaseUrl(req)}/?google=connected&email=${encodeURIComponent(userEmail)}`;
    res.redirect(redirectTarget);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Google callback failed";
    const redirectTarget = `${getFrontendBaseUrl(req)}/?google=error&message=${encodeURIComponent(errorMessage)}`;
    res.redirect(redirectTarget);
  }
}

export async function googleAuthStatus(_req: Request, res: Response): Promise<void> {
  try {
    const tokens = await getStoredGoogleTokens();
    const email = await getStoredUserEmail();

    const hasTokens = Boolean(tokens?.access_token || tokens?.refresh_token);
    const connected = Boolean(email);

    res.json({
      success: true,
      connected,
      email: email || null,
      needsReconnect: hasTokens && !connected
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Status check failed"
    });
  }
}

export async function googleAuthDisconnect(_req: Request, res: Response): Promise<void> {
  try {
    await disconnectGoogleAccount();
    res.json({
      success: true,
      disconnected: true,
      message: "Google account disconnected successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Failed to disconnect Google account"
    });
  }
}

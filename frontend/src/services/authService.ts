import axios from "axios";
import { API_URL } from "./api";

export interface GoogleAuthStatus {
  success: boolean;
  connected: boolean;
  email: string | null;
  needsReconnect?: boolean;
}

export async function getGoogleAuthStatus(): Promise<GoogleAuthStatus> {
  const response = await axios.get(`${API_URL}/auth/google/status`);
  return response.data as GoogleAuthStatus;
}

export async function disconnectGoogleAuth(): Promise<void> {
  await axios.post(`${API_URL}/auth/google/disconnect`);
}

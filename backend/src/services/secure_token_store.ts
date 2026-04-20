import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

const TOKEN_DIR = path.join(process.cwd(), ".secure");
const TOKEN_FILE = path.join(TOKEN_DIR, "google_tokens.json");

type StoredPayload = {
  iv: string;
  tag: string;
  ciphertext: string;
};

function getEncryptionSecret(): string {
  const secret = process.env.OAUTH_TOKEN_ENCRYPTION_KEY || process.env.GOOGLE_CLIENT_SECRET;
  if (!secret) {
    throw new Error("Set OAUTH_TOKEN_ENCRYPTION_KEY to securely store OAuth tokens");
  }
  return secret;
}

function getKey(secret: string): Buffer {
  return crypto.createHash("sha256").update(secret).digest();
}

function encrypt(value: string): StoredPayload {
  const key = getKey(getEncryptionSecret());
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    iv: iv.toString("hex"),
    tag: tag.toString("hex"),
    ciphertext: ciphertext.toString("hex")
  };
}

function decrypt(payload: StoredPayload): string {
  const key = getKey(getEncryptionSecret());
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(payload.iv, "hex"));
  decipher.setAuthTag(Buffer.from(payload.tag, "hex"));

  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, "hex")),
    decipher.final()
  ]);

  return plaintext.toString("utf8");
}

export async function writeEncryptedJson(data: unknown): Promise<void> {
  await fs.mkdir(TOKEN_DIR, { recursive: true });
  const payload = encrypt(JSON.stringify(data));
  await fs.writeFile(TOKEN_FILE, JSON.stringify(payload, null, 2), "utf8");
}

export async function readEncryptedJson<T>(): Promise<T | null> {
  try {
    const raw = await fs.readFile(TOKEN_FILE, "utf8");
    const payload = JSON.parse(raw) as StoredPayload;
    const decrypted = decrypt(payload);
    return JSON.parse(decrypted) as T;
  } catch {
    return null;
  }
}

export async function clearEncryptedJson(): Promise<void> {
  try {
    await fs.unlink(TOKEN_FILE);
  } catch {
    // Ignore missing file and any cleanup errors.
  }
}

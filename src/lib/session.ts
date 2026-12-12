export type UserRole = "guest" | "admin";

export interface SessionPayload {
  role: "admin";
  username: string;
  exp: number;
}

export interface UserSession {
  role: UserRole;
  username: string;
  isAdmin: boolean;
}

export const SESSION_COOKIE_NAME = "spk_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari

function getSecretKey(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    "spk-laptop-dev-fallback-secret-change-in-prod"
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(getSecretKey()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  const enc = new TextEncoder();
  const body = toBase64Url(enc.encode(JSON.stringify(payload)));
  const key = await importHmacKey();
  const signature = await crypto.subtle.sign("HMAC", key, enc.encode(body));
  const sigStr = toBase64Url(new Uint8Array(signature));
  return `${body}.${sigStr}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionPayload | null> {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [body, sigStr] = parts;
  if (!body || !sigStr) return null;

  try {
    const enc = new TextEncoder();
    const key = await importHmacKey();
    const sigBytes = fromBase64Url(sigStr);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      enc.encode(body)
    );
    if (!valid) return null;

    const payloadBytes = fromBase64Url(body);
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as SessionPayload;

    if (payload.role !== "admin" || !payload.username || typeof payload.exp !== "number") {
      return null;
    }
    if (Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

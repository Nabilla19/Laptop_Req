import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifySessionToken,
  type UserSession,
} from "@/lib/session";

export const GUEST_SESSION: UserSession = {
  role: "guest",
  username: "Guest",
  isAdmin: false,
};

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

/**
 * Verifikasi kredensial Admin:
 * 1. Cek tabel AdminUser di database (jika tersedia dan cocok).
 * 2. Fallback ke ADMIN_USERNAME / ADMIN_PASSWORD di .env jika tabel kosong atau belum di-seed.
 */
export async function verifyAdminCredentials(
  username: string,
  password: string
): Promise<{ valid: boolean; username: string }> {
  const cleanUser = username.trim();

  try {
    const dbAdmin = await prisma.adminUser.findUnique({
      where: { username: cleanUser },
    });

    if (dbAdmin) {
      if (!dbAdmin.isActive) {
        return { valid: false, username: cleanUser };
      }
      const match = verifyPasswordHash(password, dbAdmin.passwordHash);
      return { valid: match, username: dbAdmin.username };
    }

    // Jika sudah ada admin lain di DB, jangan izinkan fallback default kecuali cocok env & DB kosong
    const adminCount = await prisma.adminUser.count();
    if (adminCount > 0) {
      return { valid: false, username: cleanUser };
    }
  } catch {
    // Jika tabel AdminUser belum dibuat di DB, fallback ke .env
  }

  const expectedUser = process.env.ADMIN_USERNAME || "admin";
  const expectedPass = process.env.ADMIN_PASSWORD || "admin123";
  const valid = safeEqual(cleanUser, expectedUser) && safeEqual(password, expectedPass);
  return { valid, username: expectedUser };
}

export async function getSession(): Promise<UserSession> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const payload = await verifySessionToken(token);
    if (!payload) return GUEST_SESSION;
    return {
      role: "admin",
      username: payload.username,
      isAdmin: true,
    };
  } catch {
    return GUEST_SESSION;
  }
}

export async function createAdminSession(username: string): Promise<void> {
  const exp = Date.now() + SESSION_TTL_SECONDS * 1000;
  const token = await signSessionToken({
    role: "admin",
    username,
    exp,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function requireAdmin(): Promise<
  { authorized: true; session: UserSession } | { authorized: false; response: NextResponse }
> {
  const session = await getSession();
  if (!session.isAdmin) {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: "Akses ditolak. Fitur ini khusus Admin." },
        { status: 403 }
      ),
    };
  }
  return { authorized: true, session };
}

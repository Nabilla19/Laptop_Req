import { NextRequest, NextResponse } from "next/server";
import { createAdminSession, verifyAdminCredentials } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const username = String(body.username ?? "");
    const password = String(body.password ?? "");

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username dan password wajib diisi." },
        { status: 400 }
      );
    }

    const result = await verifyAdminCredentials(username, password);
    if (!result.valid) {
      return NextResponse.json(
        { error: "Username atau password Admin salah." },
        { status: 401 }
      );
    }

    await createAdminSession(result.username);
    return NextResponse.json({
      success: true,
      user: { role: "admin", username: result.username, isAdmin: true },
    });
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json(
      { error: "Gagal memproses login." },
      { status: 500 }
    );
  }
}

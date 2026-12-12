import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireAdmin } from "@/lib/auth";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const admins = await prisma.adminUser.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return NextResponse.json({ data: admins });
  } catch (error) {
    console.error("GET /api/admins error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil daftar akun admin" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json();
    const username = String(body.username ?? "").trim();
    const name = String(body.name ?? "").trim();
    const password = String(body.password ?? "");

    if (!username || !name || password.length < 6) {
      return NextResponse.json(
        { error: "Username, nama, dan password (min 6 karakter) wajib diisi." },
        { status: 400 }
      );
    }

    const admin = await prisma.adminUser.create({
      data: {
        username,
        name,
        passwordHash: hashPassword(password),
        role: "admin",
        isActive: true,
      },
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ data: admin }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes("Unique constraint")) {
      return NextResponse.json(
        { error: "Username sudah terdaftar." },
        { status: 409 }
      );
    }
    console.error("POST /api/admins error:", error);
    return NextResponse.json({ error: "Gagal membuat akun admin" }, { status: 500 });
  }
}

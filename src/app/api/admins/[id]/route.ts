import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireAdmin } from "@/lib/auth";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const { id } = await params;
    const body = await request.json();

    const updateData: {
      name?: string;
      passwordHash?: string;
      isActive?: boolean;
    } = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (!name) {
        return NextResponse.json({ error: "Nama tidak boleh kosong." }, { status: 400 });
      }
      updateData.name = name;
    }

    if (body.password !== undefined && String(body.password) !== "") {
      const pw = String(body.password);
      if (pw.length < 6) {
        return NextResponse.json(
          { error: "Password minimal 6 karakter." },
          { status: 400 }
        );
      }
      updateData.passwordHash = hashPassword(pw);
    }

    if (body.isActive !== undefined) {
      updateData.isActive = Boolean(body.isActive);
    }

    const updated = await prisma.adminUser.update({
      where: { id },
      data: updateData,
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

    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error("PUT /api/admins/[id] error:", error);
    return NextResponse.json({ error: "Gagal memperbarui akun admin" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const { id } = await params;
    const totalActive = await prisma.adminUser.count({ where: { isActive: true } });
    const target = await prisma.adminUser.findUnique({ where: { id } });

    if (!target) {
      return NextResponse.json({ error: "Akun admin tidak ditemukan" }, { status: 404 });
    }

    if (target.isActive && totalActive <= 1) {
      return NextResponse.json(
        { error: "Tidak dapat menghapus satu-satunya akun Admin yang aktif." },
        { status: 400 }
      );
    }

    await prisma.adminUser.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admins/[id] error:", error);
    return NextResponse.json({ error: "Gagal menghapus akun admin" }, { status: 500 });
  }
}

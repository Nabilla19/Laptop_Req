import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const history = await prisma.recommendationHistory.findUnique({
      where: { id },
      include: {
        items: {
          orderBy: { rank: "asc" },
          include: {
            laptop: {
              select: {
                company: true,
                product: true,
                priceEuros: true,
                ram: true,
                storageGb: true,
                weight: true,
                cpuScore: true,
              },
            },
          },
        },
      },
    });

    if (!history) {
      return NextResponse.json({ error: "Riwayat tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ data: history });
  } catch (error) {
    console.error("GET /api/history/[id] error:", error);
    return NextResponse.json({ error: "Gagal mengambil detail riwayat" }, { status: 500 });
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
    await prisma.recommendationHistory.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/history/[id] error:", error);
    return NextResponse.json({ error: "Gagal menghapus riwayat" }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const { id } = await params;
    const body = await request.json();
    const label = String(body.label ?? "").trim();
    const description = body.description !== undefined ? (String(body.description).trim() || null) : undefined;
    const weights = body.weights as Record<string, number> | undefined;

    if (!label || !weights) {
      return NextResponse.json({ error: "Label dan bobot wajib diisi." }, { status: 400 });
    }

    const total = ["C1", "C2", "C3", "C4", "C5"].reduce(
      (sum, code) => sum + Number(weights[code] ?? 0),
      0
    );
    if (Math.abs(total - 1.0) > 0.001) {
      return NextResponse.json(
        { error: `Total bobot harus 100%. Saat ini: ${(total * 100).toFixed(1)}%` },
        { status: 400 }
      );
    }

    const preset = await prisma.weightPreset.update({
      where: { id },
      data: {
        label,
        description,
        weights: JSON.stringify({
          C1: Number(weights.C1),
          C2: Number(weights.C2),
          C3: Number(weights.C3),
          C4: Number(weights.C4),
          C5: Number(weights.C5),
        }),
      },
    });

    return NextResponse.json({ data: preset });
  } catch (error) {
    console.error("PUT /api/presets/[id] error:", error);
    return NextResponse.json({ error: "Gagal memperbarui preset" }, { status: 500 });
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
    await prisma.weightPreset.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/presets/[id] error:", error);
    return NextResponse.json({ error: "Gagal menghapus preset" }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

function validateWeightMap(weights: Record<string, number>): string | null {
  const codes = ["C1", "C2", "C3", "C4", "C5"];
  let total = 0;
  for (const code of codes) {
    const val = Number(weights[code]);
    if (isNaN(val) || val < 0 || val > 1) {
      return `Bobot ${code} harus antara 0 dan 1.`;
    }
    total += val;
  }
  if (Math.abs(total - 1.0) > 0.001) {
    return `Total bobot harus 100%. Saat ini: ${(total * 100).toFixed(1)}%`;
  }
  return null;
}

export async function GET() {
  try {
    const presets = await prisma.weightPreset.findMany({
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ data: presets });
  } catch (error) {
    console.error("GET /api/presets error:", error);
    return NextResponse.json({ error: "Gagal mengambil daftar preset" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json();
    const label = String(body.label ?? "").trim();
    const description = body.description ? String(body.description).trim() : null;
    const weights = body.weights as Record<string, number> | undefined;

    if (!label || !weights) {
      return NextResponse.json(
        { error: "Label dan bobot preset wajib diisi." },
        { status: 400 }
      );
    }

    const weightErr = validateWeightMap(weights);
    if (weightErr) {
      return NextResponse.json({ error: weightErr }, { status: 400 });
    }

    const rawName = String(body.name ?? label)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    const name = rawName || `preset_${Date.now()}`;

    const preset = await prisma.weightPreset.create({
      data: {
        name,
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

    return NextResponse.json({ data: preset }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes("Unique constraint")) {
      return NextResponse.json(
        { error: "Nama preset sudah digunakan. Gunakan nama lain." },
        { status: 409 }
      );
    }
    console.error("POST /api/presets error:", error);
    return NextResponse.json({ error: "Gagal membuat preset" }, { status: 500 });
  }
}

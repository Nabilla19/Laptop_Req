import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { scoreCPU } from "@/lib/data-parser";
import { requireAdmin } from "@/lib/auth";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const laptop = await prisma.laptop.findUnique({ where: { id } });
    if (!laptop) {
      return NextResponse.json({ error: "Laptop tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ data: laptop });
  } catch (error) {
    console.error("GET /api/laptops/[id] error:", error);
    return NextResponse.json({ error: "Gagal mengambil data" }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const { id } = await params;
    const body = await request.json();

    let cpuScore =
      body.cpuScore !== undefined && body.cpuScore !== "" && body.cpuScore !== null
        ? parseInt(body.cpuScore)
        : undefined;
    let cpuScoreMethod = body.cpuScoreMethod ?? undefined;

    if (body.cpu !== undefined && cpuScore === undefined) {
      const result = scoreCPU(body.cpu);
      cpuScore = result.score;
      cpuScoreMethod = result.method;
    }

    const inches =
      body.inches === "" || body.inches === null
        ? null
        : body.inches !== undefined
        ? parseFloat(body.inches)
        : undefined;

    const laptop = await prisma.laptop.update({
      where: { id },
      data: {
        company: body.company ? String(body.company).trim() : undefined,
        product: body.product ? String(body.product).trim() : undefined,
        typeName: body.typeName !== undefined ? (String(body.typeName).trim() || null) : undefined,
        inches: inches !== undefined && !Number.isNaN(inches) ? inches : inches === null ? null : undefined,
        screenResolution:
          body.screenResolution !== undefined
            ? String(body.screenResolution).trim() || null
            : undefined,
        cpu: body.cpu !== undefined ? (String(body.cpu).trim() || null) : undefined,
        ram: body.ram !== undefined ? parseInt(body.ram) : undefined,
        memory: body.memory !== undefined ? (String(body.memory).trim() || null) : undefined,
        storageGb: body.storageGb !== undefined ? parseInt(body.storageGb) : undefined,
        storageTypes: body.storageTypes ?? undefined,
        gpu: body.gpu !== undefined ? (String(body.gpu).trim() || null) : undefined,
        opSys: body.opSys !== undefined ? (String(body.opSys).trim() || null) : undefined,
        weight: body.weight !== undefined ? parseFloat(body.weight) : undefined,
        priceEuros: body.priceEuros !== undefined ? parseFloat(body.priceEuros) : undefined,
        cpuScore,
        cpuScoreMethod,
      },
    });

    return NextResponse.json({ data: laptop });
  } catch (error) {
    console.error("PUT /api/laptops/[id] error:", error);
    return NextResponse.json({ error: "Gagal memperbarui data" }, { status: 500 });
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
    await prisma.laptop.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/laptops/[id] error:", error);
    return NextResponse.json({ error: "Gagal menghapus data" }, { status: 500 });
  }
}

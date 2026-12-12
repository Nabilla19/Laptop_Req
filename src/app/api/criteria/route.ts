import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { DEFAULT_CRITERIA } from "@/lib/constants";

export async function GET() {
  try {
    const [criteria, presets] = await Promise.all([
      prisma.criteria.findMany({ orderBy: { code: "asc" } }),
      prisma.weightPreset.findMany({ orderBy: { createdAt: "asc" } }),
    ]);
    return NextResponse.json({ criteria, presets });
  } catch (error) {
    console.error("GET /api/criteria error:", error);
    return NextResponse.json({ error: "Gagal mengambil data kriteria" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json();

    if (body.resetDefault) {
      const updated = await prisma.$transaction(
        DEFAULT_CRITERIA.map((c) =>
          prisma.criteria.upsert({
            where: { code: c.code },
            update: {
              name: c.name,
              weight: c.weight,
              attrType: c.attrType,
              description: c.description ?? null,
              extractRule: c.extractRule ?? null,
            },
            create: {
              code: c.code,
              name: c.name,
              weight: c.weight,
              attrType: c.attrType,
              description: c.description ?? null,
              extractRule: c.extractRule ?? null,
            },
          })
        )
      );
      return NextResponse.json({ criteria: updated });
    }

    const { criteria } = body as {
      criteria: {
        code: string;
        weight: number;
        name: string;
        attrType: string;
        description?: string | null;
      }[];
    };

    if (!Array.isArray(criteria) || criteria.length === 0) {
      return NextResponse.json({ error: "Data kriteria tidak valid." }, { status: 400 });
    }

    const total = criteria.reduce((sum, c) => sum + c.weight, 0);
    if (Math.abs(total - 1.0) > 0.001) {
      return NextResponse.json(
        { error: `Total bobot harus 100%. Saat ini: ${(total * 100).toFixed(2)}%` },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(
      criteria.map((c) =>
        prisma.criteria.update({
          where: { code: c.code },
          data: {
            weight: c.weight,
            name: c.name,
            attrType: c.attrType === "cost" ? "cost" : "benefit",
            description: c.description !== undefined ? c.description : undefined,
          },
        })
      )
    );

    return NextResponse.json({ criteria: updated });
  } catch (error) {
    console.error("PUT /api/criteria error:", error);
    return NextResponse.json({ error: "Gagal memperbarui kriteria" }, { status: 500 });
  }
}

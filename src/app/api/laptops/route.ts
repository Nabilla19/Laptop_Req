import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { scoreCPU } from "@/lib/data-parser";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1") || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "20") || 20));
    const search = searchParams.get("search") ?? "";
    const company = searchParams.get("company") ?? "";
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    const typeName = searchParams.get("typeName") ?? "";

    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { company: { contains: search, mode: "insensitive" } },
        { product: { contains: search, mode: "insensitive" } },
        { cpu: { contains: search, mode: "insensitive" } },
      ];
    }

    if (company) {
      where.company = { equals: company, mode: "insensitive" };
    }

    if (typeName) {
      where.typeName = { equals: typeName, mode: "insensitive" };
    }

    if (minPrice || maxPrice) {
      where.priceEuros = {};
      if (minPrice) (where.priceEuros as Record<string, number>).gte = parseFloat(minPrice);
      if (maxPrice) (where.priceEuros as Record<string, number>).lte = parseFloat(maxPrice);
    }

    const [laptops, total, brandRows, typeRows] = await Promise.all([
      prisma.laptop.findMany({
        where,
        skip,
        take: limit,
        orderBy: { priceEuros: "asc" },
      }),
      prisma.laptop.count({ where }),
      prisma.laptop.findMany({
        select: { company: true },
        distinct: ["company"],
        orderBy: { company: "asc" },
      }),
      prisma.laptop.findMany({
        where: { typeName: { not: null } },
        select: { typeName: true },
        distinct: ["typeName"],
        orderBy: { typeName: "asc" },
      }),
    ]);

    return NextResponse.json({
      data: laptops,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        brands: brandRows.map((b) => b.company).filter(Boolean),
        types: typeRows.map((t) => t.typeName).filter((t): t is string => Boolean(t)),
      },
    });
  } catch (error) {
    console.error("GET /api/laptops error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data laptop" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json();

    const company = String(body.company ?? "").trim();
    const product = String(body.product ?? "").trim();
    const ram = parseInt(body.ram);
    const storageGb = parseInt(body.storageGb);
    const weight = parseFloat(body.weight);
    const priceEuros = parseFloat(body.priceEuros);

    if (!company || !product || isNaN(ram) || isNaN(storageGb) || isNaN(weight) || isNaN(priceEuros)) {
      return NextResponse.json(
        { error: "Field wajib (Merek, Model, RAM, Storage, Berat, Harga) harus valid." },
        { status: 400 }
      );
    }

    const cpuStr = body.cpu ? String(body.cpu).trim() : null;
    let cpuScore: number | null =
      body.cpuScore !== undefined && body.cpuScore !== "" && body.cpuScore !== null
        ? parseInt(body.cpuScore)
        : null;
    let cpuScoreMethod: string | null = body.cpuScoreMethod ?? null;

    if (cpuScore === null && cpuStr) {
      const scored = scoreCPU(cpuStr);
      cpuScore = scored.score;
      cpuScoreMethod = scored.method;
    }

    const inches =
      body.inches !== undefined && body.inches !== "" && body.inches !== null
        ? parseFloat(body.inches)
        : null;

    const laptop = await prisma.laptop.create({
      data: {
        company,
        product,
        typeName: body.typeName ? String(body.typeName).trim() : null,
        inches: inches !== null && !isNaN(inches) ? inches : null,
        screenResolution: body.screenResolution ? String(body.screenResolution).trim() : null,
        cpu: cpuStr,
        ram,
        memory: body.memory ? String(body.memory).trim() : `${storageGb}GB`,
        storageGb,
        storageTypes: body.storageTypes ?? "[]",
        gpu: body.gpu ? String(body.gpu).trim() : null,
        opSys: body.opSys ? String(body.opSys).trim() : null,
        weight,
        priceEuros,
        cpuScore,
        cpuScoreMethod,
        isDemo: false,
      },
    });

    return NextResponse.json({ data: laptop }, { status: 201 });
  } catch (error) {
    console.error("POST /api/laptops error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan data laptop" },
      { status: 500 }
    );
  }
}

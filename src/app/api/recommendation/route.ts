/**
 * POST /api/recommendation
 *
 * Jalankan kalkulasi SAW berdasarkan preferensi pengguna,
 * simpan hasilnya ke RecommendationHistory, dan kembalikan ranking.
 *
 * GET /api/recommendation
 * Ambil daftar history rekomendasi (ringkasan).
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { EURO_TO_IDR, WEIGHT_PRESETS, type PresetKey } from "@/lib/constants";
import { getSession } from "@/lib/auth";
import {
  calculateSAWScores,
  filterByBudget,
  generateExplanation,
  type CriteriaConfig,
  type LaptopValues,
} from "@/lib/saw-calculator";

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    const body = await request.json();
    const {
      budgetMax,
      usageType,
      screenPref,
      priorityPref,
      customWeights,
      topN = 10,
    } = body as {
      budgetMax?: number | null;
      usageType?: string | null;
      screenPref?: string | null;
      priorityPref?: string | null;
      customWeights?: Record<string, number> | null;
      topN?: number;
    };

    // ─── 1. Ambil kriteria aktif dari DB ───────────────────────────────────────
    const criteriaRows = await prisma.criteria.findMany({
      orderBy: { code: "asc" },
    });

    if (criteriaRows.length === 0) {
      return NextResponse.json(
        { error: "Kriteria belum diatur. Admin perlu menjalankan seed terlebih dahulu." },
        { status: 400 }
      );
    }

    // Tentukan bobot yang dipakai:
    // 1. Jika Admin mengirim customWeights -> pakai customWeights
    // 2. Jika usageType adalah preset (bukan "system" / null) -> cari di DB WeightPreset lalu fallback WEIGHT_PRESETS
    // 3. Default -> pakai bobot Criteria aktif dari DB
    let resolvedWeights: Record<string, number> | null = null;
    let presetLabel: string | null = usageType ?? null;

    if (customWeights && session.isAdmin) {
      resolvedWeights = customWeights;
      presetLabel = usageType ?? "custom";
    } else if (usageType && usageType !== "system") {
      const dbPreset = await prisma.weightPreset.findUnique({
        where: { name: usageType },
      });
      if (dbPreset) {
        resolvedWeights = JSON.parse(dbPreset.weights) as Record<string, number>;
        presetLabel = dbPreset.name;
      } else if (usageType in WEIGHT_PRESETS) {
        resolvedWeights = { ...WEIGHT_PRESETS[usageType as PresetKey].weights };
        presetLabel = usageType;
      }
    }

    const criteriaConfig: CriteriaConfig[] = criteriaRows.map((c) => ({
      code: c.code,
      weight: resolvedWeights?.[c.code] ?? c.weight,
      attrType: c.attrType as "benefit" | "cost",
    }));

    // Validasi total bobot
    const totalWeight = criteriaConfig.reduce((sum, c) => sum + c.weight, 0);
    if (Math.abs(totalWeight - 1.0) > 0.001) {
      return NextResponse.json(
        {
          error: `Total bobot harus 100%. Saat ini: ${(totalWeight * 100).toFixed(2)}%`,
        },
        { status: 400 }
      );
    }

    // ─── 2. Ambil data laptop dari DB ─────────────────────────────────────────
    const laptopRows = await prisma.laptop.findMany({
      select: {
        id: true,
        company: true,
        product: true,
        typeName: true,
        cpu: true,
        priceEuros: true,
        cpuScore: true,
        ram: true,
        storageGb: true,
        weight: true,
      },
    });

    if (laptopRows.length === 0) {
      return NextResponse.json(
        { error: "Belum ada data laptop di database." },
        { status: 400 }
      );
    }

    const laptopMetaMap = new Map(
      laptopRows.map((l) => [l.id, { typeName: l.typeName, cpu: l.cpu }])
    );

    const laptops: LaptopValues[] = laptopRows.map((l) => ({
      id: l.id,
      company: l.company,
      product: l.product,
      priceEuros: l.priceEuros,
      cpuScore: l.cpuScore ?? 0,
      ram: l.ram,
      storageGb: l.storageGb,
      weight: l.weight,
    }));

    // ─── 3. Filter anggaran ───────────────────────────────────────────────────
    const filtered = filterByBudget(laptops, budgetMax ?? null);

    if (filtered.length === 0) {
      return NextResponse.json(
        {
          error: `Tidak ada laptop dalam anggaran Rp${Math.round(
            (budgetMax ?? 0) * EURO_TO_IDR
          ).toLocaleString("id-ID")}. Coba naikkan anggaran.`,
        },
        { status: 400 }
      );
    }

    // ─── 4. Hitung SAW ────────────────────────────────────────────────────────
    const result = calculateSAWScores(filtered, criteriaConfig);
    const safeTopN = Math.min(Math.max(1, Number(topN) || 10), 50, result.alternatives.length);
    const topAlternatives = result.alternatives.slice(0, safeTopN);

    // ─── 5. Simpan ke history ─────────────────────────────────────────────────
    const weightsSnapshot = JSON.stringify(result.weightsUsed);

    const history = await prisma.recommendationHistory.create({
      data: {
        budgetMax: budgetMax ?? null,
        usageType: presetLabel,
        screenPref: screenPref ?? null,
        priorityPref: priorityPref ?? null,
        weightsUsed: weightsSnapshot,
        totalAlternatives: result.totalAlternatives,
        presetUsed: presetLabel,
        items: {
          create: topAlternatives.map((alt) => ({
            laptopId: alt.id,
            rank: alt.rank,
            sawScore: alt.sawScore,
            normalizedMatrix: JSON.stringify(alt.normalizedValues),
            weightedValues: JSON.stringify(alt.weightedValues),
            rawValues: JSON.stringify(alt.rawValues),
          })),
        },
      },
    });

    return NextResponse.json({
      historyId: history.id,
      calculatedAt: history.calculatedAt,
      totalAlternatives: result.totalAlternatives,
      filtered: filtered.length,
      topN: topAlternatives.length,
      weightsUsed: result.weightsUsed,
      maxValues: result.maxValues,
      minValues: result.minValues,
      criteriaConfig: result.criteriaConfig,
      results: topAlternatives.map((alt) => {
        const meta = laptopMetaMap.get(alt.id);
        return {
          rank: alt.rank,
          sawScore: alt.sawScore,
          id: alt.id,
          company: alt.company,
          product: alt.product,
          typeName: meta?.typeName ?? null,
          cpu: meta?.cpu ?? null,
          explanation: generateExplanation(alt, criteriaConfig, alt.rank, result.totalAlternatives),
          rawValues: alt.rawValues,
          normalizedValues: alt.normalizedValues,
          weightedValues: alt.weightedValues,
        };
      }),
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("POST /api/recommendation error:", msg, error);
    return NextResponse.json(
      { error: `Gagal menjalankan kalkulasi rekomendasi: ${msg}` },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1") || 1);
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") ?? "10") || 10));
    const skip = (page - 1) * limit;

    const [histories, total] = await Promise.all([
      prisma.recommendationHistory.findMany({
        skip,
        take: limit,
        orderBy: { calculatedAt: "desc" },
        include: {
          items: {
            take: 3,
            orderBy: { rank: "asc" },
            include: {
              laptop: {
                select: { company: true, product: true, priceEuros: true },
              },
            },
          },
        },
      }),
      prisma.recommendationHistory.count(),
    ]);

    return NextResponse.json({
      data: histories,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET /api/recommendation error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data rekomendasi" },
      { status: 500 }
    );
  }
}

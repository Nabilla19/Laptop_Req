"use client";

import { useState, useEffect } from "react";
import {
  WEIGHT_PRESETS,
  CRITERIA_NAMES,
  EURO_TO_IDR,
  formatEuro,
  type PresetKey,
} from "@/lib/constants";
import { useRole } from "../components/RoleContext";
import {
  Star,
  SlidersHorizontal,
  AlertTriangle,
  Sparkles,
  Calculator,
  ChevronUp,
  ChevronDown,
  Check,
  GraduationCap,
  Laptop,
  Palette,
  Gamepad2,
  Plane,
  Coins,
  ListOrdered,
  ShieldCheck,
} from "lucide-react";

interface PresetOption {
  name: string;
  label: string;
  description: string | null;
  weights: Record<string, number>;
}

interface RecommendationResult {
  rank: number;
  sawScore: number;
  id: string;
  company: string;
  product: string;
  typeName?: string | null;
  cpu?: string | null;
  explanation?: string;
  rawValues: Record<string, number>;
  normalizedValues: Record<string, number>;
  weightedValues: Record<string, number>;
}

interface CriteriaConfigItem {
  code: string;
  weight: number;
  attrType: "benefit" | "cost";
}

interface RecommendationResponse {
  historyId: string;
  calculatedAt: string;
  totalAlternatives: number;
  filtered: number;
  topN: number;
  weightsUsed: Record<string, number>;
  maxValues: Record<string, number>;
  minValues: Record<string, number>;
  criteriaConfig: CriteriaConfigItem[];
  results: RecommendationResult[];
}

const PRESET_ICONS: Record<string, React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>> = {
  system: ShieldCheck,
  kuliah_umum: GraduationCap,
  pemrograman: Laptop,
  desain_grafis: Palette,
  gaming: Gamepad2,
  mobilitas_tinggi: Plane,
};

const CRITERIA_UNITS: Record<string, string> = {
  C1: "€",
  C2: "/100",
  C3: "GB",
  C4: "GB",
  C5: "kg",
};

const CODES = ["C1", "C2", "C3", "C4", "C5"] as const;

export default function RecommendationPage() {
  const { isAdmin } = useRole();

  const [systemWeights, setSystemWeights] = useState<Record<string, number>>({
    C1: 0.3,
    C2: 0.25,
    C3: 0.2,
    C4: 0.15,
    C5: 0.1,
  });
  const [presets, setPresets] = useState<PresetOption[]>(() =>
    (Object.keys(WEIGHT_PRESETS) as PresetKey[]).map((key) => ({
      name: key,
      label: WEIGHT_PRESETS[key].label,
      description: WEIGHT_PRESETS[key].description,
      weights: { ...WEIGHT_PRESETS[key].weights },
    }))
  );

  const [selectedProfile, setSelectedProfile] = useState<string>("system");
  const [budgetMax, setBudgetMax] = useState<string>("");
  const [topN, setTopN] = useState<number>(10);
  const [customWeights, setCustomWeights] = useState<Record<string, number>>({
    C1: 0.3,
    C2: 0.25,
    C3: 0.2,
    C4: 0.15,
    C5: 0.1,
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RecommendationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAuditMatrix, setShowAuditMatrix] = useState(false);

  // Sinkronkan kriteria aktif & preset dari database
  useEffect(() => {
    async function loadConfig() {
      try {
        const res = await fetch("/api/criteria");
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.criteria) && data.criteria.length > 0) {
          const wMap: Record<string, number> = {};
          for (const c of data.criteria) {
            wMap[c.code] = c.weight;
          }
          setSystemWeights(wMap);
          setCustomWeights(wMap);
        }
        if (Array.isArray(data.presets) && data.presets.length > 0) {
          setPresets(
            data.presets.map((p: { name: string; label: string; description: string | null; weights: string }) => ({
              name: p.name,
              label: p.label,
              description: p.description,
              weights: JSON.parse(p.weights) as Record<string, number>,
            }))
          );
        }
      } catch {
        // Fallback ke default constants
      }
    }
    loadConfig();
  }, []);

  const selectedPresetObj = presets.find((p) => p.name === selectedProfile);
  const activeWeights =
    selectedProfile === "custom"
      ? customWeights
      : selectedProfile === "system"
      ? systemWeights
      : selectedPresetObj?.weights ?? systemWeights;

  const totalWeight = CODES.reduce((s, c) => s + (activeWeights[c] ?? 0), 0);
  const weightValid = Math.abs(totalWeight - 1.0) < 0.001;

  const handleSelectProfile = (name: string) => {
    setSelectedProfile(name);
    if (name === "system") {
      setCustomWeights({ ...systemWeights });
    } else if (name !== "custom") {
      const found = presets.find((p) => p.name === name);
      if (found) setCustomWeights({ ...found.weights });
    }
  };

  const handleCalculate = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const payload: Record<string, unknown> = {
        budgetMax: budgetMax ? parseFloat(budgetMax) / EURO_TO_IDR : null,
        usageType: selectedProfile,
        topN,
      };
      if (isAdmin && selectedProfile === "custom") {
        payload.customWeights = customWeights;
      }

      const res = await fetch("/api/recommendation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Terjadi kesalahan saat memproses rekomendasi");
      setResult(data);
      setShowAuditMatrix(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[10px] shadow-[6px_6px_0px_#171717] p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#F4D35E] border border-[#171717] rounded-[4px] font-['Space_Grotesk',sans-serif] text-xs font-bold uppercase tracking-wider text-[#171717]">
            <Star size={14} fill="#F4D35E" stroke="#171717" /> Rekomendasi SAW
          </div>
          <span className="neo-badge bg-[#B8E0D2] text-[#171717]">
            {isAdmin ? "Admin (Mode Lengkap + Audit)" : "Guest"}
          </span>
        </div>
        <h1 className="font-['Space_Grotesk',sans-serif] text-2xl md:text-3xl font-extrabold text-[#171717] uppercase tracking-tight">
          Cari Laptop Terbaik Untuk Anda
        </h1>
        <p className="font-['Inter',sans-serif] text-xs md:text-sm text-[#666666] mt-1 max-w-2xl">
          Pilih kebutuhan penggunaan dan batas anggaran, lalu sistem akan merangking laptop paling optimal secara otomatis.
        </p>
      </div>

      {/* Control Panel */}
      <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[8px] shadow-[6px_6px_0px_#171717] p-5 md:p-6 space-y-5">
        {/* Step 1: Kebutuhan */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-['Space_Grotesk',sans-serif] text-xs md:text-sm font-bold text-[#171717] uppercase tracking-wide flex items-center gap-2">
              <span className="w-5 h-5 bg-[#F4D35E] border border-[#171717] rounded-full flex items-center justify-center text-xs font-black">
                1
              </span>
              Pilih Kebutuhan Penggunaan
            </h2>
            <span className="text-[11px] font-['Inter',sans-serif] text-[#666666]">
              {selectedProfile === "system"
                ? "Standar Sistem"
                : selectedProfile === "custom"
                ? "Bobot Kustom Admin"
                : selectedPresetObj?.label}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {/* System Default Option */}
            <button
              type="button"
              onClick={() => handleSelectProfile("system")}
              className={`p-3 rounded-[6px] border-2 border-[#171717] text-left transition-all flex flex-col justify-between min-h-[88px] ${
                selectedProfile === "system"
                  ? "bg-[#F4D35E] shadow-[3px_3px_0px_#171717] -translate-y-0.5"
                  : "bg-[#FFFFFF] hover:bg-[#EAE8E1]"
              }`}
            >
              <div className="flex items-center justify-between w-full mb-1">
                <ShieldCheck size={18} strokeWidth={2.2} />
                {selectedProfile === "system" && <Check size={14} strokeWidth={3} />}
              </div>
              <div>
                <p className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717]">
                  Standar Sistem
                </p>
                <p className="font-['Inter',sans-serif] text-[10px] text-[#666666] line-clamp-2 mt-0.5 leading-tight">
                  Bobot default yang ditetapkan Admin
                </p>
              </div>
            </button>

            {/* DB / Constant Presets */}
            {presets.map((preset) => {
              const isActive = selectedProfile === preset.name;
              const PresetIcon = PRESET_ICONS[preset.name] ?? Star;
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => handleSelectProfile(preset.name)}
                  className={`p-3 rounded-[6px] border-2 border-[#171717] text-left transition-all flex flex-col justify-between min-h-[88px] ${
                    isActive
                      ? "bg-[#F4D35E] shadow-[3px_3px_0px_#171717] -translate-y-0.5"
                      : "bg-[#FFFFFF] hover:bg-[#EAE8E1]"
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-1">
                    <PresetIcon size={18} strokeWidth={2.2} className="text-[#171717]" />
                    {isActive && <Check size={14} strokeWidth={3} className="text-[#171717]" />}
                  </div>
                  <div>
                    <p className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] leading-snug">
                      {preset.label}
                    </p>
                    {preset.description && (
                      <p className="font-['Inter',sans-serif] text-[10px] text-[#666666] line-clamp-2 mt-0.5 leading-tight">
                        {preset.description}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}

            {/* Custom Slider Option (Admin Only) */}
            {isAdmin && (
              <button
                type="button"
                onClick={() => handleSelectProfile("custom")}
                className={`p-3 rounded-[6px] border-2 border-[#171717] text-left transition-all flex flex-col justify-between min-h-[88px] ${
                  selectedProfile === "custom"
                    ? "bg-[#C9B8F5] shadow-[3px_3px_0px_#171717] -translate-y-0.5"
                    : "bg-[#FFFFFF] hover:bg-[#EAE8E1]"
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <SlidersHorizontal size={18} strokeWidth={2.2} />
                  {selectedProfile === "custom" && <Check size={14} strokeWidth={3} />}
                </div>
                <div>
                  <p className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717]">
                    Kustom Manual (Admin)
                  </p>
                  <p className="font-['Inter',sans-serif] text-[10px] text-[#666666] line-clamp-2 mt-0.5 leading-tight">
                    Uji simulasi bobot C1–C5 secara langsung
                  </p>
                </div>
              </button>
            )}
          </div>
        </div>

        {/* Admin-Only Custom Sliders (only rendered when Admin picks Custom) */}
        {isAdmin && selectedProfile === "custom" && (
          <div className="bg-[#F8F7F2] border-2 border-[#171717] rounded-[8px] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-['Space_Grotesk',sans-serif] text-xs font-bold uppercase">
                Simulasi Bobot Kriteria (Admin)
              </span>
              <span
                className={`neo-badge ${weightValid ? "bg-[#B8E0D2]" : "bg-[#FF9B85]"}`}
              >
                Total: {(totalWeight * 100).toFixed(0)}% {weightValid ? "Valid" : "(Harus 100%)"}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {CODES.map((code) => (
                <div key={code} className="bg-[#FFFFFF] border border-[#171717] rounded-[6px] p-2.5">
                  <div className="flex justify-between text-[11px] font-bold mb-1">
                    <span>{code} · {CRITERIA_NAMES[code]}</span>
                    <span>{((customWeights[code] ?? 0) * 100).toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={customWeights[code] ?? 0}
                    onChange={(e) =>
                      setCustomWeights((prev) => ({
                        ...prev,
                        [code]: parseFloat(e.target.value),
                      }))
                    }
                    className="w-full cursor-pointer"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Budget & Top N & Run */}
        <div className="bg-[#F8F7F2] border-2 border-[#171717] rounded-[8px] p-4 md:p-5">
          <h2 className="font-['Space_Grotesk',sans-serif] text-xs md:text-sm font-bold text-[#171717] uppercase tracking-wide flex items-center gap-2 mb-3">
            <span className="w-5 h-5 bg-[#F4D35E] border border-[#171717] rounded-full flex items-center justify-center text-xs font-black">
              2
            </span>
            Anggaran &amp; Jumlah Hasil
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end">
            <div className="lg:col-span-5">
              <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] flex items-center gap-1.5 mb-1.5">
                <Coins size={14} /> Batas Anggaran Maksimal (IDR)
              </label>
              <input
                type="number"
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                placeholder="Contoh: 15000000 (Kosong = Semua Harga)"
                className="neo-input w-full"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] flex items-center gap-1.5 mb-1.5">
                <ListOrdered size={14} /> Tampilkan Top
              </label>
              <select
                value={topN}
                onChange={(e) => setTopN(parseInt(e.target.value))}
                className="neo-input w-full cursor-pointer"
              >
                {[5, 10, 20].map((n) => (
                  <option key={n} value={n}>
                    {n} Laptop Terbaik
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <button
                type="button"
                onClick={handleCalculate}
                disabled={loading || !weightValid}
                className="neo-btn-accent w-full py-3 px-4 text-xs md:text-sm font-extrabold uppercase tracking-wide inline-flex items-center justify-center gap-2 shadow-[4px_4px_0px_#171717] h-[44px]"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-[#171717] border-t-transparent rounded-full animate-spin" />
                    <span>Menghitung...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={16} strokeWidth={2.5} />
                    <span>Cari Rekomendasi</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Compact weight summary pill */}
          <div className="mt-3 pt-3 border-t border-[#D6D3CB] flex flex-wrap items-center gap-2 text-[11px]">
            <span className="font-['Space_Grotesk',sans-serif] font-bold text-[#666666] uppercase">
              Bobot Aktif:
            </span>
            {CODES.map((code) => (
              <span
                key={code}
                className="bg-[#FFFFFF] border border-[#171717] rounded-[4px] px-2 py-0.5 font-mono font-bold text-[#171717]"
              >
                {CRITERIA_NAMES[code]} {((activeWeights[code] ?? 0) * 100).toFixed(0)}%
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-[#FF9B85] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-4 text-xs font-bold text-[#171717] flex items-center gap-3">
          <AlertTriangle size={18} strokeWidth={2.5} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results */}
      {!result && !loading && !error && (
        <div className="bg-[#FFFFFF] border-2 border-dashed border-[#171717] rounded-[8px] p-8 md:p-10 text-center">
          <div className="w-12 h-12 bg-[#F4D35E] border-2 border-[#171717] rounded-[8px] shadow-[3px_3px_0px_#171717] flex items-center justify-center mx-auto mb-3">
            <Sparkles size={22} strokeWidth={2.5} className="text-[#171717]" />
          </div>
          <h3 className="font-['Space_Grotesk',sans-serif] text-base font-bold text-[#171717] mb-1">
            Siap Mencari Rekomendasi
          </h3>
          <p className="font-['Inter',sans-serif] text-xs text-[#666666] max-w-md mx-auto">
            Pilih kebutuhan Anda lalu klik <strong>Cari Rekomendasi</strong> untuk melihat peringkat laptop terbaik.
          </p>
        </div>
      )}

      {result && (
        <div className="space-y-5">
          {/* Summary Metric */}
          <div className="bg-[#F4D35E] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-4 grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="font-['Space_Grotesk',sans-serif] text-[10px] md:text-xs font-bold uppercase text-[#171717]">
                Total Alternatif
              </p>
              <p className="font-['Space_Grotesk',sans-serif] text-xl md:text-2xl font-black text-[#171717]">
                {result.totalAlternatives.toLocaleString("id-ID")}
              </p>
            </div>
            <div className="border-x-2 border-[#171717]">
              <p className="font-['Space_Grotesk',sans-serif] text-[10px] md:text-xs font-bold uppercase text-[#171717]">
                Sesuai Anggaran
              </p>
              <p className="font-['Space_Grotesk',sans-serif] text-xl md:text-2xl font-black text-[#171717]">
                {result.filtered.toLocaleString("id-ID")}
              </p>
            </div>
            <div>
              <p className="font-['Space_Grotesk',sans-serif] text-[10px] md:text-xs font-bold uppercase text-[#171717]">
                Ditampilkan
              </p>
              <p className="font-['Space_Grotesk',sans-serif] text-xl md:text-2xl font-black text-[#171717]">
                Top {result.results.length}
              </p>
            </div>
          </div>

          {/* Ranking List */}
          <div className="space-y-3">
            {result.results.map((item) => {
              const isTop1 = item.rank === 1;
              const isTop2 = item.rank === 2;
              const isTop3 = item.rank === 3;

              return (
                <div
                  key={item.id}
                  className={`border-2 border-[#171717] rounded-[8px] p-4 bg-[#FFFFFF] flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    isTop1
                      ? "shadow-[6px_6px_0px_#171717] border-l-8 border-l-[#F4D35E]"
                      : isTop2
                      ? "shadow-[4px_4px_0px_#171717] border-l-8 border-l-[#B8E0D2]"
                      : isTop3
                      ? "shadow-[4px_4px_0px_#171717] border-l-8 border-l-[#FF9B85]"
                      : "shadow-[3px_3px_0px_#171717]"
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-[6px] border-2 border-[#171717] shadow-[2px_2px_0px_#171717] flex items-center justify-center shrink-0 ${
                        isTop1
                          ? "bg-[#F4D35E]"
                          : isTop2
                          ? "bg-[#B8E0D2]"
                          : isTop3
                          ? "bg-[#FF9B85]"
                          : "bg-[#FFFFFF]"
                      }`}
                    >
                      <span className="font-['Space_Grotesk',sans-serif] text-sm font-black text-[#171717]">
                        #{item.rank}
                      </span>
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-['Space_Grotesk',sans-serif] text-sm md:text-base font-bold text-[#171717]">
                          {item.company} {item.product}
                        </h4>
                        {isTop1 && (
                          <span className="neo-badge bg-[#F4D35E] text-[#171717] text-[10px]">
                            Pilihan Terbaik
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#666666]">
                        <span>RAM {item.rawValues.C3} GB</span>
                        <span>•</span>
                        <span>Storage {item.rawValues.C4} GB</span>
                        <span>•</span>
                        <span>CPU {item.rawValues.C2}/100</span>
                        <span>•</span>
                        <span>Berat {item.rawValues.C5} kg</span>
                      </div>

                      {item.explanation && (
                        <p className="font-['Inter',sans-serif] text-[11px] text-[#666666] leading-snug">
                          {item.explanation}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-2 md:pt-0 border-[#EAE8E1] shrink-0">
                    <div className="text-left md:text-right">
                      <p className="font-['Space_Grotesk',sans-serif] text-sm md:text-base font-extrabold text-[#171717]">
                        {formatEuro(item.rawValues.C1)}
                      </p>
                      <span className="text-[10px] text-[#666666]">Estimasi IDR</span>
                    </div>

                    <div className="bg-[#171717] text-[#FFFFFF] border-2 border-[#171717] rounded-[6px] shadow-[2px_2px_0px_#F4D35E] px-3 py-1.5 text-center shrink-0">
                      <span className="text-[9px] uppercase tracking-wider block font-bold text-[#F4D35E]">
                        Skor SAW
                      </span>
                      <span className="font-['Space_Grotesk',sans-serif] text-sm font-black">
                        {item.sawScore.toFixed(4)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Audit Matriks Kalkulasi SAW (Khusus Admin agar UI Guest tetap bersih) */}
          {isAdmin && (
            <div className="space-y-4">
              <button
                onClick={() => setShowAuditMatrix(!showAuditMatrix)}
                className="neo-btn-secondary w-full py-3.5 px-5 flex items-center justify-between text-left"
              >
                <div>
                  <h3 className="font-['Space_Grotesk',sans-serif] text-sm font-bold text-[#171717] inline-flex items-center gap-2">
                    <Calculator size={16} strokeWidth={2.5} /> Audit Matriks Kalkulasi SAW (Khusus Admin)
                  </h3>
                  <p className="font-['Inter',sans-serif] text-xs text-[#666666] mt-0.5">
                    Lihat nilai min/max, matriks normalisasi r_ij, dan nilai terbobot w_j × r_ij
                  </p>
                </div>
                {showAuditMatrix ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </button>

              {showAuditMatrix && (
                <div className="space-y-4">
                  {/* Min/Max Table */}
                  <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-5 overflow-x-auto">
                    <h4 className="font-['Space_Grotesk',sans-serif] text-sm font-bold mb-3">
                      Konfigurasi &amp; Nilai Ekstrem Kolom
                    </h4>
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="border-b-2 border-[#171717] bg-[#F8F7F2]">
                          <th className="p-2 font-bold">Kode</th>
                          <th className="p-2 font-bold">Kriteria</th>
                          <th className="p-2 font-bold text-center">Tipe</th>
                          <th className="p-2 font-bold text-center">Bobot</th>
                          <th className="p-2 font-bold text-center">Max</th>
                          <th className="p-2 font-bold text-center">Min</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {result.criteriaConfig.map((c) => (
                          <tr key={c.code}>
                            <td className="p-2 font-bold">{c.code}</td>
                            <td className="p-2">{CRITERIA_NAMES[c.code]}</td>
                            <td className="p-2 text-center uppercase">{c.attrType}</td>
                            <td className="p-2 text-center font-bold">{(c.weight * 100).toFixed(0)}%</td>
                            <td className="p-2 text-center font-mono">
                              {result.maxValues[c.code]?.toFixed(2)} {CRITERIA_UNITS[c.code]}
                            </td>
                            <td className="p-2 text-center font-mono">
                              {result.minValues[c.code]?.toFixed(2)} {CRITERIA_UNITS[c.code]}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Weighted Matrix */}
                  <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-5 overflow-x-auto">
                    <h4 className="font-['Space_Grotesk',sans-serif] text-sm font-bold mb-3">
                      Matriks Normalisasi Terbobot (w_j × r_ij) &amp; Skor V_i
                    </h4>
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="border-b-2 border-[#171717] bg-[#F8F7F2]">
                          <th className="p-2 font-bold">Rank</th>
                          <th className="p-2 font-bold">Laptop</th>
                          {CODES.map((c) => (
                            <th key={c} className="p-2 font-bold text-center">
                              w_{c}×r_{c}
                            </th>
                          ))}
                          <th className="p-2 font-bold text-center bg-[#F4D35E]">V_i</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {result.results.map((item) => (
                          <tr key={item.id}>
                            <td className="p-2 font-bold">#{item.rank}</td>
                            <td className="p-2 font-medium max-w-[180px] truncate">
                              {item.company} {item.product}
                            </td>
                            {CODES.map((c) => (
                              <td key={c} className="p-2 text-center font-mono">
                                {item.weightedValues[c]?.toFixed(4)}
                              </td>
                            ))}
                            <td className="p-2 text-center font-mono font-bold bg-[#F4D35E]/40">
                              {item.sawScore.toFixed(4)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { DEFAULT_CRITERIA } from "@/lib/constants";
import {
  SlidersHorizontal,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Check,
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  X,
} from "lucide-react";

interface CriteriaRow {
  id: string;
  code: string;
  name: string;
  weight: number;
  attrType: "benefit" | "cost";
  description: string | null;
  extractRule: string | null;
}

interface PresetRow {
  id: string;
  name: string;
  label: string;
  description: string | null;
  weights: string;
}

const CODES = ["C1", "C2", "C3", "C4", "C5"] as const;

export default function CriteriaPage() {
  const [criteria, setCriteria] = useState<CriteriaRow[]>([]);
  const [presets, setPresets] = useState<PresetRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  // Editable criteria state
  const [editItems, setEditItems] = useState<CriteriaRow[]>([]);

  // Preset CRUD modal state
  const [presetModal, setPresetModal] = useState<"create" | "edit" | null>(null);
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [presetLabel, setPresetLabel] = useState("");
  const [presetDesc, setPresetDesc] = useState("");
  const [presetWeights, setPresetWeights] = useState<Record<string, number>>({
    C1: 0.3,
    C2: 0.25,
    C3: 0.2,
    C4: 0.15,
    C5: 0.1,
  });
  const [savingPreset, setSavingPreset] = useState(false);

  const fetchCriteria = useCallback(async () => {
    try {
      const res = await fetch("/api/criteria");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal memuat kriteria");
      const list = (data.criteria ?? []) as CriteriaRow[];
      setCriteria(list);
      setEditItems(list);
      setPresets(data.presets ?? []);
      setDirty(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch("/api/criteria");
        const data = await res.json();
        if (!active) return;
        if (!res.ok) throw new Error(data.error ?? "Gagal memuat kriteria");
        const list = (data.criteria ?? []) as CriteriaRow[];
        setCriteria(list);
        setEditItems(list);
        setPresets(data.presets ?? []);
        setDirty(false);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Gagal memuat data");
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  const totalWeight = editItems.reduce((s, c) => s + Number(c.weight || 0), 0);
  const weightValid = Math.abs(totalWeight - 1.0) < 0.001;

  const updateItemField = (
    code: string,
    field: keyof Pick<CriteriaRow, "name" | "weight" | "attrType" | "description">,
    value: string | number
  ) => {
    setEditItems((prev) =>
      prev.map((c) => (c.code === code ? { ...c, [field]: value } : c))
    );
    setDirty(true);
    setSuccessMsg(null);
  };

  const applyPreset = (weightsObj: Record<string, number>) => {
    setEditItems((prev) =>
      prev.map((c) => ({
        ...c,
        weight: weightsObj[c.code] ?? c.weight,
      }))
    );
    setDirty(true);
    setSuccessMsg(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/criteria", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          criteria: editItems.map((c) => ({
            code: c.code,
            name: c.name,
            attrType: c.attrType,
            weight: c.weight,
            description: c.description,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal menyimpan");
      setSuccessMsg("Kriteria & bobot SAW berhasil disimpan ke database!");
      setDirty(false);
      fetchCriteria();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    if (!confirm("Kembalikan seluruh kriteria (nama, tipe, dan bobot) ke standar awal sistem?")) return;
    setSaving(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/criteria", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetDefault: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal mereset kriteria");
      setSuccessMsg("Kriteria berhasil dikembalikan ke pengaturan default.");
      fetchCriteria();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mereset");
    } finally {
      setSaving(false);
    }
  };

  // Preset CRUD Handlers
  const openCreatePreset = () => {
    setPresetModal("create");
    setEditingPresetId(null);
    setPresetLabel("");
    setPresetDesc("");
    setPresetWeights({ C1: 0.3, C2: 0.25, C3: 0.2, C4: 0.15, C5: 0.1 });
  };

  const openEditPreset = (p: PresetRow) => {
    setPresetModal("edit");
    setEditingPresetId(p.id);
    setPresetLabel(p.label);
    setPresetDesc(p.description ?? "");
    try {
      setPresetWeights(JSON.parse(p.weights));
    } catch {
      setPresetWeights({ C1: 0.3, C2: 0.25, C3: 0.2, C4: 0.15, C5: 0.1 });
    }
  };

  const presetTotal = CODES.reduce((s, c) => s + Number(presetWeights[c] ?? 0), 0);
  const presetValid = Math.abs(presetTotal - 1.0) < 0.001;

  const handleSavePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPreset(true);
    setError(null);
    try {
      const isEdit = presetModal === "edit" && editingPresetId;
      const url = isEdit ? `/api/presets/${editingPresetId}` : "/api/presets";
      const method = isEdit ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: presetLabel,
          description: presetDesc,
          weights: presetWeights,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal menyimpan preset");
      setPresetModal(null);
      setSuccessMsg(isEdit ? "Preset profil diperbarui!" : "Preset profil baru ditambahkan!");
      fetchCriteria();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal menyimpan preset");
    } finally {
      setSavingPreset(false);
    }
  };

  const handleDeletePreset = async (p: PresetRow) => {
    if (!confirm(`Hapus preset "${p.label}"?`)) return;
    try {
      const res = await fetch(`/api/presets/${p.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal menghapus preset");
      setSuccessMsg(`Preset "${p.label}" berhasil dihapus.`);
      fetchCriteria();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal menghapus preset");
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[10px] shadow-[6px_6px_0px_#171717] p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#F4D35E] border border-[#171717] rounded-[4px] font-['Space_Grotesk',sans-serif] text-xs font-bold uppercase tracking-wider text-[#171717] mb-2">
              <SlidersHorizontal size={12} strokeWidth={2.5} /> Panel Admin — Parameter SAW
            </div>
            <h1 className="font-['Space_Grotesk',sans-serif] text-2xl md:text-3xl font-extrabold text-[#171717] uppercase tracking-tight">
              Kelola Kriteria &amp; Preset Bobot
            </h1>
            <p className="font-['Inter',sans-serif] text-xs md:text-sm text-[#666666] mt-1 max-w-2xl">
              Atur nama, atribut (Benefit/Cost), bobot aktif sistem, serta kelola daftar preset profil yang digunakan pada halaman Rekomendasi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            <button
              onClick={handleResetDefault}
              disabled={saving}
              className="neo-btn-secondary px-4 py-2.5 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <RotateCcw size={13} /> Reset Default
            </button>
            {dirty && (
              <button
                onClick={handleSave}
                disabled={saving || !weightValid}
                className="neo-btn-primary px-5 py-2.5 text-xs font-bold inline-flex items-center gap-2 disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : (
                  <>
                    <Check size={14} strokeWidth={2.5} /> Simpan Perubahan
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-[#FF9B85] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-4 text-xs font-bold text-[#171717] flex items-center gap-3">
          <AlertTriangle size={16} strokeWidth={2.5} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="bg-[#B8E0D2] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-4 text-xs font-bold text-[#171717] flex items-center gap-3">
          <CheckCircle2 size={16} strokeWidth={2.5} className="shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-12 flex flex-col items-center justify-center">
          <div className="w-10 h-10 border-4 border-[#171717] border-t-[#F4D35E] rounded-full animate-spin mb-3" />
          <p className="font-['Space_Grotesk',sans-serif] text-sm font-bold text-[#171717]">
            Memuat konfigurasi kriteria...
          </p>
        </div>
      ) : criteria.length === 0 ? (
        <div className="bg-[#F4D35E] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-8 text-center">
          <h3 className="font-['Space_Grotesk',sans-serif] text-lg font-bold text-[#171717] mb-2">
            Kriteria Belum Tersedia di Database
          </h3>
          <p className="font-['Inter',sans-serif] text-xs text-[#171717] mb-4">
            Silakan jalankan seed database melalui menu Pengaturan atau klik Reset Default.
          </p>
          <div className="flex justify-center gap-3">
            <button onClick={handleResetDefault} className="neo-btn-primary px-5 py-2.5 text-xs">
              Inisialisasi Kriteria Default
            </button>
            <Link
              href="/settings"
              className="neo-btn-secondary px-5 py-2.5 text-xs inline-flex items-center gap-2"
            >
              Buka Pengaturan Seed <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Criteria Editor */}
          <div className="lg:col-span-2 space-y-4">
            <div
              className={`border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                weightValid ? "bg-[#B8E0D2]" : "bg-[#FF9B85]"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-[#FFFFFF] border-2 border-[#171717] rounded-full flex items-center justify-center font-bold text-xs text-[#171717]">
                  {weightValid ? <Check size={14} strokeWidth={3} /> : "!"}
                </div>
                <div>
                  <p className="font-['Space_Grotesk',sans-serif] text-xs font-bold uppercase tracking-wider text-[#171717]">
                    Total Bobot Aktif Sistem
                  </p>
                  <p className="font-['Space_Grotesk',sans-serif] text-xl font-extrabold text-[#171717]">
                    {(totalWeight * 100).toFixed(1)}%{" "}
                    <span className="text-xs font-bold font-['Inter',sans-serif]">
                      {weightValid ? "(Valid 100%)" : "— Wajib tepat 100%!"}
                    </span>
                  </p>
                </div>
              </div>

              <div className="w-full sm:w-48 h-3.5 bg-[#FFFFFF] border-2 border-[#171717] rounded-[4px] overflow-hidden">
                <div
                  className="h-full bg-[#171717] transition-all duration-200"
                  style={{ width: `${Math.min(totalWeight * 100, 100)}%` }}
                />
              </div>
            </div>

            {editItems.map((c) => {
              const isCost = c.attrType === "cost";
              return (
                <div
                  key={c.id}
                  className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-1">
                      <span className="font-['Space_Grotesk',sans-serif] text-xs font-bold px-2.5 py-1 bg-[#F4D35E] border border-[#171717] rounded-[4px]">
                        {c.code}
                      </span>
                      <input
                        type="text"
                        value={c.name}
                        onChange={(e) => updateItemField(c.code, "name", e.target.value)}
                        className="neo-input py-1 px-2.5 text-sm font-bold flex-1"
                      />
                      <select
                        value={c.attrType}
                        onChange={(e) =>
                          updateItemField(c.code, "attrType", e.target.value as "benefit" | "cost")
                        }
                        className={`font-['Space_Grotesk',sans-serif] text-xs font-bold px-2.5 py-1.5 border-2 border-[#171717] rounded-[4px] cursor-pointer ${
                          isCost ? "bg-[#FF9B85]" : "bg-[#B8E0D2]"
                        }`}
                      >
                        <option value="benefit">BENEFIT (↑)</option>
                        <option value="cost">COST (↓)</option>
                      </select>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="font-['Space_Grotesk',sans-serif] text-2xl font-black text-[#171717]">
                        {(c.weight * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={c.description ?? ""}
                    onChange={(e) => updateItemField(c.code, "description", e.target.value)}
                    placeholder="Deskripsi kriteria..."
                    className="neo-input w-full text-xs py-1.5"
                  />

                  <div className="pt-1">
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={c.weight}
                      onChange={(e) => updateItemField(c.code, "weight", parseFloat(e.target.value))}
                      className="w-full h-2 bg-[#EAE8E1] border border-[#171717] rounded-[4px] cursor-pointer"
                    />
                    <div className="flex justify-between font-['Space_Grotesk',sans-serif] text-[10px] font-bold text-[#666666] mt-1">
                      <span>0%</span>
                      <span>25%</span>
                      <span>50%</span>
                      <span>75%</span>
                      <span>100%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Weight Presets CRUD */}
          <div className="space-y-5">
            <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="font-['Space_Grotesk',sans-serif] text-sm font-bold text-[#171717] uppercase tracking-wide">
                    Preset Profil Bobot
                  </h2>
                  <p className="font-['Inter',sans-serif] text-[11px] text-[#666666]">
                    Kelola preset yang tampil di halaman Rekomendasi
                  </p>
                </div>
                <button
                  onClick={openCreatePreset}
                  className="neo-btn-primary px-2.5 py-1.5 text-[11px] inline-flex items-center gap-1"
                >
                  <Plus size={12} /> Tambah
                </button>
              </div>

              <div className="space-y-2.5">
                {presets.length === 0 ? (
                  <p className="text-xs text-[#666666] py-4 text-center border border-dashed border-[#171717] rounded">
                    Belum ada preset di database.
                  </p>
                ) : (
                  presets.map((preset) => {
                    const wMap = JSON.parse(preset.weights) as Record<string, number>;
                    return (
                      <div
                        key={preset.id}
                        className="p-3 rounded-[6px] border-2 border-[#171717] bg-[#F8F7F2] space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717]">
                              {preset.label}
                            </p>
                            {preset.description && (
                              <p className="font-['Inter',sans-serif] text-[11px] text-[#666666] line-clamp-2 mt-0.5">
                                {preset.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-5 gap-1 pt-1 border-t border-[#D6D3CB]">
                          {CODES.map((code) => (
                            <div key={code} className="text-center">
                              <span className="font-['Space_Grotesk',sans-serif] text-[9px] font-bold text-[#171717] block">
                                {code}
                              </span>
                              <span className="text-[10px] text-[#666666] font-mono">
                                {((wMap[code] ?? 0) * 100).toFixed(0)}%
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="flex items-center justify-between gap-1.5 pt-1">
                          <button
                            onClick={() => applyPreset(wMap)}
                            className="neo-btn-accent flex-1 py-1 text-[11px] font-bold"
                          >
                            Terapkan ke Sistem
                          </button>
                          <button
                            onClick={() => openEditPreset(preset)}
                            className="neo-btn-secondary px-2 py-1 text-[11px]"
                            title="Edit Preset"
                          >
                            <Pencil size={12} />
                          </button>
                          <button
                            onClick={() => handleDeletePreset(preset)}
                            className="neo-btn-coral px-2 py-1 text-[11px]"
                            title="Hapus Preset"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fallback Reference if unseeded */}
      {criteria.length === 0 && (
        <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-6">
          <h3 className="font-['Space_Grotesk',sans-serif] text-sm font-bold text-[#171717] mb-3">
            Referensi Kriteria Default Sistem
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {DEFAULT_CRITERIA.map((c) => (
              <div
                key={c.code}
                className="bg-[#F8F7F2] border-2 border-[#171717] rounded-[6px] p-3 text-center"
              >
                <div className="font-['Space_Grotesk',sans-serif] text-xs font-bold px-2 py-0.5 bg-[#F4D35E] border border-[#171717] rounded-[4px] inline-block mb-1.5">
                  {c.code}
                </div>
                <div className="font-['Space_Grotesk',sans-serif] text-base font-extrabold text-[#171717]">
                  {(c.weight * 100).toFixed(0)}%
                </div>
                <div className="text-[11px] text-[#666666] mt-1 font-medium">{c.name}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Preset Create/Edit Modal */}
      {presetModal && (
        <div className="fixed inset-0 bg-[#171717]/50 z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[8px] shadow-[6px_6px_0px_#171717] max-w-md w-full p-6">
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#171717] mb-4">
              <h3 className="font-['Space_Grotesk',sans-serif] text-base font-bold text-[#171717] uppercase">
                {presetModal === "edit" ? "Edit Preset Bobot" : "Tambah Preset Bobot"}
              </h3>
              <button
                onClick={() => setPresetModal(null)}
                className="w-7 h-7 bg-[#EAE8E1] border border-[#171717] rounded-[4px] flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSavePreset} className="space-y-4">
              <div>
                <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold block mb-1">
                  Nama Preset *
                </label>
                <input
                  type="text"
                  required
                  value={presetLabel}
                  onChange={(e) => setPresetLabel(e.target.value)}
                  placeholder="Contoh: Editing Video"
                  className="neo-input w-full"
                />
              </div>

              <div>
                <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold block mb-1">
                  Deskripsi Singkat
                </label>
                <input
                  type="text"
                  value={presetDesc}
                  onChange={(e) => setPresetDesc(e.target.value)}
                  placeholder="Fokus CPU & RAM untuk rendering..."
                  className="neo-input w-full"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-['Space_Grotesk',sans-serif] text-xs font-bold">
                    Bobot Kriteria (Total harus 100%)
                  </span>
                  <span
                    className={`neo-badge ${
                      presetValid ? "bg-[#B8E0D2]" : "bg-[#FF9B85]"
                    }`}
                  >
                    {(presetTotal * 100).toFixed(0)}%
                  </span>
                </div>

                <div className="space-y-2">
                  {CODES.map((code) => (
                    <div key={code} className="flex items-center gap-3">
                      <span className="font-['Space_Grotesk',sans-serif] text-xs font-bold w-8">
                        {code}
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={presetWeights[code] ?? 0}
                        onChange={(e) =>
                          setPresetWeights((prev) => ({
                            ...prev,
                            [code]: parseFloat(e.target.value),
                          }))
                        }
                        className="flex-1"
                      />
                      <span className="font-mono text-xs font-bold w-10 text-right">
                        {((presetWeights[code] ?? 0) * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t-2 border-[#171717]">
                <button
                  type="button"
                  onClick={() => setPresetModal(null)}
                  className="neo-btn-secondary px-4 py-2 text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingPreset || !presetValid}
                  className="neo-btn-primary px-5 py-2 text-xs font-bold disabled:opacity-50"
                >
                  {savingPreset ? "Menyimpan..." : "Simpan Preset"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

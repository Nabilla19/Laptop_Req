"use client";

import { useState, useEffect, useCallback } from "react";
import { formatEuro } from "@/lib/constants";
import { useRole } from "../components/RoleContext";
import {
  Laptop,
  Plus,
  Search,
  RotateCcw,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  X,
  Pencil,
  Trash2,
  Eye,
} from "lucide-react";

interface LaptopItem {
  id: string;
  company: string;
  product: string;
  typeName: string | null;
  inches: number | null;
  screenResolution: string | null;
  cpu: string | null;
  ram: number;
  memory: string | null;
  storageGb: number;
  gpu: string | null;
  opSys: string | null;
  weight: number;
  priceEuros: number;
  cpuScore: number | null;
  cpuScoreMethod: string | null;
}

interface PaginationData {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface LaptopFormState {
  company: string;
  product: string;
  typeName: string;
  inches: string;
  screenResolution: string;
  cpu: string;
  ram: string;
  storageGb: string;
  gpu: string;
  opSys: string;
  weight: string;
  priceEuros: string;
}

const EMPTY_FORM: LaptopFormState = {
  company: "",
  product: "",
  typeName: "Notebook",
  inches: "15.6",
  screenResolution: "Full HD 1920x1080",
  cpu: "Intel Core i5 2.5GHz",
  ram: "8",
  storageGb: "256",
  gpu: "",
  opSys: "Windows 10",
  weight: "1.8",
  priceEuros: "800",
};

const DEFAULT_BRANDS = [
  "Acer", "Apple", "Asus", "Dell", "HP", "Lenovo", "MSI", "Toshiba", "Xiaomi",
];

const DEFAULT_TYPES = [
  "Notebook", "Gaming", "Ultrabook", "2 in 1 Convertible", "Workstation", "Netbook",
];

export default function LaptopsPage() {
  const { isAdmin } = useRole();
  const [laptops, setLaptops] = useState<LaptopItem[]>([]);
  const [pagination, setPagination] = useState<PaginationData | null>(null);
  const [brandOptions, setBrandOptions] = useState<string[]>(DEFAULT_BRANDS);
  const [typeOptions, setTypeOptions] = useState<string[]>(DEFAULT_TYPES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter States
  const [search, setSearch] = useState("");
  const [company, setCompany] = useState("");
  const [typeName, setTypeName] = useState("");
  const [page, setPage] = useState(1);

  // Modals
  const [detailLaptop, setDetailLaptop] = useState<LaptopItem | null>(null);
  const [formMode, setFormMode] = useState<"create" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<LaptopFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const fetchLaptops = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      params.set("page", page.toString());
      params.set("limit", "15");
      if (search) params.set("search", search);
      if (company) params.set("company", company);
      if (typeName) params.set("typeName", typeName);

      const res = await fetch(`/api/laptops?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal memuat katalog laptop");

      setLaptops(data.data ?? []);
      setPagination(data.pagination ?? null);
      if (data.filters?.brands?.length) setBrandOptions(data.filters.brands);
      if (data.filters?.types?.length) setTypeOptions(data.filters.types);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  }, [page, search, company, typeName]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const params = new URLSearchParams();
        params.set("page", page.toString());
        params.set("limit", "15");
        if (search) params.set("search", search);
        if (company) params.set("company", company);
        if (typeName) params.set("typeName", typeName);

        const res = await fetch(`/api/laptops?${params.toString()}`);
        const data = await res.json();
        if (!active) return;
        if (!res.ok) throw new Error(data.error ?? "Gagal memuat katalog laptop");

        setLaptops(data.data ?? []);
        setPagination(data.pagination ?? null);
        if (data.filters?.brands?.length) setBrandOptions(data.filters.brands);
        if (data.filters?.types?.length) setTypeOptions(data.filters.types);
        setError(null);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Gagal memuat data");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [page, search, company, typeName]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    if (page !== 1) {
      setPage(1);
    } else {
      void fetchLaptops();
    }
  };

  const handleResetFilter = () => {
    setLoading(true);
    setSearch("");
    setCompany("");
    setTypeName("");
    setPage(1);
  };

  const openCreateModal = () => {
    setFormMode("create");
    setEditingId(null);
    setFormData(EMPTY_FORM);
  };

  const openEditModal = (item: LaptopItem) => {
    setFormMode("edit");
    setEditingId(item.id);
    setFormData({
      company: item.company,
      product: item.product,
      typeName: item.typeName ?? "Notebook",
      inches: item.inches !== null ? String(item.inches) : "",
      screenResolution: item.screenResolution ?? "",
      cpu: item.cpu ?? "",
      ram: String(item.ram),
      storageGb: String(item.storageGb),
      gpu: item.gpu ?? "",
      opSys: item.opSys ?? "",
      weight: String(item.weight),
      priceEuros: String(item.priceEuros),
    });
  };

  const handleDelete = async (id: string, name: string) => {
    if (!isAdmin) return;
    if (!confirm(`Hapus data laptop "${name}"?`)) return;
    try {
      const res = await fetch(`/api/laptops/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal menghapus");
      fetchLaptops();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal menghapus data laptop");
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSubmitting(true);
    try {
      const isEdit = formMode === "edit" && editingId;
      const url = isEdit ? `/api/laptops/${editingId}` : "/api/laptops";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal menyimpan laptop");

      setFormMode(null);
      setEditingId(null);
      setFormData(EMPTY_FORM);
      fetchLaptops();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[10px] shadow-[6px_6px_0px_#171717] p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#F4D35E] border border-[#171717] rounded-[4px] font-['Space_Grotesk',sans-serif] text-xs font-bold uppercase tracking-wider text-[#171717]">
                <Laptop size={14} strokeWidth={2.5} /> Dataset Alternatif
              </div>
              <span
                className={`neo-badge ${
                  isAdmin ? "bg-[#C9B8F5] text-[#171717]" : "bg-[#B8E0D2] text-[#171717]"
                }`}
              >
                {isAdmin ? "Admin CRUD Aktif" : "Mode Guest (Lihat Saja)"}
              </span>
            </div>
            <h1 className="font-['Space_Grotesk',sans-serif] text-2xl md:text-3xl font-extrabold text-[#171717] uppercase tracking-tight">
              Katalog Data Laptop
            </h1>
            <p className="font-['Inter',sans-serif] text-xs md:text-sm text-[#666666] mt-1 max-w-2xl">
              {isAdmin
                ? "Kelola seluruh alternatif laptop (tambah, ubah, detail, hapus) yang menjadi basis perankingan SAW."
                : "Telusuri, cari, dan filter daftar laptop beserta spesifikasi lengkap yang tersedia di sistem."}
            </p>
          </div>

          {isAdmin && (
            <button
              onClick={openCreateModal}
              className="neo-btn-primary px-5 py-2.5 text-xs font-bold inline-flex items-center gap-2 self-start md:self-auto"
            >
              <Plus size={14} strokeWidth={2.5} /> Tambah Unit Laptop
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-5">
        <form onSubmit={handleSearchSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] block mb-1">
                Pencarian Model / CPU
              </label>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cth: ThinkPad, i7, Asus..."
                className="neo-input w-full"
              />
            </div>

            <div>
              <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] block mb-1">
                Merek (Brand)
              </label>
              <select
                value={company}
                onChange={(e) => {
                  setCompany(e.target.value);
                  setPage(1);
                }}
                className="neo-input w-full cursor-pointer"
              >
                <option value="">Semua Merek</option>
                {brandOptions.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] block mb-1">
                Tipe Laptop
              </label>
              <select
                value={typeName}
                onChange={(e) => {
                  setTypeName(e.target.value);
                  setPage(1);
                }}
                className="neo-input w-full cursor-pointer"
              >
                <option value="">Semua Tipe</option>
                {typeOptions.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="neo-btn-accent flex-1 py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Search size={14} /> Terapkan Filter
              </button>
              {(search || company || typeName) && (
                <button
                  type="button"
                  onClick={handleResetFilter}
                  className="neo-btn-secondary px-3 py-2.5 text-xs font-bold inline-flex items-center gap-1"
                  title="Reset Filter"
                >
                  <RotateCcw size={14} /> Reset
                </button>
              )}
            </div>
          </div>
        </form>
      </div>

      {error && (
        <div className="bg-[#FF9B85] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-4 text-xs font-bold text-[#171717] flex items-center gap-3">
          <AlertTriangle size={16} strokeWidth={2.5} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Laptop Data Table */}
      <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] overflow-hidden">
        <div className="p-4 border-b-2 border-[#171717] bg-[#F8F7F2] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-['Space_Grotesk',sans-serif] text-sm font-bold text-[#171717] uppercase tracking-wide">
              Daftar Alternatif Laptop
            </span>
            {pagination && (
              <span className="neo-badge bg-[#B8E0D2] text-[#171717]">
                {pagination.total} Total
              </span>
            )}
          </div>
          {loading && (
            <span className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717]">
              Memuat data...
            </span>
          )}
        </div>

        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center">
            <div className="w-10 h-10 border-4 border-[#171717] border-t-[#F4D35E] rounded-full animate-spin mb-3" />
            <p className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717]">
              Memuat katalog laptop...
            </p>
          </div>
        ) : laptops.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-['Space_Grotesk',sans-serif] text-sm font-bold text-[#171717] mb-2">
              Tidak ada data laptop yang cocok dengan filter.
            </p>
            <button
              onClick={handleResetFilter}
              className="neo-btn-secondary px-4 py-2 text-xs font-bold"
            >
              Reset Filter Pencarian
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-[#171717] bg-[#F8F7F2]">
                  <th className="p-3 font-['Space_Grotesk',sans-serif] font-bold">Merek &amp; Model</th>
                  <th className="p-3 font-['Space_Grotesk',sans-serif] font-bold">Tipe</th>
                  <th className="p-3 font-['Space_Grotesk',sans-serif] font-bold">Prosesor (CPU)</th>
                  <th className="p-3 font-['Space_Grotesk',sans-serif] font-bold text-center">RAM</th>
                  <th className="p-3 font-['Space_Grotesk',sans-serif] font-bold text-center">Storage</th>
                  <th className="p-3 font-['Space_Grotesk',sans-serif] font-bold text-center">Berat</th>
                  <th className="p-3 font-['Space_Grotesk',sans-serif] font-bold text-right">Harga</th>
                  <th className="p-3 font-['Space_Grotesk',sans-serif] font-bold text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y border-b border-[#171717]">
                {laptops.map((laptop) => (
                  <tr key={laptop.id} className="hover:bg-[#F8F7F2] transition-colors">
                    <td className="p-3">
                      <div className="font-['Space_Grotesk',sans-serif] font-bold text-sm text-[#171717]">
                        {laptop.company} {laptop.product}
                      </div>
                      <div className="text-[11px] text-[#666666] mt-0.5 font-mono">
                        {laptop.inches ? `${laptop.inches}"` : ""} {laptop.screenResolution ?? ""}
                      </div>
                    </td>

                    <td className="p-3">
                      <span className="neo-badge bg-[#EAE8E1] text-[#171717]">
                        {laptop.typeName ?? "Standard"}
                      </span>
                    </td>

                    <td className="p-3 max-w-[200px]">
                      <div className="font-medium text-[#171717] truncate">{laptop.cpu ?? "—"}</div>
                      {laptop.cpuScore !== null && (
                        <span className="inline-block mt-0.5 px-1.5 py-0.5 bg-[#B8E0D2] border border-[#171717] rounded-[3px] text-[10px] font-bold text-[#171717]">
                          Skor CPU: {laptop.cpuScore}/100
                        </span>
                      )}
                    </td>

                    <td className="p-3 text-center font-bold font-['Space_Grotesk',sans-serif]">
                      {laptop.ram} GB
                    </td>

                    <td className="p-3 text-center font-bold font-['Space_Grotesk',sans-serif]">
                      {laptop.storageGb} GB
                    </td>

                    <td className="p-3 text-center font-medium font-mono">
                      {laptop.weight} kg
                    </td>

                    <td className="p-3 text-right">
                      <span className="font-['Space_Grotesk',sans-serif] font-extrabold text-sm text-[#171717] px-2 py-0.5 bg-[#F4D35E] border border-[#171717] rounded-[4px] inline-block">
                        {formatEuro(laptop.priceEuros)}
                      </span>
                    </td>

                    <td className="p-3 text-center">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setDetailLaptop(laptop)}
                          className="neo-btn-secondary px-2.5 py-1 text-[11px] font-bold inline-flex items-center gap-1"
                          title="Lihat Detail"
                        >
                          <Eye size={12} /> Detail
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => openEditModal(laptop)}
                              className="neo-btn-accent px-2.5 py-1 text-[11px] font-bold inline-flex items-center gap-1"
                              title="Edit Laptop"
                            >
                              <Pencil size={12} /> Edit
                            </button>
                            <button
                              onClick={() => handleDelete(laptop.id, `${laptop.company} ${laptop.product}`)}
                              className="neo-btn-coral px-2.5 py-1 text-[11px] font-bold inline-flex items-center gap-1"
                              title="Hapus Laptop"
                            >
                              <Trash2 size={12} /> Hapus
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination Bar */}
      {pagination && pagination.totalPages > 1 && (
        <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#666666]">
            Halaman {pagination.page} dari {pagination.totalPages} (Total {pagination.total} laptop)
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="neo-btn-secondary px-3.5 py-1.5 text-xs font-bold disabled:opacity-40 inline-flex items-center gap-1.5"
            >
              <ArrowLeft size={14} /> Sebelumnya
            </button>
            <button
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              disabled={page === pagination.totalPages}
              className="neo-btn-secondary px-3.5 py-1.5 text-xs font-bold disabled:opacity-40 inline-flex items-center gap-1.5"
            >
              Berikutnya <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Detail Modal (Guest & Admin) */}
      {detailLaptop && (
        <div className="fixed inset-0 bg-[#171717]/50 z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[8px] shadow-[6px_6px_0px_#171717] max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#171717] mb-4">
              <div>
                <span className="neo-badge bg-[#F4D35E] text-[#171717] mb-1">
                  {detailLaptop.typeName ?? "Laptop"}
                </span>
                <h3 className="font-['Space_Grotesk',sans-serif] text-lg font-extrabold text-[#171717]">
                  {detailLaptop.company} {detailLaptop.product}
                </h3>
              </div>
              <button
                onClick={() => setDetailLaptop(null)}
                className="w-8 h-8 bg-[#EAE8E1] border border-[#171717] rounded-[4px] flex items-center justify-center text-[#171717]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              {[
                { label: "Harga Estimasi", value: `${formatEuro(detailLaptop.priceEuros)} (€${detailLaptop.priceEuros})` },
                { label: "Prosesor (CPU)", value: detailLaptop.cpu ?? "—" },
                { label: "Skor CPU (Heuristik)", value: detailLaptop.cpuScore !== null ? `${detailLaptop.cpuScore}/100` : "—" },
                { label: "RAM", value: `${detailLaptop.ram} GB` },
                { label: "Penyimpanan", value: detailLaptop.memory ? `${detailLaptop.memory} (${detailLaptop.storageGb} GB)` : `${detailLaptop.storageGb} GB` },
                { label: "Berat", value: `${detailLaptop.weight} kg` },
                { label: "Layar", value: detailLaptop.inches ? `${detailLaptop.inches}" ${detailLaptop.screenResolution ?? ""}` : (detailLaptop.screenResolution ?? "—") },
                { label: "GPU", value: detailLaptop.gpu ?? "—" },
                { label: "Sistem Operasi", value: detailLaptop.opSys ?? "—" },
              ].map((row) => (
                <div key={row.label} className="bg-[#F8F7F2] border border-[#171717] rounded-[6px] p-2.5">
                  <p className="font-['Space_Grotesk',sans-serif] text-[10px] font-bold uppercase text-[#666666]">
                    {row.label}
                  </p>
                  <p className="font-semibold text-[#171717] mt-0.5 break-words">{row.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              {isAdmin && (
                <button
                  onClick={() => {
                    const target = detailLaptop;
                    setDetailLaptop(null);
                    openEditModal(target);
                  }}
                  className="neo-btn-accent px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Pencil size={13} /> Edit Data
                </button>
              )}
              <button
                onClick={() => setDetailLaptop(null)}
                className="neo-btn-secondary px-4 py-2 text-xs font-bold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Modal (Admin Only) */}
      {isAdmin && formMode && (
        <div className="fixed inset-0 bg-[#171717]/50 z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[8px] shadow-[6px_6px_0px_#171717] max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#171717] mb-4">
              <h3 className="font-['Space_Grotesk',sans-serif] text-base font-bold text-[#171717] uppercase tracking-wide">
                {formMode === "edit" ? "Edit Data Laptop" : "Tambah Data Laptop Baru"}
              </h3>
              <button
                onClick={() => setFormMode(null)}
                className="w-7 h-7 bg-[#EAE8E1] border border-[#171717] rounded-[4px] flex items-center justify-center text-[#171717]"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] block mb-1">
                    Merek (Company) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    placeholder="Contoh: Asus"
                    className="neo-input w-full"
                  />
                </div>

                <div>
                  <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] block mb-1">
                    Nama Model (Product) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.product}
                    onChange={(e) => setFormData({ ...formData, product: e.target.value })}
                    placeholder="Contoh: ZenBook 14"
                    className="neo-input w-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] block mb-1">
                    Tipe Laptop
                  </label>
                  <select
                    value={formData.typeName}
                    onChange={(e) => setFormData({ ...formData, typeName: e.target.value })}
                    className="neo-input w-full"
                  >
                    {DEFAULT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] block mb-1">
                    Ukuran Layar (Inci)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.inches}
                    onChange={(e) => setFormData({ ...formData, inches: e.target.value })}
                    placeholder="15.6"
                    className="neo-input w-full"
                  />
                </div>

                <div>
                  <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] block mb-1">
                    Resolusi Layar
                  </label>
                  <input
                    type="text"
                    value={formData.screenResolution}
                    onChange={(e) => setFormData({ ...formData, screenResolution: e.target.value })}
                    placeholder="Full HD 1920x1080"
                    className="neo-input w-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] block mb-1">
                    RAM (GB) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={formData.ram}
                    onChange={(e) => setFormData({ ...formData, ram: e.target.value })}
                    className="neo-input w-full"
                  />
                </div>

                <div>
                  <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] block mb-1">
                    Storage (GB) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={formData.storageGb}
                    onChange={(e) => setFormData({ ...formData, storageGb: e.target.value })}
                    className="neo-input w-full"
                  />
                </div>

                <div>
                  <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] block mb-1">
                    Berat (kg) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    min={0.1}
                    value={formData.weight}
                    onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                    className="neo-input w-full"
                  />
                </div>

                <div>
                  <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] block mb-1">
                    Harga (Euro €) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    min={1}
                    value={formData.priceEuros}
                    onChange={(e) => setFormData({ ...formData, priceEuros: e.target.value })}
                    className="neo-input w-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] block mb-1">
                    Model CPU *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.cpu}
                    onChange={(e) => setFormData({ ...formData, cpu: e.target.value })}
                    placeholder="Intel Core i5 2.5GHz"
                    className="neo-input w-full"
                  />
                </div>

                <div>
                  <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] block mb-1">
                    GPU
                  </label>
                  <input
                    type="text"
                    value={formData.gpu}
                    onChange={(e) => setFormData({ ...formData, gpu: e.target.value })}
                    placeholder="Intel UHD Graphics"
                    className="neo-input w-full"
                  />
                </div>

                <div>
                  <label className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] block mb-1">
                    Sistem Operasi
                  </label>
                  <input
                    type="text"
                    value={formData.opSys}
                    onChange={(e) => setFormData({ ...formData, opSys: e.target.value })}
                    placeholder="Windows 10"
                    className="neo-input w-full"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t-2 border-[#171717]">
                <button
                  type="button"
                  onClick={() => setFormMode(null)}
                  className="neo-btn-secondary px-4 py-2 text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="neo-btn-primary px-5 py-2 text-xs font-bold"
                >
                  {submitting
                    ? "Menyimpan..."
                    : formMode === "edit"
                    ? "Simpan Perubahan"
                    : "Simpan Laptop"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

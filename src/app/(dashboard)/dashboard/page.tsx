"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRole } from "../components/RoleContext";
import { DEFAULT_CRITERIA } from "@/lib/constants";
import {
  Laptop,
  Tag,
  BarChart2,
  Clock,
  Database,
  SlidersHorizontal,
  Star,
  ArrowRight,
  DollarSign,
  Cpu,
  HardDrive,
  Weight,
  MemoryStick,
  Settings,
  ShieldCheck,
} from "lucide-react";

interface Stats {
  totalLaptops: number;
  totalBrands: number;
  totalCriteria: number;
  totalHistory: number;
}

interface CriteriaItem {
  code: string;
  name: string;
  weight: number;
  attrType: string;
  description: string | null;
}

const CRITERIA_ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number }>> = {
  C1: DollarSign,
  C2: Cpu,
  C3: MemoryStick,
  C4: HardDrive,
  C5: Weight,
};

export default function DashboardPage() {
  const { isAdmin } = useRole();
  const [stats, setStats] = useState<Stats>({
    totalLaptops: 0,
    totalBrands: 0,
    totalCriteria: 0,
    totalHistory: 0,
  });
  const [criteria, setCriteria] = useState<CriteriaItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [statsRes, criteriaRes] = await Promise.all([
          fetch("/api/stats"),
          fetch("/api/criteria"),
        ]);
        const statsData = await statsRes.json();
        const criteriaData = await criteriaRes.json();
        setStats(statsData);
        setCriteria(criteriaData.criteria ?? []);
      } catch (e) {
        console.error("Failed to load dashboard", e);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  const statCards = [
    {
      label: "Total Laptop",
      value: loading ? "..." : stats.totalLaptops.toLocaleString("id-ID"),
      sub: "dataset tersedia",
      Icon: Laptop,
      accent: "bg-[#F4D35E]",
    },
    {
      label: "Merek Laptop",
      value: loading ? "..." : stats.totalBrands.toString(),
      sub: "produsen terdaftar",
      Icon: Tag,
      accent: "bg-[#B8E0D2]",
    },
    {
      label: "Kriteria SAW",
      value: loading ? "..." : stats.totalCriteria.toString(),
      sub: "C1 s/d C5 aktif",
      Icon: BarChart2,
      accent: "bg-[#C9B8F5]",
    },
    {
      label: "Riwayat Sesi",
      value: loading ? "..." : stats.totalHistory.toString(),
      sub: "kalkulasi tersimpan",
      Icon: Clock,
      accent: "bg-[#FF9B85]",
    },
  ];

  const guestModules = [
    {
      href: "/laptops",
      label: "Data Laptop",
      desc: "Telusuri, cari & filter katalog spesifikasi laptop",
      Icon: Database,
      badge: "Katalog",
      accent: "bg-[#EAE8E1]",
    },
    {
      href: "/recommendation",
      label: "Rekomendasi Laptop",
      desc: "Cari peringkat laptop terbaik sesuai kebutuhan & anggaran",
      Icon: Star,
      badge: "Utama",
      accent: "bg-[#F4D35E]",
    },
    {
      href: "/history",
      label: "Riwayat Pencarian",
      desc: "Lihat hasil rekomendasi yang pernah dijalankan",
      Icon: Clock,
      badge: "Log",
      accent: "bg-[#B8E0D2]",
    },
  ];

  const adminModules = [
    ...guestModules,
    {
      href: "/criteria",
      label: "Kriteria & Preset",
      desc: "Kelola bobot C1–C5 dan preset profil SAW",
      Icon: SlidersHorizontal,
      badge: "Admin",
      accent: "bg-[#C9B8F5]",
    },
    {
      href: "/reports",
      label: "Laporan Sistem",
      desc: "Analitik dataset, aktivitas terbaru & metrik SAW",
      Icon: BarChart2,
      badge: "Analitik",
      accent: "bg-[#FF9B85]",
    },
    {
      href: "/settings",
      label: "Pengaturan & Import",
      desc: "Seed database otomatis & unggah dataset CSV",
      Icon: Settings,
      badge: "Data",
      accent: "bg-[#EAE8E1]",
    },
  ];

  const modules = isAdmin ? adminModules : guestModules;
  const displayCriteria: CriteriaItem[] =
    criteria.length > 0
      ? criteria
      : DEFAULT_CRITERIA.map((c) => ({
          code: c.code,
          name: c.name,
          weight: c.weight,
          attrType: c.attrType,
          description: c.description,
        }));

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-7">
      {/* Page Header */}
      <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[10px] shadow-[6px_6px_0px_#171717] p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#F4D35E] border border-[#171717] rounded-[4px] font-['Space_Grotesk',sans-serif] text-xs font-bold uppercase tracking-wider text-[#171717]">
                <Star size={12} strokeWidth={2.5} fill="#171717" /> Sistem Pendukung Keputusan
              </div>
              <span
                className={`neo-badge ${
                  isAdmin ? "bg-[#C9B8F5] text-[#171717]" : "bg-[#B8E0D2] text-[#171717]"
                }`}
              >
                {isAdmin ? "Mode Admin" : "Mode Guest"}
              </span>
            </div>
            <h1 className="font-['Space_Grotesk',sans-serif] text-2xl md:text-4xl font-extrabold text-[#171717] uppercase tracking-tight leading-tight">
              Rekomendasi Laptop Terbaik
            </h1>
            <p className="font-['Inter',sans-serif] text-sm md:text-base text-[#666666] mt-2 max-w-2xl">
              Evaluasi multikriteria berbasis metode{" "}
              <strong className="text-[#171717]">Simple Additive Weighting (SAW)</strong> untuk menemukan laptop paling sesuai berdasarkan kebutuhan dan anggaran.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/recommendation"
              className="neo-btn-primary px-6 py-3 text-sm inline-flex items-center gap-2"
            >
              <Star size={14} strokeWidth={2.5} /> Cari Rekomendasi
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-5 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#171717] transition-all"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="font-['Space_Grotesk',sans-serif] text-xs font-bold uppercase tracking-wider text-[#666666]">
                {card.label}
              </span>
              <div
                className={`w-9 h-9 ${card.accent} border-2 border-[#171717] rounded-[6px] shadow-[2px_2px_0px_#171717] flex items-center justify-center`}
              >
                <card.Icon size={16} strokeWidth={2.5} />
              </div>
            </div>
            <div className="font-['Space_Grotesk',sans-serif] text-3xl font-extrabold text-[#171717] mb-1">
              {card.value}
            </div>
            <p className="font-['Inter',sans-serif] text-xs text-[#666666]">
              {card.sub}
            </p>
          </div>
        ))}
      </div>

      {/* Quick Navigation Cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-['Space_Grotesk',sans-serif] text-lg md:text-xl font-bold text-[#171717] uppercase tracking-wide">
            {isAdmin ? "Semua Modul Admin" : "Menu Utama Guest"}
          </h2>
          <span className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#666666] uppercase">
            {modules.length} Modul
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="group bg-[#FFFFFF] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-5 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#171717] transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className={`w-10 h-10 ${action.accent} border-2 border-[#171717] rounded-[6px] shadow-[2px_2px_0px_#171717] flex items-center justify-center`}>
                    <action.Icon size={18} strokeWidth={2.5} />
                  </div>
                  <span className="neo-badge bg-[#EAE8E1] text-[#171717]">
                    {action.badge}
                  </span>
                </div>
                <h3 className="font-['Space_Grotesk',sans-serif] text-base font-bold text-[#171717] mb-1.5 group-hover:underline">
                  {action.label}
                </h3>
                <p className="font-['Inter',sans-serif] text-xs text-[#666666] leading-relaxed">
                  {action.desc}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#EAE8E1] flex items-center justify-between text-xs font-bold font-['Space_Grotesk',sans-serif]">
                <span>Buka Modul</span>
                <ArrowRight size={14} strokeWidth={2.5} className="group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* 5 Kriteria Overview */}
      <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[8px] shadow-[4px_4px_0px_#171717] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-['Space_Grotesk',sans-serif] text-base font-bold text-[#171717] uppercase tracking-wide">
              Kriteria Penilaian Aktif
            </h3>
            <p className="font-['Inter',sans-serif] text-xs text-[#666666]">
              Parameter utama yang digunakan dalam pemeringkatan laptop
            </p>
          </div>
          {isAdmin ? (
            <Link
              href="/criteria"
              className="neo-btn-secondary px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5 self-start"
            >
              <span>Kelola Bobot &amp; Preset</span> →
            </Link>
          ) : (
            <Link
              href="/login"
              className="neo-btn-secondary px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5 self-start"
            >
              <ShieldCheck size={13} /> <span>Login Admin untuk Kelola</span>
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {displayCriteria.map((c) => {
            const Icon = CRITERIA_ICONS[c.code] ?? BarChart2;
            const isCost = c.attrType === "cost";
            return (
              <div
                key={c.code}
                className="bg-[#F8F7F2] border-2 border-[#171717] rounded-[6px] p-3.5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-['Space_Grotesk',sans-serif] font-bold text-xs px-2 py-0.5 bg-[#FFFFFF] border border-[#171717] rounded-[4px]">
                      {c.code}
                    </span>
                    <span
                      className={`font-['Space_Grotesk',sans-serif] text-[10px] font-bold px-2 py-0.5 border border-[#171717] rounded-[4px] uppercase ${
                        isCost ? "bg-[#FF9B85]" : "bg-[#B8E0D2]"
                      }`}
                    >
                      {c.attrType}
                    </span>
                  </div>
                  <div
                    className={`w-7 h-7 ${
                      isCost ? "bg-[#FF9B85]" : "bg-[#B8E0D2]"
                    } border border-[#171717] rounded-[4px] flex items-center justify-center mb-1.5`}
                  >
                    <Icon size={14} strokeWidth={2.5} />
                  </div>
                  <h4 className="font-['Space_Grotesk',sans-serif] font-bold text-sm text-[#171717] mb-1">
                    {c.name}
                  </h4>
                  {c.description && (
                    <p className="font-['Inter',sans-serif] text-[11px] text-[#666666] leading-snug line-clamp-2">
                      {c.description}
                    </p>
                  )}
                </div>
                <div className="mt-3 pt-2 border-t border-[#D6D3CB] flex items-center justify-between text-xs">
                  <span className="text-[#666666] text-[11px]">Bobot Sistem</span>
                  <span className="font-['Space_Grotesk',sans-serif] font-bold text-[#171717]">
                    {(c.weight * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

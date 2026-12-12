"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, Lock, User, ArrowLeft, AlertTriangle, LogIn } from "lucide-react";

export default function LoginForm({ redirectTo }: { redirectTo: string }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Login gagal");
      }
      router.push(redirectTo || "/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7F2] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="bg-[#FFFFFF] border-2 border-[#171717] rounded-[10px] shadow-[6px_6px_0px_#171717] p-6 md:p-8">
          <div className="flex items-center justify-between mb-6">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#F4D35E] border border-[#171717] rounded-[4px] font-['Space_Grotesk',sans-serif] text-xs font-bold uppercase tracking-wider text-[#171717]">
              <ShieldCheck size={14} strokeWidth={2.5} /> Akses Admin
            </div>
            <Link
              href="/dashboard"
              className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] hover:underline inline-flex items-center gap-1"
            >
              <ArrowLeft size={14} /> Masuk sebagai Guest
            </Link>
          </div>

          <h1 className="font-['Space_Grotesk',sans-serif] text-2xl font-extrabold text-[#171717] uppercase tracking-tight">
            Login Administrator
          </h1>
          <p className="font-['Inter',sans-serif] text-xs text-[#666666] mt-1.5 leading-relaxed">
            Masuk sebagai Admin untuk mengelola seluruh data laptop (CRUD), kriteria &amp; preset SAW, riwayat, laporan, serta import/seed database.
          </p>

          {error && (
            <div className="mt-4 bg-[#FF9B85] border-2 border-[#171717] rounded-[6px] shadow-[3px_3px_0px_#171717] p-3 text-xs font-bold text-[#171717] flex items-center gap-2">
              <AlertTriangle size={15} strokeWidth={2.5} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="username"
                className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] flex items-center gap-1.5 mb-1.5"
              >
                <User size={13} /> Username Admin
              </label>
              <input
                id="username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="neo-input w-full"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="font-['Space_Grotesk',sans-serif] text-xs font-bold text-[#171717] flex items-center gap-1.5 mb-1.5"
              >
                <Lock size={13} /> Password
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="neo-input w-full"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="neo-btn-primary w-full py-3 text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <>
                  <LogIn size={15} strokeWidth={2.5} />
                  <span>Masuk sebagai Admin</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#EAE8E1] text-[11px] text-[#666666]">
            Pengguna umum (<strong>Guest</strong>) tidak perlu login untuk mengakses{" "}
            <Link href="/dashboard" className="font-bold text-[#171717] underline">
              Dashboard, Data Laptop, Rekomendasi, dan Riwayat
            </Link>
            .
          </div>
        </div>
      </div>
    </div>
  );
}

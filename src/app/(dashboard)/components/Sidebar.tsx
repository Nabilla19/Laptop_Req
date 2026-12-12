"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useRole } from "./RoleContext";
import {
  LayoutDashboard,
  Laptop,
  SlidersHorizontal,
  Star,
  Clock,
  BarChart2,
  Settings,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Circle,
  ShieldCheck,
  User,
  LogIn,
  LogOut,
} from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, adminOnly: false },
  { href: "/laptops", label: "Data Laptop", icon: Laptop, adminOnly: false },
  { href: "/criteria", label: "Kriteria SAW", icon: SlidersHorizontal, adminOnly: true },
  { href: "/recommendation", label: "Rekomendasi", icon: Star, adminOnly: false },
  { href: "/history", label: "Riwayat", icon: Clock, adminOnly: false },
  { href: "/reports", label: "Laporan", icon: BarChart2, adminOnly: true },
  { href: "/settings", label: "Pengaturan", icon: Settings, adminOnly: true },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAdmin, username } = useRole();
  const [isOpen, setIsOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) setIsOpen(false);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const visibleNavItems = navItems.filter((item) => !item.adminOnly || isAdmin);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/dashboard");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobile && isOpen && (
        <div
          className="fixed inset-0 bg-[#171717]/40 z-40 backdrop-blur-none transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`
          fixed lg:sticky top-0 h-screen bg-[#FFFFFF] border-r-2 border-[#171717] z-50
          transition-all duration-200 ease-in-out flex flex-col shrink-0
          ${isOpen ? "translate-x-0 w-72" : "-translate-x-full lg:translate-x-0 lg:w-20"}
        `}
      >
        {/* Header */}
        <div className="p-4 border-b-2 border-[#171717] bg-[#F4D35E] flex items-center justify-between">
          <div className={`flex items-center gap-3 overflow-hidden ${!isOpen && "lg:hidden"}`}>
            <div className="w-10 h-10 bg-[#FFFFFF] border-2 border-[#171717] shadow-[2px_2px_0px_#171717] rounded-[6px] flex items-center justify-center shrink-0">
              <span className="font-['Space_Grotesk',sans-serif] text-[#171717] font-extrabold text-lg">SPK</span>
            </div>
            <div className="overflow-hidden leading-tight">
              <p className="font-['Space_Grotesk',sans-serif] font-extrabold text-[#171717] uppercase tracking-tight text-sm">
                SPK LAPTOP
              </p>
              <p className="font-['Space_Grotesk',sans-serif] text-[10px] text-[#171717] font-bold tracking-wider uppercase">
                Metode SAW
              </p>
            </div>
          </div>

          {/* Desktop Toggle Button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Toggle sidebar"
            className="hidden lg:flex w-8 h-8 bg-[#FFFFFF] text-[#171717] border-2 border-[#171717] shadow-[2px_2px_0px_#171717] rounded-[4px] hover:bg-[#EAE8E1] hover:translate-x-[1px] hover:translate-y-[1px] active:shadow-none transition-all items-center justify-center font-bold text-xs"
          >
            {isOpen ? <ChevronLeft size={14} strokeWidth={2.5} /> : <ChevronRight size={14} strokeWidth={2.5} />}
          </button>

          {/* Mobile Close Button */}
          <button
            onClick={() => setIsOpen(false)}
            aria-label="Close menu"
            className="lg:hidden w-8 h-8 bg-[#FFFFFF] text-[#171717] border-2 border-[#171717] shadow-[2px_2px_0px_#171717] rounded-[4px] hover:bg-[#EAE8E1] flex items-center justify-center font-black text-sm"
          >
            <X size={14} strokeWidth={2.5} />
          </button>
        </div>

        {/* Navigation Section */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {isOpen && (
            <p className="font-['Space_Grotesk',sans-serif] text-[11px] font-bold uppercase tracking-wider text-[#666666] px-3 pt-2 pb-1">
              {isAdmin ? "Menu Administrator" : "Navigasi Guest"}
            </p>
          )}

          <div className="space-y-1.5">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => isMobile && setIsOpen(false)}
                  className={`
                    group flex items-center gap-3 px-3 py-2.5 rounded-[6px] text-xs font-bold font-['Space_Grotesk',sans-serif]
                    transition-all border-2
                    ${
                      isActive
                        ? "bg-[#F4D35E] text-[#171717] border-[#171717] shadow-[3px_3px_0px_#171717]"
                        : "bg-transparent text-[#171717] border-transparent hover:bg-[#EAE8E1] hover:border-[#171717] hover:shadow-[2px_2px_0px_#171717]"
                    }
                    ${!isOpen && "lg:justify-center lg:px-0"}
                  `}
                >
                  <Icon size={16} strokeWidth={2.5} className="shrink-0" />
                  {(isOpen || isMobile) && (
                    <span className="truncate tracking-wide">{item.label}</span>
                  )}
                  {isActive && (isOpen || isMobile) && (
                    <Circle size={8} fill="#171717" className="ml-auto shrink-0" />
                  )}
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Role & Auth Footer Widget */}
        <div className="p-3 border-t-2 border-[#171717] bg-[#F8F7F2]">
          <div className={`bg-[#FFFFFF] border-2 border-[#171717] shadow-[3px_3px_0px_#171717] rounded-[6px] p-3 ${!isOpen && "lg:p-2 lg:text-center"}`}>
            {isOpen || isMobile ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`w-7 h-7 border border-[#171717] rounded-[4px] flex items-center justify-center shrink-0 ${
                        isAdmin ? "bg-[#C9B8F5]" : "bg-[#B8E0D2]"
                      }`}
                    >
                      {isAdmin ? <ShieldCheck size={14} strokeWidth={2.5} /> : <User size={14} strokeWidth={2.5} />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-['Space_Grotesk',sans-serif] text-[10px] font-bold uppercase tracking-wider text-[#666666]">
                        Role Aktif
                      </p>
                      <p className="font-['Space_Grotesk',sans-serif] font-extrabold text-xs text-[#171717] truncate">
                        {isAdmin ? `Admin (${username})` : "Guest (Publik)"}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-['Space_Grotesk',sans-serif] text-[9px] font-bold px-1.5 py-0.5 border border-[#171717] rounded-[3px] uppercase ${
                      isAdmin ? "bg-[#C9B8F5]" : "bg-[#EAE8E1]"
                    }`}
                  >
                    {isAdmin ? "All CRUD" : "Read"}
                  </span>
                </div>

                {isAdmin ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="neo-btn-coral w-full py-1.5 px-3 text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <LogOut size={13} strokeWidth={2.5} />
                    <span>{loggingOut ? "Keluar..." : "Logout Admin"}</span>
                  </button>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => isMobile && setIsOpen(false)}
                    className="neo-btn-primary w-full py-1.5 px-3 text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <LogIn size={13} strokeWidth={2.5} />
                    <span>Login Admin</span>
                  </Link>
                )}
              </div>
            ) : (
              <div className="hidden lg:flex flex-col items-center gap-1.5">
                {isAdmin ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Logout Admin"
                    className="w-8 h-8 bg-[#FF9B85] border border-[#171717] rounded-[4px] flex items-center justify-center"
                  >
                    <LogOut size={14} strokeWidth={2.5} />
                  </button>
                ) : (
                  <Link
                    href="/login"
                    title="Login Admin"
                    className="w-8 h-8 bg-[#171717] text-[#FFFFFF] border border-[#171717] rounded-[4px] flex items-center justify-center"
                  >
                    <LogIn size={14} strokeWidth={2.5} />
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Floating Menu Button */}
      <button
        onClick={() => setIsOpen(true)}
        aria-label="Open navigation menu"
        className={`
          fixed bottom-5 right-5 lg:hidden z-30
          w-12 h-12 bg-[#F4D35E] text-[#171717] border-2 border-[#171717] shadow-[3px_3px_0px_#171717] rounded-[6px]
          flex items-center justify-center
          hover:bg-[#ecd04e] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all
          ${isOpen && "hidden"}
        `}
      >
        <Menu size={22} strokeWidth={2.5} />
      </button>
    </>
  );
}

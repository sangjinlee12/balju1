import { Link, useLocation } from "wouter";
import {
  FileText,
  LayoutDashboard,
  ClipboardList,
  Layers,
  Settings,
  Stamp,
  Moon,
  Sun,
  Zap,
  X,
  ChevronRight,
  Palette,
  BookOpen,
} from "lucide-react";
import { useState } from "react";
import { useTheme } from "@/components/ui/theme-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const themes = [
  { name: "인디고",        value: "hsl(243, 75%, 59%)", color: "#6366f1" },
  { name: "스카이 블루",   value: "hsl(200, 90%, 48%)", color: "#0ea5e9" },
  { name: "에메랄드",      value: "hsl(158, 64%, 42%)", color: "#10b981" },
  { name: "루비",          value: "hsl(0, 72%, 51%)",   color: "#ef4444" },
  { name: "바이올렛",      value: "hsl(270, 67%, 47%)", color: "#7c3aed" },
  { name: "오렌지",        value: "hsl(24, 95%, 53%)",  color: "#f97316" },
  { name: "로즈",          value: "hsl(330, 81%, 60%)", color: "#f43f5e" },
  { name: "네이비",        value: "hsl(222, 47%, 42%)", color: "#2563eb" },
  { name: "슬레이트",      value: "hsl(215, 25%, 40%)", color: "#475569" },
  { name: "티어",          value: "hsl(174, 62%, 40%)", color: "#0d9488" },
];

const navItems = [
  { href: "/",                    label: "대시보드",     icon: LayoutDashboard, desc: "현황 요약" },
  { href: "/orders/new",          label: "발주서 작성",  icon: FileText,         desc: "신규 발주" },
  { href: "/order-history",       label: "발주 내역",    icon: ClipboardList,    desc: "이력 조회" },
  { href: "/material-categories", label: "자재 카테고리",icon: Layers,           desc: "자재 관리" },
  { href: "/approval-portal",     label: "전자결재",     icon: Stamp,            desc: "결재 처리" },
  { href: "/settings",            label: "설정",         icon: Settings,         desc: "시스템 설정" },
  { href: "/manual",              label: "사용설명서",   icon: BookOpen,         desc: "도움말 보기" },
];

interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  const [location] = useLocation();
  const { theme, setTheme } = useTheme();

  const toggleDark = () => setTheme(theme === "dark" ? "light" : "dark");

  const changeTheme = (val: string) => {
    const jsonTheme = {
      variant: "vibrant",
      primary: val,
      appearance: theme === "dark" ? "dark" : "light",
      radius: 0.5,
    };
    localStorage.setItem("theme", JSON.stringify(jsonTheme));
    document.documentElement.style.setProperty(
      "--primary",
      val.replace("hsl(", "").replace(")", "")
    );
    document.dispatchEvent(new Event("theme-changed"));
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* 로고 영역 */}
      <div className="px-5 py-6 border-b border-white/10">
        <Link href="/" onClick={onClose}>
          <div className="flex items-center gap-3 cursor-pointer group">
            <div className="flex-shrink-0 w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center group-hover:bg-white/30 transition-colors">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-[10px] text-white/60 tracking-widest uppercase leading-none mb-0.5">SS Power</p>
              <p className="text-sm font-bold text-white leading-tight">에스에스전력</p>
              <p className="text-[10px] text-white/70 leading-none">자재발주관리시스템</p>
            </div>
          </div>
        </Link>
      </div>

      {/* 네비게이션 */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 mb-2 text-[10px] font-semibold text-white/40 uppercase tracking-widest">메뉴</p>
        {navItems.map((item) => {
          const isActive =
            item.href === "/" ? location === "/" : location.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href} onClick={onClose}>
              <div
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-all duration-150
                  ${isActive
                    ? "bg-white text-primary shadow-sm"
                    : "text-white/70 hover:bg-white/10 hover:text-white"
                  }`}
              >
                <item.icon
                  className={`h-4 w-4 flex-shrink-0 transition-colors ${isActive ? "text-primary" : "text-white/60 group-hover:text-white"}`}
                />
                <div className="flex-1 min-w-0">
                  <div className="truncate">{item.label}</div>
                  <div className={`text-[10px] truncate leading-none mt-0.5 ${isActive ? "text-primary/70" : "text-white/40"}`}>
                    {item.desc}
                  </div>
                </div>
                {isActive && (
                  <ChevronRight className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                )}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* 하단 유틸리티 */}
      <div className="px-3 py-4 border-t border-white/10 space-y-2">
        {/* 테마 */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/70 hover:bg-white/10 hover:text-white transition-colors text-sm">
              <Palette className="h-4 w-4 flex-shrink-0 text-white/60" />
              <span>테마 색상</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="end" className="w-52 p-3">
            <p className="text-xs font-semibold text-muted-foreground mb-2">색상 선택</p>
            <div className="grid grid-cols-5 gap-1.5">
              {themes.map((t, i) => (
                <button
                  key={i}
                  className="w-8 h-8 rounded-full hover:scale-110 transition-transform border-2 border-transparent hover:border-foreground/30 shadow-sm"
                  style={{ backgroundColor: t.color }}
                  onClick={() => changeTheme(t.value)}
                  title={t.name}
                />
              ))}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* 다크 모드 */}
        <button
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/70 hover:bg-white/10 hover:text-white transition-colors text-sm"
          onClick={toggleDark}
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4 flex-shrink-0 text-white/60" />
          ) : (
            <Moon className="h-4 w-4 flex-shrink-0 text-white/60" />
          )}
          <span>{theme === "dark" ? "라이트 모드" : "다크 모드"}</span>
        </button>

        {/* 버전 표시 */}
        <div className="px-3 pt-2">
          <p className="text-[10px] text-white/30 text-center">v1.0 · 에스에스전력</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* 데스크톱 사이드바 (항상 표시) */}
      <aside className="hidden md:flex flex-col w-60 flex-shrink-0 bg-primary min-h-screen sticky top-0 h-screen overflow-hidden">
        {sidebarContent}
      </aside>

      {/* 모바일 오버레이 */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/50 md:hidden"
            onClick={onClose}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 bg-primary flex flex-col md:hidden shadow-2xl">
            {/* 닫기 버튼 */}
            <button
              className="absolute top-4 right-4 text-white/70 hover:text-white"
              onClick={onClose}
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </>
      )}
    </>
  );
}

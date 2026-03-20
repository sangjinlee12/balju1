import { Link, useLocation } from "wouter";
import {
  FileText,
  LayoutDashboard,
  ClipboardList,
  Layers,
  Settings,
  Menu,
  X,
  Stamp,
  Moon,
  Sun,
  Palette,
  Zap,
  ChevronDown,
} from "lucide-react";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/ui/theme-provider";

const themes = [
  { name: '네이비 블루',   value: 'hsl(225, 40%, 45%)', colorClass: 'bg-[hsl(225,40%,45%)]' },
  { name: '스카이 블루',   value: 'hsl(200, 75%, 45%)', colorClass: 'bg-[hsl(200,75%,45%)]' },
  { name: '포레스트 그린', value: 'hsl(145, 50%, 40%)', colorClass: 'bg-[hsl(145,50%,40%)]' },
  { name: '루비 레드',     value: 'hsl(0, 65%, 45%)',   colorClass: 'bg-[hsl(0,65%,45%)]' },
  { name: '퍼플',          value: 'hsl(270, 50%, 45%)', colorClass: 'bg-[hsl(270,50%,45%)]' },
  { name: '오렌지',        value: 'hsl(30, 90%, 45%)',  colorClass: 'bg-[hsl(30,90%,45%)]' },
  { name: '인디고',        value: 'hsl(250, 60%, 45%)', colorClass: 'bg-[hsl(250,60%,45%)]' },
  { name: '터쿼이즈',      value: 'hsl(175, 70%, 40%)', colorClass: 'bg-[hsl(175,70%,40%)]' },
  { name: '로즈 핑크',     value: 'hsl(340, 80%, 55%)', colorClass: 'bg-[hsl(340,80%,55%)]' },
  { name: '그레이',        value: 'hsl(220, 15%, 45%)', colorClass: 'bg-[hsl(220,15%,45%)]' },
];

const navItems = [
  { href: "/",                   label: "대시보드",    icon: LayoutDashboard },
  { href: "/orders/new",         label: "발주서 작성",  icon: FileText },
  { href: "/order-history",      label: "발주 내역",   icon: ClipboardList },
  { href: "/material-categories",label: "자재 카테고리",icon: Layers },
  { href: "/approval-portal",    label: "전자결재",    icon: Stamp },
  { href: "/settings",           label: "설정",        icon: Settings },
];

export default function Header() {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, setTheme } = useTheme();

  const toggleDarkMode = () => setTheme(theme === "dark" ? "light" : "dark");

  const changeTheme = (themeColor: string) => {
    const jsonTheme = {
      variant: "tint",
      primary: themeColor,
      appearance: theme === "dark" ? "system" : "light",
      radius: 0.25,
    };
    localStorage.setItem("theme", JSON.stringify(jsonTheme));
    document.documentElement.style.setProperty(
      "--primary",
      themeColor.replace("hsl(", "").replace(")", "")
    );
    document.dispatchEvent(new Event("theme-changed"));
  };

  return (
    <header className="sticky top-0 z-50 shadow-md">
      {/* ── 1단: 회사명 바 ── */}
      <div className="bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 h-12 flex items-center justify-between">
          {/* 로고 + 회사명 */}
          <Link href="/">
            <div className="flex items-center gap-2.5 cursor-pointer select-none">
              <div className="bg-primary-foreground/20 rounded p-1">
                <Zap className="h-5 w-5 text-primary-foreground" />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-[11px] font-normal tracking-widest opacity-80 uppercase">
                  SS POWER
                </span>
                <span className="text-base font-bold tracking-tight leading-none">
                  에스에스전력 자재발주시스템
                </span>
              </div>
            </div>
          </Link>

          {/* 우측 유틸 버튼 */}
          <div className="flex items-center gap-1">
            {/* 테마 선택 */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/20"
                >
                  <Palette className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  테마 색상
                </div>
                <div className="grid grid-cols-5 gap-1 p-2">
                  {themes.map((t, i) => (
                    <button
                      key={i}
                      className={`${t.colorClass} w-8 h-8 rounded-full hover:scale-110 transition-transform border-2 border-transparent hover:border-white`}
                      onClick={() => changeTheme(t.value)}
                      title={t.name}
                    />
                  ))}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* 다크 모드 */}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/20"
              onClick={toggleDarkMode}
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>

            {/* 모바일 햄버거 */}
            <button
              className="md:hidden h-8 w-8 flex items-center justify-center rounded text-primary-foreground hover:bg-primary-foreground/20"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* ── 2단: 네비게이션 바 (데스크톱) ── */}
      <div className="hidden md:block bg-card border-b border-border">
        <div className="container mx-auto px-4">
          <nav className="flex items-center">
            {navItems.map((item) => {
              const isActive =
                item.href === "/"
                  ? location === "/"
                  : location.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    className={`relative flex items-center gap-1.5 px-4 py-3 text-sm font-medium transition-colors cursor-pointer select-none
                      ${isActive
                        ? "text-primary border-b-2 border-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50 border-b-2 border-transparent"
                      }`}
                  >
                    <item.icon className="h-3.5 w-3.5 shrink-0" />
                    {item.label}
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* ── 모바일 드롭다운 메뉴 ── */}
      {mobileOpen && (
        <div className="md:hidden bg-card border-b border-border shadow-lg">
          <nav className="container mx-auto px-4 py-2">
            {navItems.map((item) => {
              const isActive =
                item.href === "/"
                  ? location === "/"
                  : location.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    className={`flex items-center gap-3 px-3 py-3 rounded-md text-sm font-medium transition-colors cursor-pointer
                      ${isActive
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    onClick={() => setMobileOpen(false)}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    {item.label}
                    {isActive && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />
                    )}
                  </div>
                </Link>
              );
            })}

            {/* 모바일 테마/다크 */}
            <div className="mt-3 pt-3 border-t border-border flex items-center justify-between px-3">
              <span className="text-xs text-muted-foreground font-medium">테마 선택</span>
              <div className="flex items-center gap-1.5">
                {themes.slice(0, 5).map((t, i) => (
                  <button
                    key={i}
                    className={`${t.colorClass} w-6 h-6 rounded-full hover:scale-110 transition-transform`}
                    onClick={() => { changeTheme(t.value); setMobileOpen(false); }}
                    title={t.name}
                  />
                ))}
                <button
                  className="ml-2 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                  onClick={toggleDarkMode}
                >
                  {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

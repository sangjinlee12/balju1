import { Menu, Zap } from "lucide-react";
import { Link } from "wouter";

interface MobileTopBarProps {
  onMenuOpen: () => void;
}

export default function MobileTopBar({ onMenuOpen }: MobileTopBarProps) {
  return (
    <div className="md:hidden sticky top-0 z-30 bg-primary text-white h-14 flex items-center px-4 gap-3 shadow-md">
      <button
        onClick={onMenuOpen}
        className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
      >
        <Menu className="h-5 w-5 text-white" />
      </button>
      <Link href="/">
        <div className="flex items-center gap-2 cursor-pointer">
          <Zap className="h-4 w-4 text-white" />
          <span className="text-sm font-bold text-white tracking-tight">
            에스에스전력 발주시스템
          </span>
        </div>
      </Link>
    </div>
  );
}

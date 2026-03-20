import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ui/theme-provider";
import NotFound from "@/pages/not-found";
import Home from "@/pages/index";
import OrderHistory from "@/pages/order-history";
import Settings from "@/pages/settings";
import MaterialCategories from "@/pages/material-categories";
import Dashboard from "@/pages/dashboard";
import OrderDetail from "@/pages/order-detail";
import ApprovalManagement from "@/pages/approval-management";
import ApprovalPortal from "@/pages/approval-portal";
import Manual from "@/pages/manual";
import { useEffect, useState } from "react";
import Sidebar from "./components/layout/Sidebar";
import MobileTopBar from "./components/layout/MobileTopBar";

function ThemeUpdater() {
  useEffect(() => {
    const loadSavedTheme = () => {
      const savedTheme = localStorage.getItem("theme");
      if (savedTheme) {
        try {
          const themeData = JSON.parse(savedTheme);
          if (themeData.primary) {
            document.documentElement.style.setProperty(
              "--primary",
              themeData.primary.replace("hsl(", "").replace(")", "")
            );
          }
        } catch (e) {
          console.error("테마 설정 로드 오류:", e);
        }
      }
    };
    loadSavedTheme();
    const handleThemeChange = () => loadSavedTheme();
    document.addEventListener("theme-changed", handleThemeChange);
    return () => document.removeEventListener("theme-changed", handleThemeChange);
  }, []);
  return null;
}

function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-muted/30">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        {/* 모바일 상단 바 */}
        <MobileTopBar onMenuOpen={() => setMobileOpen(true)} />
        {/* 메인 콘텐츠 */}
        <main className="flex-1 overflow-auto">
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/home" component={Home} />
            <Route path="/orders/new" component={Home} />
            <Route path="/orders/:id" component={OrderDetail} />
            <Route path="/order-history" component={OrderHistory} />
            <Route path="/settings" component={Settings} />
            <Route path="/material-categories" component={MaterialCategories} />
            <Route path="/approval-management" component={ApprovalManagement} />
            <Route path="/approval-portal" component={ApprovalPortal} />
            <Route path="/manual" component={Manual} />
            <Route component={NotFound} />
          </Switch>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <ThemeUpdater />
          <Toaster />
          <AppLayout />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;

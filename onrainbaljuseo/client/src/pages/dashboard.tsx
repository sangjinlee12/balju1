import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  FilePlus,
  ClipboardList,
  Layers,
  Settings,
  Stamp,
  ArrowRight,
  TrendingUp,
  Package,
  Store,
  FileText,
  Eye,
  Download,
  ChevronRight,
} from 'lucide-react';
import { Order, MaterialCategory, Supplier } from '@shared/schema';

const approvalStatusMap: Record<string, { label: string; color: string }> = {
  none:     { label: "미결재",  color: "bg-slate-100 text-slate-600" },
  pending:  { label: "결재중",  color: "bg-amber-100 text-amber-700" },
  approved: { label: "완료",    color: "bg-emerald-100 text-emerald-700" },
  rejected: { label: "반려",    color: "bg-red-100 text-red-700" },
};

export default function Dashboard() {
  const { data: orders = [] } = useQuery<Order[]>({ queryKey: ['/api/orders'] });
  const { data: materialCategories = [] } = useQuery<MaterialCategory[]>({ queryKey: ['/api/material-categories'] });
  const { data: suppliers = [] } = useQuery<Supplier[]>({ queryKey: ['/api/suppliers'] });

  const recentOrders = [...orders].reverse().slice(0, 6);
  const totalAmount = orders.reduce((s, o) => s + (o.totalAmount || 0), 0);
  const pendingApprovals = orders.filter(o => o.approvalStatus === 'pending').length;

  const stats = [
    {
      label: "전체 발주서",
      value: orders.length,
      unit: "건",
      icon: FileText,
      gradient: "from-violet-500 to-indigo-600",
      light: "bg-violet-50 text-violet-600",
      href: "/order-history",
    },
    {
      label: "발주 총액",
      value: (totalAmount / 10000).toFixed(0),
      unit: "만원",
      icon: TrendingUp,
      gradient: "from-blue-500 to-cyan-500",
      light: "bg-blue-50 text-blue-600",
      href: "/order-history",
    },
    {
      label: "자재 카테고리",
      value: materialCategories.length,
      unit: "개",
      icon: Package,
      gradient: "from-emerald-500 to-teal-500",
      light: "bg-emerald-50 text-emerald-600",
      href: "/material-categories",
    },
    {
      label: "결재 대기",
      value: pendingApprovals,
      unit: "건",
      icon: Stamp,
      gradient: "from-orange-500 to-amber-500",
      light: "bg-orange-50 text-orange-600",
      href: "/approval-portal",
    },
  ];

  const quickActions = [
    { href: "/orders/new",          label: "발주서 작성",  icon: FilePlus,     color: "bg-indigo-500 hover:bg-indigo-600",  desc: "신규 발주서를 작성합니다" },
    { href: "/order-history",       label: "발주 내역",    icon: ClipboardList, color: "bg-sky-500 hover:bg-sky-600",        desc: "전체 발주 이력을 조회합니다" },
    { href: "/material-categories", label: "자재 관리",    icon: Layers,        color: "bg-emerald-500 hover:bg-emerald-600",desc: "자재 카테고리를 관리합니다" },
    { href: "/approval-portal",     label: "전자결재",     icon: Stamp,         color: "bg-amber-500 hover:bg-amber-600",    desc: "결재 대기 문서를 처리합니다" },
    { href: "/settings",            label: "설정",         icon: Settings,      color: "bg-slate-500 hover:bg-slate-600",    desc: "시스템 환경을 설정합니다" },
    { href: "/material-categories", label: "공급업체",     icon: Store,         color: "bg-pink-500 hover:bg-pink-600",      desc: `${suppliers.length}개 거래처 등록됨` },
  ];

  return (
    <div className="p-6 space-y-8 max-w-screen-xl">
      {/* 페이지 헤더 */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-1">에스에스전력</p>
          <h1 className="text-2xl font-bold text-foreground">대시보드</h1>
          <p className="text-muted-foreground text-sm mt-1">발주 현황과 최근 발주서를 한눈에 확인하세요.</p>
        </div>
        <Link href="/orders/new">
          <Button className="gap-2 shadow-md">
            <FilePlus className="h-4 w-4" />
            새 발주서 작성
          </Button>
        </Link>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <Link key={i} href={s.href}>
            <div className="group bg-card border border-border rounded-2xl p-5 cursor-pointer hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
              <div className="flex items-start justify-between mb-4">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.gradient} flex items-center justify-center shadow-sm`}>
                  <s.icon className="h-5 w-5 text-white" />
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-primary transition-colors" />
              </div>
              <div className="flex items-end gap-1">
                <span className="text-2xl font-bold text-foreground">{s.value.toLocaleString()}</span>
                <span className="text-sm text-muted-foreground mb-0.5">{s.unit}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* 빠른 작업 */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">빠른 작업</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickActions.map((a, i) => (
            <Link key={i} href={a.href}>
              <div className="group flex flex-col items-center gap-2.5 bg-card border border-border rounded-2xl p-4 cursor-pointer hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 text-center">
                <div className={`w-11 h-11 rounded-xl ${a.color} flex items-center justify-center shadow-sm transition-colors`}>
                  <a.icon className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground leading-tight">{a.label}</p>
                  <p className="text-[10px] text-muted-foreground leading-tight mt-0.5 hidden sm:block">{a.desc}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* 최근 발주서 */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">최근 발주서</h2>
          <Link href="/order-history">
            <Button variant="ghost" size="sm" className="gap-1 text-primary h-7 text-xs">
              전체 보기 <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="bg-card border border-dashed border-border rounded-2xl py-16 flex flex-col items-center gap-4">
            <div className="w-14 h-14 bg-muted rounded-full flex items-center justify-center">
              <ClipboardList className="h-7 w-7 text-muted-foreground/50" />
            </div>
            <div className="text-center">
              <p className="font-medium text-foreground">발주서가 없습니다</p>
              <p className="text-sm text-muted-foreground mt-1">첫 발주서를 작성해보세요.</p>
            </div>
            <Link href="/orders/new">
              <Button size="sm" className="gap-2">
                <FilePlus className="h-4 w-4" /> 발주서 작성
              </Button>
            </Link>
          </div>
        ) : (
          <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-left text-xs font-semibold text-muted-foreground px-5 py-3">현장명</th>
                    <th className="text-left text-xs font-semibold text-muted-foreground px-5 py-3 hidden sm:table-cell">공급업체</th>
                    <th className="text-left text-xs font-semibold text-muted-foreground px-5 py-3 hidden md:table-cell">담당자</th>
                    <th className="text-left text-xs font-semibold text-muted-foreground px-5 py-3 hidden lg:table-cell">발주일</th>
                    <th className="text-right text-xs font-semibold text-muted-foreground px-5 py-3">금액</th>
                    <th className="text-center text-xs font-semibold text-muted-foreground px-5 py-3">결재</th>
                    <th className="text-center text-xs font-semibold text-muted-foreground px-5 py-3">관리</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order, idx) => {
                    const status = approvalStatusMap[order.approvalStatus || 'none'] || approvalStatusMap['none'];
                    return (
                      <tr
                        key={order.id}
                        className={`border-b border-border/60 hover:bg-muted/30 transition-colors ${idx === recentOrders.length - 1 ? 'border-b-0' : ''}`}
                      >
                        <td className="px-5 py-3.5">
                          <Link href={`/orders/${order.id}`}>
                            <span className="font-semibold text-sm text-primary underline underline-offset-2 cursor-pointer hover:text-primary/70 transition-colors">
                              {order.siteName || '(현장명 없음)'}
                            </span>
                          </Link>
                        </td>
                        <td className="px-5 py-3.5 hidden sm:table-cell">
                          <span className="text-sm text-muted-foreground truncate max-w-[140px] block">{order.company}</span>
                        </td>
                        <td className="px-5 py-3.5 hidden md:table-cell">
                          <span className="text-sm text-muted-foreground">{order.manager}</span>
                        </td>
                        <td className="px-5 py-3.5 hidden lg:table-cell">
                          <span className="text-xs text-muted-foreground">{order.orderDate}</span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <span className="text-sm font-semibold text-foreground whitespace-nowrap">
                            {(order.totalAmount || 0).toLocaleString()}원
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <span className={`inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full ${status.color}`}>
                            {status.label}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => window.open(`/api/orders/${order.id}/pdf`, '_blank')}
                              className="w-7 h-7 rounded-lg bg-muted hover:bg-primary/10 hover:text-primary flex items-center justify-center transition-colors"
                              title="PDF 보기"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => window.location.href = `/api/orders/${order.id}/pdf`}
                              className="w-7 h-7 rounded-lg bg-muted hover:bg-primary/10 hover:text-primary flex items-center justify-center transition-colors"
                              title="다운로드"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                            <Link href={`/orders/${order.id}`}>
                              <div className="w-7 h-7 rounded-lg bg-muted hover:bg-primary/10 hover:text-primary flex items-center justify-center transition-colors cursor-pointer" title="상세보기">
                                <ChevronRight className="h-3.5 w-3.5" />
                              </div>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

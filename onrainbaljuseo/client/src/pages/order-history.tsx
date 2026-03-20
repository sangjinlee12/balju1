import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Order } from "@shared/schema";

interface OrderType {
  id: number;
  orderDate: string;
  siteName: string;
  manager: string;
  orderManager?: string | null;
  phone?: string;
  company: string;
  supplier?: string | null;
  email?: string;
  materials: any[];
  totalAmount: number;
  pdfUrl?: string | null;
  orderNumber?: string | null;
  createdAt?: Date | null;
};

import { 
  Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter
} from "@/components/ui/card";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import { 
  Loader2, Search, Download, Eye, Trash2, Mail, X, Edit, History,
  Building2, Calendar, User, MapPin, FileText,
  ListFilter, ArrowUpDown, RefreshCcw, ClipboardList, FilterX
} from "lucide-react";
import { downloadPdf, previewPdf } from "@/lib/pdf-generator";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiRequest } from "@/lib/queryClient";
import { queryClient } from "@/lib/queryClient";
import EmailModal from "@/components/order/EmailModal";
import { EditOrderModal } from "@/components/order/EditOrderModal";
import { OrderTimeline } from "@/components/order/OrderTimeline";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "wouter";

export default function OrderHistory() {
  const { toast } = useToast();

  // 검색 필터 상태
  const [searchTerm, setSearchTerm] = useState("");
  const [filterManager, setFilterManager] = useState<string>("all");
  const [filterYear, setFilterYear] = useState<string>("all");
  const [filterMonth, setFilterMonth] = useState<string>("all");

  // 뷰/정렬 상태
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [sortField, setSortField] = useState<'date' | 'amount'>('date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // 모달 상태
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<number | null>(null);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isTimelineModalOpen, setIsTimelineModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const { data: orders, isLoading, isError } = useQuery<Order[]>({
    queryKey: ['/api/orders'],
  });

  // 담당자 목록 (중복 제거)
  const managerList = useMemo(() => {
    if (!orders) return [];
    const set = new Set<string>();
    orders.forEach(o => {
      if (o.orderManager) set.add(o.orderManager);
      else if (o.manager) set.add(o.manager);
    });
    return Array.from(set).sort();
  }, [orders]);

  // 년도 목록
  const yearList = useMemo(() => {
    if (!orders) return [];
    const set = new Set<string>();
    orders.forEach(o => {
      if (o.orderDate) set.add(o.orderDate.substring(0, 4));
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [orders]);

  // 월 목록 (1~12)
  const monthList = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));

  const hasActiveFilter = filterManager !== "all" || filterYear !== "all" || filterMonth !== "all" || searchTerm !== "";

  const resetFilters = () => {
    setSearchTerm("");
    setFilterManager("all");
    setFilterYear("all");
    setFilterMonth("all");
  };

  // 필터링
  const filteredOrders = useMemo(() => {
    if (!orders) return [];
    return orders.filter(order => {
      const managerName = order.orderManager || order.manager || "";
      const matchSearch = !searchTerm ||
        (order.siteName && order.siteName.includes(searchTerm)) ||
        (order.manager && order.manager.includes(searchTerm)) ||
        (order.orderManager && order.orderManager.includes(searchTerm)) ||
        (order.company && order.company.includes(searchTerm)) ||
        (order.orderNumber && order.orderNumber.includes(searchTerm));

      const matchManager = filterManager === "all" || managerName === filterManager;

      const year = order.orderDate ? order.orderDate.substring(0, 4) : "";
      const month = order.orderDate ? order.orderDate.substring(5, 7) : "";
      const matchYear = filterYear === "all" || year === filterYear;
      const matchMonth = filterMonth === "all" || month === filterMonth;

      return matchSearch && matchManager && matchYear && matchMonth;
    });
  }, [orders, searchTerm, filterManager, filterYear, filterMonth]);

  // 정렬
  const sortedOrders = useMemo(() => {
    return [...filteredOrders].sort((a, b) => {
      if (sortField === 'date') {
        const diff = new Date(a.orderDate).getTime() - new Date(b.orderDate).getTime();
        return sortDirection === 'asc' ? diff : -diff;
      } else {
        const diff = a.totalAmount - b.totalAmount;
        return sortDirection === 'asc' ? diff : -diff;
      }
    });
  }, [filteredOrders, sortField, sortDirection]);

  const toggleSort = (field: 'date' | 'amount') => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const getAmountBadgeVariant = (amount: number) => {
    if (amount >= 10000000) return 'destructive';
    if (amount >= 5000000) return 'default';
    return 'secondary';
  };

  const handleDeleteClick = (orderId: number) => { setOrderToDelete(orderId); setIsDeleteDialogOpen(true); };
  const handleConfirmDelete = async () => {
    if (!orderToDelete) return;
    try {
      await apiRequest("DELETE", `/api/orders/${orderToDelete}`, null);
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      toast({ title: "발주서 삭제 완료", description: "발주서가 성공적으로 삭제되었습니다." });
    } catch (error) {
      toast({ title: "발주서 삭제 실패", description: error instanceof Error ? error.message : "오류가 발생했습니다.", variant: "destructive" });
    } finally {
      setIsDeleteDialogOpen(false);
      setOrderToDelete(null);
    }
  };
  const handlePreviewClick = (orderId: number) => { previewPdf(orderId); toast({ title: "PDF 미리보기", description: "PDF 문서가 새 탭에서 열립니다." }); };
  const handleDownloadClick = (orderId: number) => { downloadPdf(orderId); toast({ title: "PDF 다운로드", description: "발주서 PDF가 다운로드 되었습니다." }); };
  const handleEmailClick = (order: Order) => { setSelectedOrder(order); setIsEmailModalOpen(true); };
  const handleEditClick = (order: Order) => { setSelectedOrder(order); setIsEditModalOpen(true); };
  const handleTimelineClick = (order: Order) => { setSelectedOrder(order); setIsTimelineModalOpen(true); };

  return (
    <div>
      <main className="container mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight">발주서 관리</h1>
          <p className="text-muted-foreground mt-1">발주 내역을 확인하고 관리할 수 있습니다</p>
        </div>

        {/* ── 검색 & 필터 영역 ── */}
        <Card className="mb-6">
          <CardContent className="pt-5 pb-4 space-y-3">
            {/* 텍스트 검색 */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="현장명, 담당자, 공급업체, 발주번호 검색..."
                className="pl-10 pr-10"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <Button variant="ghost" size="sm" className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0" onClick={() => setSearchTerm('')}>
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>

            {/* 드롭다운 필터 행 */}
            <div className="flex flex-wrap gap-2 items-center">
              {/* 담당자 */}
              <div className="flex items-center gap-1.5 min-w-[160px]">
                <User className="h-4 w-4 text-muted-foreground shrink-0" />
                <Select value={filterManager} onValueChange={setFilterManager}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue placeholder="담당자 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">전체 담당자</SelectItem>
                    {managerList.map(m => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 년도 */}
              <div className="flex items-center gap-1.5 min-w-[130px]">
                <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                <Select value={filterYear} onValueChange={v => { setFilterYear(v); setFilterMonth("all"); }}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue placeholder="년도 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">전체 년도</SelectItem>
                    {yearList.map(y => (
                      <SelectItem key={y} value={y}>{y}년</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 월 */}
              <div className="flex items-center gap-1.5 min-w-[120px]">
                <Select value={filterMonth} onValueChange={setFilterMonth} disabled={filterYear === "all"}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue placeholder="월 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">전체 월</SelectItem>
                    {monthList.map(m => (
                      <SelectItem key={m} value={m}>{parseInt(m)}월</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 필터 초기화 */}
              {hasActiveFilter && (
                <Button variant="ghost" size="sm" onClick={resetFilters} className="h-9 text-muted-foreground hover:text-foreground">
                  <FilterX className="h-4 w-4 mr-1.5" />
                  초기화
                </Button>
              )}

              {/* 결과 개수 */}
              <div className="ml-auto text-sm text-muted-foreground">
                {hasActiveFilter
                  ? <span><span className="font-semibold text-foreground">{sortedOrders.length}</span> / {orders?.length ?? 0}건</span>
                  : <span>총 <span className="font-semibold text-foreground">{sortedOrders.length}</span>건</span>
                }
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="all" className="mb-6">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <TabsList>
              <TabsTrigger value="all">
                <ClipboardList className="h-4 w-4 mr-2" />
                모든 발주서
                {orders && orders.length > 0 && (
                  <Badge variant="secondary" className="ml-2 px-1">{orders.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="recent">
                <Calendar className="h-4 w-4 mr-2" />
                최근 발주서
              </TabsTrigger>
            </TabsList>

            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" onClick={() => toggleSort('date')} className="flex items-center">
                <Calendar className="h-4 w-4 mr-2" />
                날짜순
                {sortField === 'date' && <ArrowUpDown className="h-3 w-3 ml-1 text-muted-foreground" />}
              </Button>
              <Button variant="outline" size="sm" onClick={() => toggleSort('amount')} className="flex items-center">
                <ListFilter className="h-4 w-4 mr-2" />
                금액순
                {sortField === 'amount' && <ArrowUpDown className="h-3 w-3 ml-1 text-muted-foreground" />}
              </Button>
              <div className="border-l h-6 mx-1" />
              <Button variant={viewMode === 'grid' ? 'default' : 'outline'} size="sm" onClick={() => setViewMode('grid')} className="px-3">
                <svg width="15" height="15" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-4 w-4">
                  <path d="M7 2H1.5C1.22386 2 1 2.22386 1 2.5V7.5C1 7.77614 1.22386 8 1.5 8H7V2ZM8 2V8H13.5C13.7761 8 14 7.77614 14 7.5V2.5C14 2.22386 13.7761 2 13.5 2H8ZM7 9H1.5C1.22386 9 1 9.22386 1 9.5V12.5C1 12.7761 1.22386 13 1.5 13H7V9ZM8 13H13.5C13.7761 13 14 12.7761 14 12.5V9.5C14 9.22386 13.7761 9 13.5 9H8V13Z" fill="currentColor" fillRule="evenodd" clipRule="evenodd" />
                </svg>
              </Button>
              <Button variant={viewMode === 'table' ? 'default' : 'outline'} size="sm" onClick={() => setViewMode('table')} className="px-3">
                <svg width="15" height="15" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-4 w-4">
                  <path d="M2 3C2 2.44772 2.44772 2 3 2H12C12.5523 2 13 2.44772 13 3V12C13 12.5523 12.5523 13 12 13H3C2.44772 13 2 12.5523 2 12V3ZM3 3H12V5H3V3ZM3 6V9H5V6H3ZM3 10V12H5V10H3ZM6 6V9H9V6H6ZM6 10V12H9V10H6ZM10 6V9H12V6H10ZM10 10V12H12V10H10Z" fill="currentColor" fillRule="evenodd" clipRule="evenodd" />
                </svg>
              </Button>
            </div>
          </div>

          <TabsContent value="all">
            {isLoading ? (
              <div className="py-32 flex flex-col items-center justify-center">
                <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
                <p className="text-muted-foreground">발주 내역을 불러오는 중입니다...</p>
              </div>
            ) : isError ? (
              <div className="py-32 text-center">
                <FileText className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">데이터 로드 실패</h3>
                <p className="text-destructive mb-4">발주 내역을 불러오는 중 오류가 발생했습니다</p>
                <Button variant="outline" onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/orders'] })}>
                  <RefreshCcw className="h-4 w-4 mr-2" />다시 시도
                </Button>
              </div>
            ) : sortedOrders.length > 0 ? (
              viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sortedOrders.map(order => (
                    <Card key={order.id} className="overflow-hidden hover:shadow-md transition-shadow">
                      <CardHeader className="p-4 pb-2 bg-muted/30">
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-lg font-bold">{order.siteName}</CardTitle>
                            <CardDescription className="flex items-center mt-1">
                              <Calendar className="h-3.5 w-3.5 mr-1" />
                              {order.orderDate}
                            </CardDescription>
                          </div>
                          <Badge variant={getAmountBadgeVariant(order.totalAmount)}>
                            {order.totalAmount.toLocaleString()}원
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="p-4 pt-3">
                        <div className="grid grid-cols-2 gap-y-2 text-sm">
                          <div className="flex items-center">
                            <User className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
                            <span className="text-muted-foreground">담당자:</span>
                          </div>
                          <div className="font-medium">{order.orderManager || order.manager}</div>
                          <div className="flex items-center">
                            <Building2 className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
                            <span className="text-muted-foreground">공급업체:</span>
                          </div>
                          <div className="font-medium truncate" title={order.company}>{order.company}</div>
                          <div className="flex items-center">
                            <MapPin className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
                            <span className="text-muted-foreground">발주번호:</span>
                          </div>
                          <div className="font-medium">{order.orderNumber || `#${order.id}`}</div>
                        </div>
                      </CardContent>
                      <CardFooter className="p-3 pt-1 flex justify-between items-center border-t bg-muted/10">
                        <div className="flex space-x-1">
                          <Button variant="ghost" size="sm" onClick={() => handlePreviewClick(order.id)} className="h-8 w-8 p-0" title="PDF 미리보기"><Eye className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDownloadClick(order.id)} className="h-8 w-8 p-0" title="PDF 다운로드"><Download className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => handleEmailClick(order)} className="h-8 w-8 p-0" title="이메일 발송"><Mail className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => handleEditClick(order)} className="h-8 w-8 p-0" title="발주서 수정"><Edit className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => handleTimelineClick(order)} className="h-8 w-8 p-0" title="이력 보기"><History className="h-4 w-4" /></Button>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => handleDeleteClick(order.id)} className="h-8 w-8 p-0 text-destructive hover:text-destructive/80" title="삭제"><Trash2 className="h-4 w-4" /></Button>
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="rounded-md border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50 hover:bg-muted">
                        <TableHead className="w-[100px]">발주일</TableHead>
                        <TableHead className="w-[120px]">발주번호</TableHead>
                        <TableHead>현장명</TableHead>
                        <TableHead>담당자</TableHead>
                        <TableHead>공급업체</TableHead>
                        <TableHead className="text-right">금액</TableHead>
                        <TableHead className="w-[160px]">관리</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedOrders.map(order => (
                        <TableRow key={order.id} className="group">
                          <TableCell className="font-medium">{order.orderDate}</TableCell>
                          <TableCell className="font-mono text-sm">{order.orderNumber || `#${order.id}`}</TableCell>
                          <TableCell>
                            <Link href={`/orders/${order.id}`}>
                              <span className="hover:underline cursor-pointer font-medium">{order.siteName}</span>
                            </Link>
                          </TableCell>
                          <TableCell>{order.orderManager || order.manager}</TableCell>
                          <TableCell className="max-w-[200px] truncate" title={order.company}>{order.company}</TableCell>
                          <TableCell className="text-right">
                            <Badge variant={getAmountBadgeVariant(order.totalAmount)}>{order.totalAmount.toLocaleString()}원</Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex justify-end space-x-1 opacity-80 group-hover:opacity-100">
                              <Button variant="ghost" size="icon" onClick={() => handlePreviewClick(order.id)} className="h-7 w-7" title="미리보기"><Eye className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="icon" onClick={() => handleDownloadClick(order.id)} className="h-7 w-7" title="PDF 다운로드"><Download className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="icon" onClick={() => handleEmailClick(order)} className="h-7 w-7" title="이메일 발송"><Mail className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="icon" onClick={() => handleEditClick(order)} className="h-7 w-7" title="발주서 수정"><Edit className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="icon" onClick={() => handleTimelineClick(order)} className="h-7 w-7" title="이력 보기"><History className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(order.id)} className="h-7 w-7 text-destructive hover:text-destructive/80" title="삭제"><Trash2 className="h-3.5 w-3.5" /></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )
            ) : (
              <div className="py-24 text-center">
                <FileText className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                {hasActiveFilter ? (
                  <>
                    <h3 className="text-xl font-semibold mb-2">검색 결과가 없습니다</h3>
                    <p className="text-muted-foreground mb-6">다른 검색 조건을 선택해보세요</p>
                    <Button variant="outline" onClick={resetFilters}><FilterX className="h-4 w-4 mr-2" />필터 초기화</Button>
                  </>
                ) : (
                  <>
                    <h3 className="text-xl font-semibold mb-2">발주서가 없습니다</h3>
                    <p className="text-muted-foreground mb-6">새로운 발주서를 작성하여 시작해보세요</p>
                  </>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="recent">
            {sortedOrders.length > 0 ? (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">최근 발주서</h3>
                <div className="grid grid-cols-1 gap-4">
                  {sortedOrders.slice(0, 5).map(order => (
                    <Card key={order.id} className="overflow-hidden hover:shadow-md transition-shadow">
                      <div className="flex flex-col md:flex-row">
                        <div className="p-4 md:w-2/3">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="text-lg font-bold">{order.siteName}</h4>
                            <Badge variant={getAmountBadgeVariant(order.totalAmount)}>{order.totalAmount.toLocaleString()}원</Badge>
                          </div>
                          <div className="grid grid-cols-2 gap-y-1 text-sm">
                            <div className="text-muted-foreground flex items-center"><Calendar className="h-3.5 w-3.5 mr-1.5" />발주일</div>
                            <div>{order.orderDate}</div>
                            <div className="text-muted-foreground flex items-center"><User className="h-3.5 w-3.5 mr-1.5" />담당자</div>
                            <div>{order.orderManager || order.manager}</div>
                            <div className="text-muted-foreground flex items-center"><Building2 className="h-3.5 w-3.5 mr-1.5" />공급업체</div>
                            <div className="truncate" title={order.company}>{order.company}</div>
                          </div>
                        </div>
                        <div className="p-4 md:w-1/3 flex flex-col justify-center gap-2 border-t md:border-t-0 md:border-l">
                          <Button variant="outline" size="sm" onClick={() => handlePreviewClick(order.id)} className="w-full"><Eye className="h-4 w-4 mr-2" />미리보기</Button>
                          <Button variant="outline" size="sm" onClick={() => handleDownloadClick(order.id)} className="w-full"><Download className="h-4 w-4 mr-2" />다운로드</Button>
                          <Button variant="outline" size="sm" onClick={() => handleEmailClick(order)} className="w-full"><Mail className="h-4 w-4 mr-2" />이메일 발송</Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-24 text-center">
                <FileText className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">발주서가 없습니다</h3>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* 이메일 모달 */}
      {selectedOrder && (
        <EmailModal
          isOpen={isEmailModalOpen}
          onClose={() => setIsEmailModalOpen(false)}
          orderId={selectedOrder.id}
          recipientEmail={selectedOrder.email || ''}
          siteName={selectedOrder.siteName}
          orderDate={selectedOrder.orderDate}
          order={selectedOrder}
        />
      )}

      {/* 수정 모달 */}
      {selectedOrder && (
        <EditOrderModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          order={selectedOrder}
        />
      )}

      {/* 타임라인 모달 */}
      {selectedOrder && (
        <OrderTimeline
          isOpen={isTimelineModalOpen}
          onClose={() => setIsTimelineModalOpen(false)}
          order={selectedOrder}
        />
      )}

      {/* 삭제 다이얼로그 */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>발주서 삭제</DialogTitle>
            <DialogDescription>선택한 발주서를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>취소</Button>
            <Button variant="destructive" onClick={handleConfirmDelete}>삭제</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

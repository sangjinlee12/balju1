import { useState } from 'react';
import { useRoute } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  CardDescription,
  CardFooter 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Download, 
  Mail, 
  ArrowLeft, 
  FileText,
  Trash2,
  Stamp,
  CheckCircle2,
  XCircle,
  Clock,
  SendHorizonal,
} from 'lucide-react';
import { Order, MaterialItem, OrderApproval } from '@shared/schema';
import { downloadPdf, previewPdf } from '@/lib/pdf-generator';
import { Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Link } from 'wouter';
import { apiRequest } from '@/lib/queryClient';
import { queryClient } from '@/lib/queryClient';
import EmailModal from '../components/order/EmailModal';

const ROLE_LABELS: Record<string, string> = {
  drafter: "기안",
  reviewer: "검토",
  approver: "승인",
};

const APPROVAL_STATUS_MAP: Record<string, { label: string; colorClass: string }> = {
  none: { label: "결재 없음", colorClass: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300" },
  pending: { label: "결재 진행 중", colorClass: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200" },
  approved: { label: "최종 승인", colorClass: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" },
  rejected: { label: "반려", colorClass: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" },
};

export default function OrderDetail() {
  const [, params] = useRoute('/orders/:id');
  const orderId = params?.id ? parseInt(params.id) : 0;
  const { toast } = useToast();
  const qc = useQueryClient();
  
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isApprovalDialogOpen, setIsApprovalDialogOpen] = useState(false);
  const [isCancelApprovalDialogOpen, setIsCancelApprovalDialogOpen] = useState(false);
  const [drafterName, setDrafterName] = useState('');
  
  const { data: order, isLoading } = useQuery<Order>({
    queryKey: [`/api/orders/${orderId}`],
    enabled: !!orderId,
  });

  const { data: approvals = [] } = useQuery<OrderApproval[]>({
    queryKey: [`/api/order-approvals/${orderId}`],
    enabled: !!orderId,
  });

  // 결재 요청 mutation
  const requestApprovalMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/order-approvals", { orderId, drafterName: drafterName.trim() }).then(r => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [`/api/orders/${orderId}`] });
      qc.invalidateQueries({ queryKey: [`/api/order-approvals/${orderId}`] });
      qc.invalidateQueries({ queryKey: ["/api/orders"] });
      toast({ title: "결재 요청 완료", description: "기안이 완료되어 검토 단계로 넘어갔습니다." });
      setIsApprovalDialogOpen(false);
      setDrafterName('');
    },
    onError: (error: any) => {
      const msg = error?.message || "결재 요청 중 오류가 발생했습니다.";
      toast({ title: "오류", description: msg, variant: "destructive" });
    },
  });

  // 결재 취소 mutation
  const cancelApprovalMutation = useMutation({
    mutationFn: () => apiRequest("DELETE", `/api/order-approvals/order/${orderId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [`/api/orders/${orderId}`] });
      qc.invalidateQueries({ queryKey: [`/api/order-approvals/${orderId}`] });
      qc.invalidateQueries({ queryKey: ["/api/orders"] });
      toast({ title: "결재 취소", description: "결재 요청이 취소되었습니다." });
      setIsCancelApprovalDialogOpen(false);
    },
  });

  const handleDownloadClick = () => {
    if (!orderId) return;
    downloadPdf(orderId);
    toast({ title: "PDF 다운로드", description: "발주서 PDF가 다운로드 되었습니다." });
  };
  
  const handlePreviewClick = () => {
    if (!orderId) return;
    previewPdf(orderId);
    toast({ title: "PDF 미리보기", description: "PDF 문서가 새 탭에서 열립니다." });
  };
  
  const handleConfirmDelete = async () => {
    if (!orderId) return;
    try {
      await apiRequest("DELETE", `/api/orders/${orderId}`, null);
      qc.invalidateQueries({ queryKey: ['/api/orders'] });
      toast({ title: "발주서 삭제 완료", description: "발주서가 성공적으로 삭제되었습니다." });
      window.location.href = '/order-history';
    } catch (error) {
      toast({
        title: "발주서 삭제 실패",
        description: error instanceof Error ? error.message : "발주서 삭제 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    } finally {
      setIsDeleteDialogOpen(false);
    }
  };
  
  if (isLoading) {
    return (
      <div className="flex flex-col min-h-screen">
        <main className="flex-grow container mx-auto px-4 py-6">
          <div className="py-32 flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </main>
      </div>
    );
  }
  
  if (!order) {
    return (
      <div className="flex flex-col min-h-screen">
        <main className="flex-grow container mx-auto px-4 py-6">
          <Card>
            <CardContent className="py-16">
              <div className="text-center">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <CardTitle className="text-xl mb-2">발주서를 찾을 수 없습니다</CardTitle>
                <CardDescription>요청하신 발주서 정보가 존재하지 않거나 삭제되었습니다.</CardDescription>
                <div className="mt-6">
                  <Link href="/order-history">
                    <Button>
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      발주 내역으로 돌아가기
                    </Button>
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const approvalStatus = (order as any).approvalStatus || "none";
  const statusInfo = APPROVAL_STATUS_MAP[approvalStatus] || APPROVAL_STATUS_MAP.none;
  
  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex-grow container mx-auto px-4 py-6">
        {/* 제목 및 버튼 영역 */}
        <div className="mb-6">
          <div className="flex items-center mb-4">
            <Link href="/order-history">
              <Button variant="outline" className="mr-4">
                <ArrowLeft className="mr-2 h-4 w-4" />
                발주 내역으로
              </Button>
            </Link>
            <h1 className="text-2xl font-semibold whitespace-nowrap">발주서 상세</h1>
            <span className={`ml-3 px-2.5 py-1 rounded-full text-xs font-medium ${statusInfo.colorClass}`}>
              {statusInfo.label}
            </span>
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(true)}>
              <Trash2 className="mr-2 h-4 w-4" />
              삭제
            </Button>
            <Button variant="outline" onClick={() => setIsEmailModalOpen(true)}>
              <Mail className="mr-2 h-4 w-4" />
              이메일 발송
            </Button>
            <Button variant="outline" onClick={handlePreviewClick}>
              <FileText className="mr-2 h-4 w-4" />
              PDF 미리보기
            </Button>
            <Button onClick={handleDownloadClick}>
              <Download className="mr-2 h-4 w-4" />
              PDF 다운로드
            </Button>
            {/* 결재 요청/취소 버튼 */}
            {approvalStatus === "none" ? (
              <Button variant="outline" className="border-primary text-primary hover:bg-primary/10" onClick={() => { setDrafterName((order as any).orderManager || ''); setIsApprovalDialogOpen(true); }}>
                <Stamp className="mr-2 h-4 w-4" />
                결재 요청
              </Button>
            ) : approvalStatus === "pending" ? (
              <Button variant="outline" className="text-muted-foreground" onClick={() => setIsCancelApprovalDialogOpen(true)}>
                결재 취소
              </Button>
            ) : null}
          </div>
        </div>

        {/* 전자결재 현황 카드 */}
        {approvalStatus !== "none" && approvals.length > 0 && (
          <Card className={`mb-6 ${
            approvalStatus === "approved" ? "border-green-400" :
            approvalStatus === "rejected" ? "border-red-400" : "border-yellow-400"
          }`}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Stamp className="h-4 w-4" />
                전자결재 현황
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-start gap-2 flex-wrap">
                {approvals.map((approval, idx) => {
                  const isPending = approval.status === "pending";
                  const isApproved = approval.status === "approved";
                  const isRejected = approval.status === "rejected";
                  const isWaiting = approval.status === "waiting";
                  return (
                    <div key={approval.id} className="flex items-center">
                      <div className={`relative flex flex-col items-center border-2 rounded-lg px-4 py-3 min-w-[90px] text-center ${
                        isApproved ? "border-green-400 bg-green-50 dark:bg-green-950" :
                        isRejected ? "border-red-400 bg-red-50 dark:bg-red-950" :
                        isPending ? "border-primary bg-primary/5 shadow-sm" :
                        "border-dashed border-gray-300 bg-gray-50 dark:bg-gray-900"
                      }`}>
                        {isApproved && (
                          <CheckCircle2 className="absolute -top-2.5 -right-2.5 h-5 w-5 text-green-500 bg-white dark:bg-background rounded-full" />
                        )}
                        {isRejected && (
                          <XCircle className="absolute -top-2.5 -right-2.5 h-5 w-5 text-red-500 bg-white dark:bg-background rounded-full" />
                        )}
                        {isPending && (
                          <Clock className="absolute -top-2.5 -right-2.5 h-5 w-5 text-yellow-500 bg-white dark:bg-background rounded-full animate-pulse" />
                        )}
                        <div className={`text-xs font-bold mb-1 ${
                          isApproved ? "text-green-700 dark:text-green-300" :
                          isRejected ? "text-red-700 dark:text-red-300" :
                          isPending ? "text-primary" : "text-muted-foreground"
                        }`}>
                          {ROLE_LABELS[approval.role]}
                        </div>
                        <div className="text-sm font-medium">
                          {approval.approverName || "미지정"}
                        </div>
                        {isApproved && approval.approvedAt && (
                          <div className="text-xs text-muted-foreground mt-1">
                            {new Date(approval.approvedAt).toLocaleDateString("ko-KR")}
                          </div>
                        )}
                        {isRejected && (
                          <div className="text-xs text-red-600 mt-1">반려</div>
                        )}
                        {isPending && (
                          <div className="text-xs text-primary mt-1">대기 중</div>
                        )}
                        {isWaiting && (
                          <div className="text-xs text-muted-foreground mt-1">-</div>
                        )}
                        {approval.comment && (
                          <div className="text-xs text-muted-foreground mt-1 max-w-[100px] truncate" title={approval.comment}>
                            "{approval.comment}"
                          </div>
                        )}
                      </div>
                      {idx < approvals.length - 1 && (
                        <div className={`mx-2 flex items-center`}>
                          <div className={`h-0.5 w-6 ${isApproved ? "bg-green-400" : "bg-border"}`} />
                          <SendHorizonal className={`h-3 w-3 ${isApproved ? "text-green-400" : "text-muted-foreground"}`} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {approvalStatus === "approved" && (
                <div className="mt-4 flex items-center gap-2 text-green-700 dark:text-green-300 text-sm font-medium">
                  <CheckCircle2 className="h-4 w-4" />
                  모든 결재 단계가 완료되었습니다.
                </div>
              )}
              {approvalStatus === "rejected" && (
                <div className="mt-4 flex items-center gap-2 text-red-700 dark:text-red-300 text-sm font-medium">
                  <XCircle className="h-4 w-4" />
                  결재가 반려되었습니다.
                </div>
              )}
            </CardContent>
          </Card>
        )}
        
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg">발주 정보</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">발주번호</p>
                <p className="font-medium">PO-{order.orderDate.replace(/-/g, '')}-{String(order.id).padStart(4, '0')}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">발주일자</p>
                <p className="font-medium">{order.orderDate}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">현장명</p>
                <p className="font-medium">{order.siteName}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">현장 담당자</p>
                <p className="font-medium">{order.manager}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">발주자 담당자</p>
                <p className="font-medium">{order.orderManager || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">연락처</p>
                <p className="font-medium">{order.phone}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">공급업체</p>
                <p className="font-medium">{order.company}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">이메일</p>
                <p className="font-medium">{order.email}</p>
              </div>
              <div className="md:col-span-2">
                <p className="text-sm text-muted-foreground">비고</p>
                <p className="font-medium">{order.remarks || '-'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">자재 목록</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="py-2 text-left font-medium text-sm text-gray-500">No.</th>
                    <th className="py-2 text-left font-medium text-sm text-gray-500">품명</th>
                    <th className="py-2 text-left font-medium text-sm text-gray-500">규격</th>
                    <th className="py-2 text-left font-medium text-sm text-gray-500">단위</th>
                    <th className="py-2 text-right font-medium text-sm text-gray-500">수량</th>
                    <th className="py-2 text-right font-medium text-sm text-gray-500">단가</th>
                    <th className="py-2 text-right font-medium text-sm text-gray-500">금액</th>
                  </tr>
                </thead>
                <tbody>
                  {(order.materials as MaterialItem[]).map((material, index) => (
                    <tr key={material.id} className="border-b">
                      <td className="py-3">{index + 1}</td>
                      <td className="py-3">{material.name}</td>
                      <td className="py-3">{material.spec}</td>
                      <td className="py-3">개</td>
                      <td className="py-3 text-right">{material.quantity.toLocaleString()}</td>
                      <td className="py-3 text-right">{material.price.toLocaleString()}</td>
                      <td className="py-3 text-right">{material.total.toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr className="bg-gray-50 dark:bg-gray-900">
                    <td colSpan={6} className="py-3 text-right font-medium">총액</td>
                    <td className="py-3 text-right font-bold">{order.totalAmount.toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </main>
      
      {/* 이메일 발송 모달 */}
      <EmailModal 
        isOpen={isEmailModalOpen} 
        onClose={() => setIsEmailModalOpen(false)} 
        orderId={orderId}
        recipientEmail={order.email}
        siteName={order.siteName}
        orderDate={order.orderDate}
        order={order}
      />
      
      {/* 삭제 확인 다이얼로그 */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>발주서 삭제</DialogTitle>
            <DialogDescription>
              선택한 발주서를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>취소</Button>
            <Button variant="destructive" onClick={handleConfirmDelete}>삭제</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 결재 요청 확인 다이얼로그 */}
      <Dialog open={isApprovalDialogOpen} onOpenChange={(open) => { setIsApprovalDialogOpen(open); if (!open) setDrafterName(''); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>전자결재 요청</DialogTitle>
            <DialogDescription>
              기안자 이름을 입력하면 기안이 자동 완료되고 검토 → 승인 단계로 결재가 진행됩니다.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="drafter-name">기안자 이름 <span className="text-destructive">*</span></Label>
              <Input
                id="drafter-name"
                placeholder="이름을 입력하세요"
                value={drafterName}
                onChange={e => setDrafterName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && drafterName.trim()) requestApprovalMutation.mutate(); }}
              />
              {(order as any).orderManager && (
                <p className="text-xs text-muted-foreground">발주담당자({(order as any).orderManager})가 자동 입력되었습니다. 필요 시 수정 가능합니다.</p>
              )}
            </div>
            <div className="text-xs text-muted-foreground bg-muted rounded-md p-3">
              기안 완료 후 검토자 → 승인자 순서로 전자결재 포털에서 결재가 진행됩니다.
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsApprovalDialogOpen(false); setDrafterName(''); }}>취소</Button>
            <Button
              onClick={() => requestApprovalMutation.mutate()}
              disabled={requestApprovalMutation.isPending || !drafterName.trim()}
            >
              <Stamp className="mr-2 h-4 w-4" />
              {requestApprovalMutation.isPending ? "처리 중..." : "기안 및 결재 요청"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 결재 취소 확인 다이얼로그 */}
      <Dialog open={isCancelApprovalDialogOpen} onOpenChange={setIsCancelApprovalDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>결재 취소</DialogTitle>
            <DialogDescription>
              진행 중인 결재를 취소하시겠습니까? 기존 결재 이력이 모두 삭제됩니다.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCancelApprovalDialogOpen(false)}>취소</Button>
            <Button
              variant="destructive"
              onClick={() => cancelApprovalMutation.mutate()}
              disabled={cancelApprovalMutation.isPending}
            >
              {cancelApprovalMutation.isPending ? "처리 중..." : "결재 취소"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

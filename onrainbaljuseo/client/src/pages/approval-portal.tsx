import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, LogIn, LogOut, FileText, Clock, Link as LinkIcon } from "lucide-react";
import { Link } from "wouter";
import { Order, OrderApproval } from "@shared/schema";

type Approver = {
  id: number;
  name: string;
  position?: string;
  role: "drafter" | "reviewer" | "approver";
  username: string;
};

const ROLE_LABELS: Record<string, string> = {
  drafter: "기안",
  reviewer: "검토",
  approver: "승인",
};

const STATUS_MAP: Record<string, { label: string; color: string; icon: any }> = {
  pending: { label: "결재 대기", color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200", icon: Clock },
  approved: { label: "승인", color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200", icon: CheckCircle2 },
  rejected: { label: "반려", color: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200", icon: XCircle },
  waiting: { label: "대기 중", color: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300", icon: Clock },
};

type OrderWithApprovals = Order & { approvals: OrderApproval[] };

export default function ApprovalPortal() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [loggedIn, setLoggedIn] = useState<Approver | null>(() => {
    try {
      const saved = sessionStorage.getItem("approver_session");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [actionDialog, setActionDialog] = useState<{
    approvalId: number;
    orderId: number;
    action: "approved" | "rejected";
    orderName: string;
  } | null>(null);
  const [comment, setComment] = useState("");

  // 발주서 목록 조회
  const { data: orders = [] } = useQuery<Order[]>({
    queryKey: ["/api/orders"],
    enabled: !!loggedIn,
  });

  // 각 발주서의 결재 이력 조회 - 결재 진행 중인 것만 로드
  const pendingOrders = orders.filter(o => o.approvalStatus === "pending" || o.approvalStatus === "approved" || o.approvalStatus === "rejected");

  // 로그인 처리
  const handleLogin = async () => {
    setLoginError("");
    if (!username || !password) {
      setLoginError("아이디와 비밀번호를 입력해주세요.");
      return;
    }
    try {
      const res = await apiRequest("POST", "/api/approvers/login", { username, password });
      const data = await res.json();
      setLoggedIn(data);
      sessionStorage.setItem("approver_session", JSON.stringify(data));
      setUsername("");
      setPassword("");
    } catch (err: any) {
      setLoginError("아이디 또는 비밀번호가 일치하지 않습니다.");
    }
  };

  const handleLogout = () => {
    setLoggedIn(null);
    sessionStorage.removeItem("approver_session");
  };

  // 결재 처리
  const approveMutation = useMutation({
    mutationFn: ({ approvalId, status, comment }: { approvalId: number; status: string; comment: string }) =>
      apiRequest("PUT", `/api/order-approvals/${approvalId}`, {
        status,
        comment,
        approverId: loggedIn?.id,
      }).then(r => r.json()),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: [`/api/order-approvals/${actionDialog?.orderId}`] });
      toast({
        title: vars.status === "approved" ? "승인 완료" : "반려 완료",
        description: vars.status === "approved" ? "결재를 승인했습니다." : "결재를 반려했습니다.",
      });
      setActionDialog(null);
      setComment("");
    },
    onError: () => {
      toast({ title: "오류", description: "결재 처리 중 오류가 발생했습니다.", variant: "destructive" });
    },
  });

  const handleAction = () => {
    if (!actionDialog) return;
    approveMutation.mutate({ approvalId: actionDialog.approvalId, status: actionDialog.action, comment });
  };

  if (!loggedIn) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4">
        <Card className="w-full max-w-sm">
          <CardHeader className="text-center">
            <div className="mx-auto bg-primary/10 rounded-full p-3 w-14 h-14 flex items-center justify-center mb-2">
              <LogIn className="h-7 w-7 text-primary" />
            </div>
            <CardTitle>전자결재 로그인</CardTitle>
            <p className="text-sm text-muted-foreground">결재 담당자 아이디로 로그인하세요</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {loginError && (
              <div className="bg-destructive/10 text-destructive text-sm px-3 py-2 rounded-md">{loginError}</div>
            )}
            <div>
              <Label>아이디</Label>
              <Input
                placeholder="아이디"
                value={username}
                onChange={e => setUsername(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleLogin()}
              />
            </div>
            <div>
              <Label>비밀번호</Label>
              <Input
                type="password"
                placeholder="비밀번호"
                value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleLogin()}
              />
            </div>
            <Button className="w-full" onClick={handleLogin}>
              <LogIn className="mr-2 h-4 w-4" />
              로그인
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-5xl">
      {/* 헤더 */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">전자결재 포털</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {loggedIn.name} ({ROLE_LABELS[loggedIn.role]}) 님으로 로그인 중
          </p>
        </div>
        <Button variant="outline" onClick={handleLogout}>
          <LogOut className="mr-2 h-4 w-4" />
          로그아웃
        </Button>
      </div>

      {/* 내 역할 */}
      <Card className="mb-6 border-primary/30 bg-primary/5">
        <CardContent className="pt-4 pb-4 flex items-center gap-4">
          <div className={`flex items-center justify-center w-12 h-12 rounded-full text-white font-bold text-lg ${
            loggedIn.role === "drafter" ? "bg-blue-500" :
            loggedIn.role === "reviewer" ? "bg-yellow-500" : "bg-green-500"
          }`}>
            {loggedIn.role === "drafter" ? "기" : loggedIn.role === "reviewer" ? "검" : "승"}
          </div>
          <div>
            <p className="font-semibold">{loggedIn.name} {loggedIn.position ? `(${loggedIn.position})` : ""}</p>
            <p className="text-sm text-muted-foreground">
              역할: <strong>{ROLE_LABELS[loggedIn.role]}</strong> 담당자 |
              아이디: {loggedIn.username}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 내가 처리해야 할 결재 목록 */}
      <PendingApprovalsForMe
        orders={pendingOrders}
        loggedIn={loggedIn}
        onAction={(approvalId, orderId, action, orderName) => {
          setActionDialog({ approvalId, orderId, action, orderName });
          setComment("");
        }}
      />

      {/* 결재 처리 다이얼로그 */}
      <Dialog open={!!actionDialog} onOpenChange={() => { setActionDialog(null); setComment(""); }}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>
              {actionDialog?.action === "approved" ? "결재 승인" : "결재 반려"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground">
              <strong>{actionDialog?.orderName}</strong> 발주서를{" "}
              {actionDialog?.action === "approved" ? "승인" : "반려"}하시겠습니까?
            </p>
            <div>
              <Label>의견 (선택사항)</Label>
              <Textarea
                placeholder="결재 의견을 입력하세요..."
                value={comment}
                onChange={e => setComment(e.target.value)}
                rows={3}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => { setActionDialog(null); setComment(""); }}>취소</Button>
              {actionDialog?.action === "approved" ? (
                <Button
                  className="bg-green-600 hover:bg-green-700"
                  onClick={handleAction}
                  disabled={approveMutation.isPending}
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  {approveMutation.isPending ? "처리 중..." : "승인"}
                </Button>
              ) : (
                <Button
                  variant="destructive"
                  onClick={handleAction}
                  disabled={approveMutation.isPending}
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  {approveMutation.isPending ? "처리 중..." : "반려"}
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PendingApprovalsForMe({
  orders,
  loggedIn,
  onAction,
}: {
  orders: Order[];
  loggedIn: Approver;
  onAction: (approvalId: number, orderId: number, action: "approved" | "rejected", orderName: string) => void;
}) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">결재 대기 목록</h2>
      {orders.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-3" />
            <p className="text-muted-foreground">결재 요청된 발주서가 없습니다.</p>
          </CardContent>
        </Card>
      ) : (
        orders.map(order => (
          <OrderApprovalCard
            key={order.id}
            order={order}
            loggedIn={loggedIn}
            onAction={onAction}
          />
        ))
      )}
    </div>
  );
}

function OrderApprovalCard({
  order,
  loggedIn,
  onAction,
}: {
  order: Order;
  loggedIn: Approver;
  onAction: (approvalId: number, orderId: number, action: "approved" | "rejected", orderName: string) => void;
}) {
  const { data: approvals = [] } = useQuery<OrderApproval[]>({
    queryKey: [`/api/order-approvals/${order.id}`],
    enabled: !!order.id,
  });

  const myStep = approvals.find(a => a.role === loggedIn.role);
  const canAct = myStep?.status === "pending";

  const orderLabel = `${order.siteName || "발주서"} (${order.orderDate})`;

  return (
    <Card className={canAct ? "border-primary/50 shadow-sm" : ""}>
      <CardContent className="pt-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <Link href={`/orders/${order.id}`}>
                <span className="font-semibold text-primary hover:underline cursor-pointer">
                  {order.siteName || "현장명 없음"}
                </span>
              </Link>
              {order.orderNumber && (
                <span className="text-xs text-muted-foreground">[{order.orderNumber}]</span>
              )}
              <ApprovalStatusBadge status={order.approvalStatus || "none"} />
            </div>
            <p className="text-sm text-muted-foreground">
              발주일: {order.orderDate} | 공급업체: {order.email}
            </p>
          </div>
          {canAct && (
            <div className="flex gap-2 shrink-0">
              <Button
                size="sm"
                className="bg-green-600 hover:bg-green-700"
                onClick={() => onAction(myStep!.id, order.id, "approved", orderLabel)}
              >
                <CheckCircle2 className="mr-1 h-4 w-4" />
                승인
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => onAction(myStep!.id, order.id, "rejected", orderLabel)}
              >
                <XCircle className="mr-1 h-4 w-4" />
                반려
              </Button>
            </div>
          )}
        </div>

        {/* 결재 단계 표시 */}
        {approvals.length > 0 && (
          <div className="mt-4 flex items-center gap-1">
            {approvals.map((approval, idx) => {
              const isActive = approval.status === "pending";
              const isDone = approval.status === "approved";
              const isRejected = approval.status === "rejected";
              return (
                <div key={approval.id} className="flex items-center">
                  <div className={`flex flex-col items-center`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
                      isDone ? "bg-green-500 border-green-500 text-white" :
                      isRejected ? "bg-red-500 border-red-500 text-white" :
                      isActive ? "bg-primary border-primary text-white animate-pulse" :
                      "bg-muted border-border text-muted-foreground"
                    }`}>
                      {isDone ? "✓" : isRejected ? "✗" : idx + 1}
                    </div>
                    <span className="text-xs mt-1 text-muted-foreground">{ROLE_LABELS[approval.role]}</span>
                    {approval.approverName && (
                      <span className="text-xs text-muted-foreground">{approval.approverName}</span>
                    )}
                  </div>
                  {idx < approvals.length - 1 && (
                    <div className={`h-0.5 w-8 mx-1 ${isDone ? "bg-green-400" : "bg-border"}`} />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* 내 단계 의견 */}
        {myStep?.comment && (
          <div className="mt-3 bg-muted/50 rounded-md px-3 py-2 text-sm">
            <span className="font-medium">내 의견:</span> {myStep.comment}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ApprovalStatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; color: string }> = {
    none: { label: "결재 없음", color: "bg-gray-100 text-gray-600" },
    pending: { label: "결재 진행 중", color: "bg-yellow-100 text-yellow-800" },
    approved: { label: "최종 승인", color: "bg-green-100 text-green-800" },
    rejected: { label: "반려", color: "bg-red-100 text-red-800" },
  };
  const info = map[status] || map.none;
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${info.color}`}>
      {info.label}
    </span>
  );
}

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, UserCheck, KeyRound } from "lucide-react";

type Approver = {
  id: number;
  name: string;
  position?: string;
  role: "drafter" | "reviewer" | "approver";
  username: string;
  createdAt?: string;
};

const ROLE_LABELS: Record<string, { label: string; color: string }> = {
  drafter: { label: "기안", color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" },
  reviewer: { label: "검토", color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200" },
  approver: { label: "승인", color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" },
};

type FormState = {
  name: string;
  position: string;
  role: string;
  username: string;
  password: string;
};

const emptyForm: FormState = { name: "", position: "", role: "", username: "", password: "" };

export default function ApprovalManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: approvers = [], isLoading } = useQuery<Approver[]>({
    queryKey: ["/api/approvers"],
  });

  const createMutation = useMutation({
    mutationFn: (data: FormState) => apiRequest("POST", "/api/approvers", data).then(r => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/approvers"] });
      toast({ title: "등록 완료", description: "결재자가 등록되었습니다." });
      setDialogOpen(false);
      setForm(emptyForm);
    },
    onError: async (err: any) => {
      const msg = err?.message || "등록 중 오류가 발생했습니다.";
      toast({ title: "오류", description: msg, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<FormState> }) =>
      apiRequest("PUT", `/api/approvers/${id}`, data).then(r => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/approvers"] });
      toast({ title: "수정 완료", description: "결재자 정보가 수정되었습니다." });
      setDialogOpen(false);
      setEditingId(null);
      setForm(emptyForm);
    },
    onError: async (err: any) => {
      toast({ title: "오류", description: "수정 중 오류가 발생했습니다.", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/approvers/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/approvers"] });
      toast({ title: "삭제 완료", description: "결재자가 삭제되었습니다." });
      setDeleteId(null);
    },
  });

  const handleOpenCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const handleOpenEdit = (approver: Approver) => {
    setEditingId(approver.id);
    setForm({
      name: approver.name,
      position: approver.position || "",
      role: approver.role,
      username: approver.username,
      password: "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!form.name || !form.username || !form.role) {
      toast({ title: "필수 항목 누락", description: "이름, 아이디, 역할은 필수입니다.", variant: "destructive" });
      return;
    }
    if (!editingId && !form.password) {
      toast({ title: "필수 항목 누락", description: "비밀번호는 필수입니다.", variant: "destructive" });
      return;
    }
    if (editingId) {
      const data: Partial<FormState> = { name: form.name, position: form.position, role: form.role, username: form.username };
      if (form.password) data.password = form.password;
      updateMutation.mutate({ id: editingId, data });
    } else {
      createMutation.mutate(form);
    }
  };

  const roleOrder = ["drafter", "reviewer", "approver"];
  const sortedApprovers = [...approvers].sort((a, b) => roleOrder.indexOf(a.role) - roleOrder.indexOf(b.role));

  return (
    <div className="container mx-auto px-4 py-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">결재자 관리</h1>
          <p className="text-muted-foreground text-sm mt-1">전자결재 담당자(기안·검토·승인)를 등록하고 관리합니다.</p>
        </div>
        <Button onClick={handleOpenCreate}>
          <Plus className="mr-2 h-4 w-4" />
          결재자 등록
        </Button>
      </div>

      {/* 역할 안내 */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { role: "drafter", icon: "1", title: "기안", desc: "발주서를 기안하는 담당자" },
          { role: "reviewer", icon: "2", title: "검토", desc: "기안 내용을 검토하는 담당자" },
          { role: "approver", icon: "3", title: "승인", desc: "최종 승인 권한을 가진 담당자" },
        ].map(item => (
          <Card key={item.role} className="text-center">
            <CardContent className="pt-4 pb-4">
              <div className={`inline-flex items-center justify-center w-10 h-10 rounded-full text-white font-bold mb-2 ${
                item.role === "drafter" ? "bg-blue-500" : item.role === "reviewer" ? "bg-yellow-500" : "bg-green-500"
              }`}>
                {item.icon}
              </div>
              <p className="font-semibold">{item.title}</p>
              <p className="text-xs text-muted-foreground mt-1">{item.desc}</p>
              <Badge className={`mt-2 ${ROLE_LABELS[item.role].color}`}>
                {approvers.filter(a => a.role === item.role).length > 0
                  ? approvers.filter(a => a.role === item.role).map(a => a.name).join(", ")
                  : "미등록"}
              </Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">등록된 결재자 목록</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">불러오는 중...</div>
          ) : sortedApprovers.length === 0 ? (
            <div className="text-center py-12">
              <UserCheck className="mx-auto h-12 w-12 text-muted-foreground mb-3" />
              <p className="text-muted-foreground">등록된 결재자가 없습니다.</p>
              <p className="text-sm text-muted-foreground mt-1">위의 '결재자 등록' 버튼을 클릭해 추가하세요.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>역할</TableHead>
                  <TableHead>이름</TableHead>
                  <TableHead>직급</TableHead>
                  <TableHead>아이디</TableHead>
                  <TableHead className="text-right">관리</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedApprovers.map(approver => (
                  <TableRow key={approver.id}>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${ROLE_LABELS[approver.role]?.color}`}>
                        {ROLE_LABELS[approver.role]?.label}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium">{approver.name}</TableCell>
                    <TableCell>{approver.position || "-"}</TableCell>
                    <TableCell className="font-mono text-sm">{approver.username}</TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button size="sm" variant="outline" onClick={() => handleOpenEdit(approver)}>
                        <Pencil className="h-3 w-3" />
                      </Button>
                      <Button size="sm" variant="outline" className="text-destructive" onClick={() => setDeleteId(approver.id)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 등록/수정 다이얼로그 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>{editingId ? "결재자 수정" : "결재자 등록"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>이름 *</Label>
                <Input
                  placeholder="홍길동"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div>
                <Label>직급</Label>
                <Input
                  placeholder="과장"
                  value={form.position}
                  onChange={e => setForm(f => ({ ...f, position: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <Label>역할 *</Label>
              <Select value={form.role} onValueChange={v => setForm(f => ({ ...f, role: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="역할 선택" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="drafter">기안 (1단계)</SelectItem>
                  <SelectItem value="reviewer">검토 (2단계)</SelectItem>
                  <SelectItem value="approver">승인 (3단계)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>아이디 *</Label>
              <Input
                placeholder="로그인 아이디"
                value={form.username}
                onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
              />
            </div>
            <div>
              <Label>{editingId ? "새 비밀번호 (변경 시에만 입력)" : "비밀번호 *"}</Label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="password"
                  placeholder="비밀번호"
                  className="pl-9"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>취소</Button>
              <Button
                onClick={handleSubmit}
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {createMutation.isPending || updateMutation.isPending ? "처리 중..." : editingId ? "수정" : "등록"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 삭제 확인 다이얼로그 */}
      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent className="sm:max-w-[360px]">
          <DialogHeader>
            <DialogTitle>결재자 삭제</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">이 결재자를 삭제하시겠습니까? 삭제 후 복원이 불가합니다.</p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDeleteId(null)}>취소</Button>
            <Button
              variant="destructive"
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
              disabled={deleteMutation.isPending}
            >
              삭제
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

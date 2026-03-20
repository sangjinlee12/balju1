import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PlusCircle, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { StaffMemberForm } from "./StaffMemberForm";

export function StaffMemberList() {
  const [open, setOpen] = useState(false);
  const [editStaffId, setEditStaffId] = useState<number | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [staffToDelete, setStaffToDelete] = useState<number | null>(null);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // 발주담당자 목록 조회
  const { data: staffMembers, isLoading } = useQuery({
    queryKey: ['/api/staff-members'],
    queryFn: () => apiRequest('GET', '/api/staff-members').then(res => res.json()),
  });
  
  // 발주담당자 삭제
  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest('DELETE', `/api/staff-members/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff-members'] });
      toast({
        title: "삭제 완료",
        description: "발주담당자가 삭제되었습니다.",
      });
      setDeleteDialogOpen(false);
    },
    onError: (error) => {
      console.error("발주담당자 삭제 오류:", error);
      toast({
        title: "오류",
        description: "발주담당자 삭제 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });
  
  // 삭제 버튼 클릭 핸들러
  const handleDeleteClick = (id: number) => {
    setStaffToDelete(id);
    setDeleteDialogOpen(true);
  };
  
  // 삭제 확인
  const confirmDelete = () => {
    if (staffToDelete !== null) {
      deleteMutation.mutate(staffToDelete);
    }
  };
  
  // 발주담당자 등록/수정 폼 열기
  const openForm = (id?: number) => {
    setEditStaffId(id || null);
    setOpen(true);
  };
  
  // 폼 닫기
  const handleFormClose = () => {
    setOpen(false);
    setEditStaffId(null);
  };
  
  return (
    <Card className="w-full">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>발주담당자 관리</CardTitle>
        <Button onClick={() => openForm()} className="ml-auto">
          <PlusCircle className="mr-2 h-4 w-4" />
          담당자 추가
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center items-center py-8">로딩 중...</div>
        ) : staffMembers && staffMembers.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>이름</TableHead>
                <TableHead>직급</TableHead>
                <TableHead>부서</TableHead>
                <TableHead>연락처</TableHead>
                <TableHead>이메일</TableHead>
                <TableHead className="text-right">관리</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staffMembers.map((staff: any) => (
                <TableRow key={staff.id}>
                  <TableCell className="font-medium">{staff.name}</TableCell>
                  <TableCell>{staff.position}</TableCell>
                  <TableCell>{staff.department}</TableCell>
                  <TableCell>{staff.phone}</TableCell>
                  <TableCell>{staff.email}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openForm(staff.id)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteClick(staff.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="flex justify-center items-center py-8 text-muted-foreground">
            등록된 발주담당자가 없습니다. 담당자를 추가해주세요.
          </div>
        )}
      </CardContent>
      
      {/* 발주담당자 등록/수정 폼 */}
      <StaffMemberForm
        open={open}
        onOpenChange={setOpen}
        staffId={editStaffId}
        onClose={handleFormClose}
      />
      
      {/* 삭제 확인 대화상자 */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>정말 삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              이 작업은 되돌릴 수 없습니다. 발주담당자 정보가 영구적으로 삭제됩니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>삭제</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
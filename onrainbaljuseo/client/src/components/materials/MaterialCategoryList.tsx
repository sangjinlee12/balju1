import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle 
} from "@/components/ui/alert-dialog";
import { MaterialCategory } from "@shared/schema";
import { Edit, MoreHorizontal, Trash, X, CheckSquare, Trash2 } from "lucide-react";
import { useState } from "react";
import { apiRequest, queryClient } from "../../lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface MaterialCategoryListProps {
  categories: MaterialCategory[];
  onEdit: (category: MaterialCategory) => void;
  onDeleteSuccess: () => void;
}

export function MaterialCategoryList({ 
  categories, 
  onEdit,
  onDeleteSuccess 
}: MaterialCategoryListProps) {
  const { toast } = useToast();
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isMultipleDeleteDialogOpen, setIsMultipleDeleteDialogOpen] = useState(false);
  const [isDeleteAllDialogOpen, setIsDeleteAllDialogOpen] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
  const [selectionMode, setSelectionMode] = useState(false);

  // 삭제 확인 모달 열기
  const handleOpenDelete = (id: number) => {
    setDeletingId(id);
    setIsDeleteDialogOpen(true);
  };

  // 삭제 확인 모달 닫기
  const handleCloseDelete = () => {
    setIsDeleteDialogOpen(false);
    setDeletingId(null);
  };

  // 자재 카테고리 삭제 처리
  const handleDelete = async () => {
    if (!deletingId) return;
    
    try {
      await apiRequest('DELETE', `/api/material-categories/${deletingId}`);
      toast({
        title: "삭제 완료",
        description: "자재 카테고리가 성공적으로 삭제되었습니다."
      });
      queryClient.invalidateQueries({ queryKey: ['/api/material-categories'] });
      onDeleteSuccess();
    } catch (error) {
      toast({
        title: "삭제 실패",
        description: "자재 카테고리를 삭제하는 중 오류가 발생했습니다.",
        variant: "destructive"
      });
    } finally {
      handleCloseDelete();
    }
  };

  // 다중 선택 모드 토글
  const toggleSelectionMode = () => {
    setSelectionMode(!selectionMode);
    setSelectedCategories([]);
  };

  // 카테고리 선택/취소
  const toggleCategorySelection = (id: number) => {
    setSelectedCategories(prev => {
      if (prev.includes(id)) {
        return prev.filter(item => item !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  // 전체 선택/취소
  const toggleSelectAll = () => {
    if (selectedCategories.length === categories.length) {
      setSelectedCategories([]);
    } else {
      setSelectedCategories(categories.map(c => c.id));
    }
  };

  // 선택한 항목 삭제
  const handleDeleteSelected = async () => {
    if (selectedCategories.length === 0) {
      toast({
        title: "선택된 항목 없음",
        description: "삭제할 자재 카테고리를 선택해주세요.",
        variant: "destructive"
      });
      return;
    }

    try {
      const response = await apiRequest('POST', '/api/material-categories/delete-multiple', {
        ids: selectedCategories
      });
      
      const result = await response.json();
      
      toast({
        title: "삭제 완료",
        description: `${result.success}개의 자재 카테고리가 삭제되었습니다.`
      });
      
      queryClient.invalidateQueries({ queryKey: ['/api/material-categories'] });
      onDeleteSuccess();
      setSelectedCategories([]);
      setSelectionMode(false);
      setIsMultipleDeleteDialogOpen(false);
    } catch (error) {
      toast({
        title: "삭제 실패",
        description: "자재 카테고리를 삭제하는 중 오류가 발생했습니다.",
        variant: "destructive"
      });
    }
  };

  // 전체 삭제
  const handleDeleteAll = async () => {
    try {
      await apiRequest('DELETE', '/api/material-categories');
      toast({
        title: "전체 삭제 완료",
        description: "모든 자재 카테고리가 삭제되었습니다."
      });
      queryClient.invalidateQueries({ queryKey: ['/api/material-categories'] });
      onDeleteSuccess();
      setSelectedCategories([]);
      setIsDeleteAllDialogOpen(false);
    } catch (error) {
      toast({
        title: "전체 삭제 실패",
        description: "자재 카테고리를 삭제하는 중 오류가 발생했습니다.",
        variant: "destructive"
      });
    }
  };

  // 날짜 포맷 함수
  const formatDate = (dateStr: string | Date | null) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <>
      {/* 선택 모드 컨트롤 */}
      {categories.length > 0 && (
        <div className="flex justify-between items-center mb-4">
          {selectionMode ? (
            <div className="flex items-center space-x-4">
              <Button 
                variant="outline" 
                size="sm"
                onClick={toggleSelectAll}
              >
                <CheckSquare className="h-4 w-4 mr-2" />
                {selectedCategories.length === categories.length ? "전체 선택 해제" : "전체 선택"}
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setSelectedCategories([])}
                disabled={selectedCategories.length === 0}
              >
                <X className="h-4 w-4 mr-2" />
                선택 해제
              </Button>
              <Button 
                variant="destructive" 
                size="sm"
                onClick={() => setIsMultipleDeleteDialogOpen(true)}
                disabled={selectedCategories.length === 0}
              >
                <Trash className="h-4 w-4 mr-2" />
                선택 항목 삭제 ({selectedCategories.length})
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={toggleSelectionMode}
              >
                <X className="h-4 w-4 mr-2" />
                선택 모드 종료
              </Button>
            </div>
          ) : (
            <div className="flex items-center space-x-4">
              <Button 
                variant="outline" 
                size="sm"
                onClick={toggleSelectionMode}
              >
                <CheckSquare className="h-4 w-4 mr-2" />
                항목 선택 모드
              </Button>
              <Button 
                variant="destructive" 
                size="sm"
                onClick={() => setIsDeleteAllDialogOpen(true)}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                전체 삭제
              </Button>
            </div>
          )}
        </div>
      )}

      {/* 테이블 */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {selectionMode && (
                <TableHead className="w-[50px]">선택</TableHead>
              )}
              <TableHead className="w-[80px]">번호</TableHead>
              <TableHead>자재명</TableHead>
              <TableHead>규격</TableHead>
              <TableHead className="w-[100px]">단위</TableHead>
              <TableHead className="w-[180px]">생성일</TableHead>
              <TableHead className="w-[100px] text-right">작업</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={selectionMode ? 7 : 6} className="text-center py-10 text-gray-500">
                  등록된 자재 카테고리가 없습니다.
                </TableCell>
              </TableRow>
            ) : (
              categories.map((category, index) => (
                <TableRow key={category.id}>
                  {selectionMode && (
                    <TableCell className="text-center">
                      <Checkbox
                        checked={selectedCategories.includes(category.id)}
                        onCheckedChange={() => toggleCategorySelection(category.id)}
                        aria-label={`자재 카테고리 '${category.name}' 선택`}
                      />
                    </TableCell>
                  )}
                  <TableCell className="font-medium">{index + 1}</TableCell>
                  <TableCell>{category.name}</TableCell>
                  <TableCell>{category.specification || '-'}</TableCell>
                  <TableCell>{category.unit || '-'}</TableCell>
                  <TableCell>{formatDate(category.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">메뉴 열기</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onEdit(category)}>
                          <Edit className="mr-2 h-4 w-4" />
                          수정
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => handleOpenDelete(category.id)}
                          className="text-red-600"
                        >
                          <Trash className="mr-2 h-4 w-4" />
                          삭제
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* 단일 삭제 확인 모달 */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>자재 카테고리 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              정말로 이 자재 카테고리를 삭제하시겠습니까?
              이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCloseDelete}>취소</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 다중 삭제 확인 모달 */}
      <AlertDialog 
        open={isMultipleDeleteDialogOpen} 
        onOpenChange={setIsMultipleDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>선택한 항목 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              선택한 {selectedCategories.length}개의 자재 카테고리를 삭제하시겠습니까?
              이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsMultipleDeleteDialogOpen(false)}>
              취소
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteSelected}
              className="bg-red-600 hover:bg-red-700"
            >
              {selectedCategories.length}개 항목 삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 전체 삭제 확인 모달 */}
      <AlertDialog 
        open={isDeleteAllDialogOpen} 
        onOpenChange={setIsDeleteAllDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>전체 자재 카테고리 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              모든 자재 카테고리({categories.length}개)를 삭제하시겠습니까?
              이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsDeleteAllDialogOpen(false)}>
              취소
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteAll}
              className="bg-red-600 hover:bg-red-700"
            >
              전체 삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
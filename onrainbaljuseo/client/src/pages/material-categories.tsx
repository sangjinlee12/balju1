import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Plus, Upload, FileSpreadsheet, AlertCircle, Layers, Database, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { MaterialCategory } from '@shared/schema';
import { MaterialCategoryList } from '../components/materials/MaterialCategoryList';
import { MaterialCategoryForm } from '../components/materials/MaterialCategoryForm';
import { queryClient, apiRequest } from '../lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useDebounce } from '../hooks/use-debounce';
// Header와 Footer는 App.tsx에서 전역으로 관리
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function MaterialCategories() {
  const { toast } = useToast();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editCategory, setEditCategory] = useState<MaterialCategory | null>(null);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadResult, setUploadResult] = useState<{ success: number; failed: number; } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // 페이지네이션 상태
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  
  // 자재 카테고리 목록 조회 (페이지네이션 및 검색 적용)
  const { 
    data: paginatedData, 
    isLoading, 
    isError 
  } = useQuery({
    queryKey: ['/api/material-categories/paginated', page, limit, debouncedSearchTerm],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', limit.toString());
      if (debouncedSearchTerm) {
        params.append('search', debouncedSearchTerm);
      }
      
      const response = await fetch(`/api/material-categories/paginated?${params.toString()}`);
      if (!response.ok) {
        throw new Error('자재 카테고리를 불러오는데 실패했습니다.');
      }
      return await response.json();
    }
  });
  
  // 기존 전체 자재 카테고리 목록 (전체 개수 표시용)
  const { data: categories } = useQuery<MaterialCategory[]>({
    queryKey: ['/api/material-categories'],
  });
  
  // 엑셀 파일 업로드 mutation
  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await apiRequest('POST', '/api/material-categories/upload', null, {
        body: formData,
        headers: {}  // FormData를 사용할 때는 Content-Type 헤더를 설정하지 않음
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || '파일 업로드 중 오류가 발생했습니다.');
      }
      
      return await response.json();
    },
    onSuccess: (data) => {
      setUploadStatus('success');
      setUploadResult({
        success: data.successCount || 0,
        failed: data.failedCount || 0
      });
      queryClient.invalidateQueries({ queryKey: ['/api/material-categories'] });
    },
    onError: (error: Error) => {
      setUploadStatus('error');
      setUploadError(error.message);
    }
  });

  // 자재 카테고리 생성 또는 수정 모달 오픈
  const handleAddCategory = () => {
    setEditCategory(null);
    setIsFormOpen(true);
  };

  // 자재 카테고리 수정 모달 오픈
  const handleEditCategory = (category: MaterialCategory) => {
    setEditCategory(category);
    setIsFormOpen(true);
  };

  // 폼 닫기
  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditCategory(null);
  };

  // 폼 제출 후 성공 처리
  const handleSuccess = () => {
    setIsFormOpen(false);
    setEditCategory(null);
    // 자재 카테고리 목록 갱신
    queryClient.invalidateQueries({ queryKey: ['/api/material-categories'] });
    toast({
      title: '완료',
      description: '자재 카테고리가 성공적으로 저장되었습니다.',
    });
  };

  // 카테고리 삭제 성공 처리
  const handleDeleteSuccess = () => {
    // 자재 카테고리 목록 갱신
    queryClient.invalidateQueries({ queryKey: ['/api/material-categories'] });
    toast({
      title: '삭제 완료',
      description: '자재 카테고리가 삭제되었습니다.',
    });
  };
  
  // 엑셀 파일 업로드 다이얼로그 열기
  const openUploadDialog = () => {
    setIsUploadDialogOpen(true);
    setUploadStatus('idle');
    setUploadError(null);
    setUploadResult(null);
  };
  
  // 엑셀 파일 업로드 다이얼로그 닫기
  const closeUploadDialog = () => {
    setIsUploadDialogOpen(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  // 파일 선택 핸들러
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadStatus('idle');
    setUploadError(null);
    setUploadResult(null);
  };
  
  // 파일 업로드 핸들러
  const handleFileUpload = async () => {
    if (!fileInputRef.current?.files?.[0]) {
      toast({
        title: '파일 없음',
        description: '업로드할 엑셀 파일을 선택해주세요.',
        variant: 'destructive',
      });
      return;
    }
    
    const file = fileInputRef.current.files[0];
    
    // 파일 확장자 확인
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (extension !== 'xlsx' && extension !== 'xls') {
      toast({
        title: '파일 형식 오류',
        description: 'Excel 파일(.xlsx 또는 .xls)만 업로드 가능합니다.',
        variant: 'destructive',
      });
      return;
    }
    
    setUploadStatus('loading');
    
    const formData = new FormData();
    formData.append('file', file);
    
    try {
      await uploadMutation.mutateAsync(formData);
    } catch (error) {
      console.error('파일 업로드 오류:', error);
    }
  };

  return (
    <div>
      <main className="page-container">
        <div className="mb-8">
          <h1 className="section-title">자재 카테고리 관리</h1>
          <p className="text-muted-foreground max-w-2xl">자재명과 규격을 관리하고 엑셀 파일을 통해 일괄 등록할 수 있습니다.</p>
        </div>

        {/* 툴바 */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div className="flex flex-col md:flex-row gap-3">
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4 flex items-center">
                <Layers className="h-5 w-5 text-primary mr-2" />
                <div>
                  <p className="text-xs text-muted-foreground">총 카테고리</p>
                  <p className="text-lg font-semibold">{categories?.length || 0}개</p>
                </div>
              </CardContent>
            </Card>
          </div>
          
          <div className="flex flex-wrap gap-3">
            <div className="relative">
              <Input 
                placeholder="자재명 또는 규격 검색..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-[200px]"
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            </div>
            
            <Button variant="outline" onClick={openUploadDialog} className="shadow-sm">
              <FileSpreadsheet className="mr-2 h-4 w-4" /> 엑셀 대량 등록
            </Button>
            
            <Button onClick={handleAddCategory} className="shadow-sm">
              <Plus className="mr-2 h-4 w-4" /> 새 카테고리 추가
            </Button>
          </div>
        </div>
        
        {/* 자재 카테고리 목록 */}
        <Card className="border shadow-sm">
          <CardHeader className="border-b">
            <CardTitle className="text-lg flex items-center">
              <Database className="h-5 w-5 mr-2 text-primary" />
              자재 카테고리 목록
            </CardTitle>
            <CardDescription>
              등록된 모든 자재명과 규격 목록입니다.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent"></div>
              </div>
            ) : isError ? (
              <div className="text-center py-12 text-red-500">
                <AlertCircle className="h-8 w-8 mx-auto mb-2" />
                <p>카테고리 목록을 불러오는 중 오류가 발생했습니다.</p>
              </div>
            ) : paginatedData?.items && paginatedData.items.length > 0 ? (
              <>
                <MaterialCategoryList 
                  categories={paginatedData.items} 
                  onEdit={handleEditCategory}
                  onDeleteSuccess={handleDeleteSuccess}
                />
                
                {/* 페이지네이션 컨트롤 */}
                {paginatedData.totalPages > 1 && (
                  <div className="flex items-center justify-between border-t px-4 py-3">
                    <div className="text-sm text-muted-foreground">
                      {paginatedData.total}개 중 {((paginatedData.page - 1) * paginatedData.limit) + 1}-
                      {Math.min(paginatedData.page * paginatedData.limit, paginatedData.total)}개 표시
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(Math.max(1, page - 1))}
                        disabled={page <= 1}
                        className="h-8 w-8 p-0"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <div className="text-sm">
                        {paginatedData.page} / {paginatedData.totalPages}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(Math.min(paginatedData.totalPages, page + 1))}
                        disabled={page >= paginatedData.totalPages}
                        className="h-8 w-8 p-0"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12">
                <Database className="h-10 w-10 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-muted-foreground">
                  {searchTerm ? "검색 결과가 없습니다." : "등록된 자재 카테고리가 없습니다."}
                </p>
                {!searchTerm && (
                  <Button onClick={handleAddCategory} className="mt-4">
                    <Plus className="mr-2 h-4 w-4" /> 새 카테고리 추가
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 엑셀 파일 업로드 모달 */}
        {isUploadDialogOpen && (
          <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center">
                  <FileSpreadsheet className="h-5 w-5 mr-2 text-primary" />
                  엑셀 파일로 자재 대량 등록
                </DialogTitle>
                <DialogDescription>
                  Excel 파일(.xlsx 또는 .xls)을 업로드하여 자재 카테고리를 한 번에 등록할 수 있습니다.
                  파일은 '자재명'과 '규격'이라는 컬럼 이름을 가져야 합니다.
                </DialogDescription>
              </DialogHeader>

              <div className="mt-2 mb-4">
                <a 
                  href="/api/material-categories/sample-excel" 
                  download="material_category_sample.xlsx"
                  className="text-primary hover:text-primary/80 text-sm flex items-center"
                >
                  <FileSpreadsheet className="h-4 w-4 mr-1" /> 
                  샘플 엑셀 파일 다운로드
                </a>
              </div>

              {uploadStatus === 'error' && (
                <Alert variant="destructive" className="mb-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>오류 발생</AlertTitle>
                  <AlertDescription>
                    {uploadError || '파일 업로드 중 오류가 발생했습니다.'}
                  </AlertDescription>
                </Alert>
              )}

              {uploadStatus === 'success' && uploadResult && (
                <Alert className="mb-4 bg-green-50 border-green-200">
                  <AlertTitle>업로드 완료</AlertTitle>
                  <AlertDescription>
                    총 {uploadResult.success + uploadResult.failed}개 중 {uploadResult.success}개 항목이 성공적으로 등록되었습니다.
                    {uploadResult.failed > 0 && ` ${uploadResult.failed}개 항목은 오류로 등록되지 않았습니다.`}
                  </AlertDescription>
                </Alert>
              )}

              <div className="mb-4">
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileChange}
                  disabled={uploadStatus === 'loading'}
                  className="input-field"
                />
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={closeUploadDialog}
                  disabled={uploadStatus === 'loading'}
                >
                  취소
                </Button>
                <Button
                  onClick={handleFileUpload}
                  disabled={uploadStatus === 'loading'}
                >
                  {uploadStatus === 'loading' ? (
                    <>
                      <div className="animate-spin mr-2 h-4 w-4 border-2 border-b-transparent border-white rounded-full"></div>
                      업로드 중...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" /> 업로드
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}

        {/* 자재 카테고리 생성/수정 모달 */}
        {isFormOpen && (
          <MaterialCategoryForm 
            category={editCategory}
            isOpen={isFormOpen}
            onClose={handleCloseForm}
            onSuccess={handleSuccess}
          />
        )}
      </main>
    </div>
  );
}
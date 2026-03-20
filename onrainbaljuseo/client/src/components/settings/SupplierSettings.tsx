import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Supplier, supplierValidationSchema } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { 
  Alert,
  AlertDescription, 
  AlertTitle 
} from "@/components/ui/alert";
import { Building, Mail, Phone, Pencil, Trash2, Plus, FileSpreadsheet, Download, Upload, RefreshCw } from "lucide-react";

type SupplierFormValues = z.infer<typeof supplierValidationSchema>;

export default function SupplierSettings() {
  const { toast } = useToast();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [uploadResult, setUploadResult] = useState<{ 
    success: boolean; 
    message: string; 
    successCount?: number; 
    failedCount?: number;
    errors?: string[];
  } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 공급업체 목록 조회
  const { data: suppliers, isLoading } = useQuery<Supplier[]>({
    queryKey: ['/api/suppliers'],
  });

  // 공급업체 추가 form
  const addForm = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierValidationSchema),
    defaultValues: {
      name: "",
      address: "",
      tel: "",
      fax: "",
      contactPerson: "",
      email: "",
    },
  });

  // 공급업체 수정 form
  const editForm = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierValidationSchema),
    defaultValues: {
      name: "",
      address: "",
      tel: "",
      fax: "",
      contactPerson: "",
      email: "",
    },
  });

  // 공급업체 추가 mutation
  const addSupplierMutation = useMutation({
    mutationFn: async (data: SupplierFormValues) => {
      const response = await apiRequest("POST", "/api/suppliers", data);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "공급업체 추가 완료",
        description: "공급업체가 성공적으로 추가되었습니다.",
      });
      setIsAddDialogOpen(false);
      addForm.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/suppliers'] });
    },
    onError: (error) => {
      toast({
        title: "공급업체 추가 실패",
        description: error instanceof Error ? error.message : "공급업체 추가 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  // 공급업체 수정 mutation
  const updateSupplierMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: SupplierFormValues }) => {
      const response = await apiRequest("PUT", `/api/suppliers/${id}`, data);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "공급업체 수정 완료",
        description: "공급업체가 성공적으로 수정되었습니다.",
      });
      setIsEditDialogOpen(false);
      editForm.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/suppliers'] });
    },
    onError: (error) => {
      toast({
        title: "공급업체 수정 실패",
        description: error instanceof Error ? error.message : "공급업체 수정 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  // 공급업체 삭제 mutation
  const deleteSupplierMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("DELETE", `/api/suppliers/${id}`, null);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "공급업체 삭제 완료",
        description: "공급업체가 성공적으로 삭제되었습니다.",
      });
      setIsDeleteDialogOpen(false);
      setSelectedSupplier(null);
      queryClient.invalidateQueries({ queryKey: ['/api/suppliers'] });
    },
    onError: (error) => {
      toast({
        title: "공급업체 삭제 실패",
        description: error instanceof Error ? error.message : "공급업체 삭제 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  // 공급업체 추가 핸들러
  const handleAddSupplier = (data: SupplierFormValues) => {
    addSupplierMutation.mutate(data);
  };

  // 공급업체 수정 핸들러
  const handleEditSupplier = (data: SupplierFormValues) => {
    if (!selectedSupplier) return;
    updateSupplierMutation.mutate({ id: selectedSupplier.id, data });
  };

  // 공급업체 삭제 핸들러
  const handleDeleteSupplier = () => {
    if (!selectedSupplier) return;
    deleteSupplierMutation.mutate(selectedSupplier.id);
  };

  // 공급업체 편집 모달 열기
  const handleOpenEditDialog = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    editForm.reset({
      name: supplier.name || "",
      address: supplier.address || "",
      tel: supplier.tel || "",
      fax: supplier.fax || "",
      contactPerson: supplier.contactPerson || "",
      email: supplier.email || "",
    });
    setIsEditDialogOpen(true);
  };

  // 공급업체 삭제 모달 열기
  const handleOpenDeleteDialog = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setIsDeleteDialogOpen(true);
  };
  
  // 샘플 엑셀 파일 다운로드 핸들러
  const handleDownloadSampleExcel = () => {
    // 파일 다운로드 링크 생성 및 클릭
    const link = document.createElement('a');
    link.href = '/api/suppliers/sample-excel';
    link.download = 'supplier_template.xlsx';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
      title: "샘플 엑셀 파일 다운로드",
      description: "공급업체 등록 샘플 엑셀 파일이 다운로드됩니다.",
    });
  };
  
  // 엑셀 파일 업로드 핸들러
  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) {
      return;
    }
    
    const file = e.target.files[0];
    
    // 엑셀 파일 형식 확인
    if (
      !file.name.endsWith('.xlsx') && 
      !file.name.endsWith('.xls') && 
      file.type !== 'application/vnd.ms-excel' && 
      file.type !== 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ) {
      toast({
        title: "파일 형식 오류",
        description: "Excel 파일(.xlsx 또는 .xls)만 업로드할 수 있습니다.",
        variant: "destructive",
      });
      return;
    }
    
    // 파일 크기 제한 (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "파일 크기 오류",
        description: "파일 크기는 5MB 이하여야 합니다.",
        variant: "destructive",
      });
      return;
    }
    
    setIsUploading(true);
    setUploadResult(null);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/suppliers/upload', {
        method: 'POST',
        body: formData
      });
      
      const result = await response.json();
      
      setUploadResult(result);
      
      if (result.success) {
        toast({
          title: "공급업체 등록 완료",
          description: result.message || "공급업체가 등록되었습니다.",
        });
        
        // 공급업체 목록 갱신
        queryClient.invalidateQueries({ queryKey: ['/api/suppliers'] });
      } else {
        toast({
          title: "공급업체 등록 실패",
          description: result.message || "공급업체 등록 중 오류가 발생했습니다.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("엑셀 업로드 오류:", error);
      
      toast({
        title: "엑셀 업로드 실패",
        description: "공급업체 엑셀 파일을 업로드하는 중 오류가 발생했습니다.",
        variant: "destructive",
      });
      
      setUploadResult({
        success: false,
        message: "공급업체 엑셀 파일을 업로드하는 중 오류가 발생했습니다."
      });
    } finally {
      setIsUploading(false);
      // 파일 입력 필드 초기화
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleDownloadSampleExcel}>
            <Download className="mr-2 h-4 w-4" /> 샘플 엑셀 다운로드
          </Button>
          
          <div className="relative">
            <input
              type="file"
              id="excel-upload"
              ref={fileInputRef}
              onChange={handleExcelUpload}
              accept=".xlsx,.xls,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
            />
            <Button variant="outline" size="sm" disabled={isUploading}>
              {isUploading ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> 업로드 중...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" /> 엑셀 업로드
                </>
              )}
            </Button>
          </div>
        </div>
        
        <Button onClick={() => setIsAddDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> 공급업체 추가
        </Button>
      </div>
      
      {uploadResult && (
        <Alert className="mb-4" variant={uploadResult.success ? "default" : "destructive"}>
          <AlertTitle className="flex items-center">
            {uploadResult.success ? "공급업체 등록 완료" : "공급업체 등록 실패"}
          </AlertTitle>
          <AlertDescription>
            <div className="mt-2">
              <p>{uploadResult.message}</p>
              {uploadResult.successCount !== undefined && uploadResult.failedCount !== undefined && (
                <p className="mt-1">성공: {uploadResult.successCount}개, 실패: {uploadResult.failedCount}개</p>
              )}
              {uploadResult.errors && uploadResult.errors.length > 0 && (
                <div className="mt-2">
                  <p className="font-medium">오류 내역:</p>
                  <ul className="list-disc pl-5 mt-1 text-sm">
                    {uploadResult.errors.slice(0, 5).map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                    {uploadResult.errors.length > 5 && (
                      <li>... 외 {uploadResult.errors.length - 5}개</li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className="text-center py-8">
          <p>공급업체 정보를 불러오는 중...</p>
        </div>
      ) : suppliers && suppliers.length > 0 ? (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>공급업체명</TableHead>
                <TableHead>담당자</TableHead>
                <TableHead>연락처</TableHead>
                <TableHead>이메일</TableHead>
                <TableHead className="text-right">관리</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {suppliers.map((supplier) => (
                <TableRow key={supplier.id}>
                  <TableCell className="font-medium">{supplier.name}</TableCell>
                  <TableCell>{supplier.contactPerson || '-'}</TableCell>
                  <TableCell>{supplier.tel || '-'}</TableCell>
                  <TableCell>{supplier.email || '-'}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenEditDialog(supplier)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenDeleteDialog(supplier)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-muted-foreground">등록된 공급업체가 없습니다.</p>
            <p className="text-sm text-muted-foreground mt-2">상단의 '공급업체 추가' 버튼을 클릭하여 공급업체를 등록해주세요.</p>
          </CardContent>
        </Card>
      )}

      {/* 공급업체 추가 다이얼로그 */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>공급업체 추가</DialogTitle>
            <DialogDescription>
              자재를 공급하는 업체 정보를 추가합니다.
            </DialogDescription>
          </DialogHeader>
          <Form {...addForm}>
            <form onSubmit={addForm.handleSubmit(handleAddSupplier)} className="space-y-4">
              <FormField
                control={addForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>공급업체명</FormLabel>
                    <FormControl>
                      <Input placeholder="공급업체명을 입력하세요" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={addForm.control}
                name="contactPerson"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>담당자</FormLabel>
                    <FormControl>
                      <Input placeholder="담당자 이름을 입력하세요" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={addForm.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>주소</FormLabel>
                    <FormControl>
                      <Input placeholder="공급업체 주소를 입력하세요" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={addForm.control}
                  name="tel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>전화번호</FormLabel>
                      <FormControl>
                        <Input placeholder="전화번호를 입력하세요" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={addForm.control}
                  name="fax"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>팩스번호</FormLabel>
                      <FormControl>
                        <Input placeholder="팩스번호를 입력하세요" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={addForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>이메일</FormLabel>
                    <FormControl>
                      <Input placeholder="이메일 주소를 입력하세요" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  취소
                </Button>
                <Button type="submit" disabled={addSupplierMutation.isPending}>
                  {addSupplierMutation.isPending ? "처리 중..." : "저장"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* 공급업체 수정 다이얼로그 */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>공급업체 수정</DialogTitle>
            <DialogDescription>
              공급업체 정보를 수정합니다.
            </DialogDescription>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(handleEditSupplier)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>공급업체명</FormLabel>
                    <FormControl>
                      <Input placeholder="공급업체명을 입력하세요" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="contactPerson"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>담당자</FormLabel>
                    <FormControl>
                      <Input placeholder="담당자 이름을 입력하세요" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>주소</FormLabel>
                    <FormControl>
                      <Input placeholder="공급업체 주소를 입력하세요" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="tel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>전화번호</FormLabel>
                      <FormControl>
                        <Input placeholder="전화번호를 입력하세요" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="fax"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>팩스번호</FormLabel>
                      <FormControl>
                        <Input placeholder="팩스번호를 입력하세요" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={editForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>이메일</FormLabel>
                    <FormControl>
                      <Input placeholder="이메일 주소를 입력하세요" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                  취소
                </Button>
                <Button type="submit" disabled={updateSupplierMutation.isPending}>
                  {updateSupplierMutation.isPending ? "처리 중..." : "저장"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* 공급업체 삭제 다이얼로그 */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>공급업체 삭제</DialogTitle>
            <DialogDescription>
              선택한 공급업체를 삭제하시겠습니까?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground">
              공급업체명: <span className="font-semibold text-foreground">{selectedSupplier?.name}</span>
            </p>
            <p className="text-sm text-destructive mt-4">
              이 작업은 되돌릴 수 없습니다.
            </p>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              취소
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDeleteSupplier}
              disabled={deleteSupplierMutation.isPending}
            >
              {deleteSupplierMutation.isPending ? "처리 중..." : "삭제"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
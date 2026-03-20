import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Company, companyValidationSchema } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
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
import { Star, Pencil, Trash2, Plus, ImageIcon, Upload } from "lucide-react";

type CompanyFormValues = z.infer<typeof companyValidationSchema>;

export default function CompanySettings() {
  const { toast } = useToast();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isStampDialogOpen, setIsStampDialogOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleteStampLoading, setIsDeleteStampLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 회사 목록 조회
  const { data: companies, isLoading } = useQuery<Company[]>({
    queryKey: ['/api/companies'],
  });

  // 회사 추가 form
  const addForm = useForm<CompanyFormValues>({
    resolver: zodResolver(companyValidationSchema),
    defaultValues: {
      name: "",
      address: "",
      tel: "",
      fax: "",
      ceo: "",
      businessNumber: "",
    },
  });

  // 회사 수정 form
  const editForm = useForm<CompanyFormValues>({
    resolver: zodResolver(companyValidationSchema),
    defaultValues: {
      name: "",
      address: "",
      tel: "",
      fax: "",
      ceo: "",
      businessNumber: "",
    },
  });

  // 회사 추가 mutation
  const addCompanyMutation = useMutation({
    mutationFn: async (data: CompanyFormValues) => {
      const response = await apiRequest("POST", "/api/companies", data);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "회사 정보 추가 완료",
        description: "회사 정보가 성공적으로 추가되었습니다.",
      });
      setIsAddDialogOpen(false);
      addForm.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/companies'] });
    },
    onError: (error) => {
      toast({
        title: "회사 정보 추가 실패",
        description: error instanceof Error ? error.message : "회사 정보 추가 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  // 회사 정보 수정 mutation
  const updateCompanyMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: CompanyFormValues }) => {
      const response = await apiRequest("PUT", `/api/companies/${id}`, data);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "회사 정보 수정 완료",
        description: "회사 정보가 성공적으로 수정되었습니다.",
      });
      setIsEditDialogOpen(false);
      editForm.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/companies'] });
    },
    onError: (error) => {
      toast({
        title: "회사 정보 수정 실패",
        description: error instanceof Error ? error.message : "회사 정보 수정 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  // 회사 정보 삭제 mutation
  const deleteCompanyMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("DELETE", `/api/companies/${id}`, null);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "회사 정보 삭제 완료",
        description: "회사 정보가 성공적으로 삭제되었습니다.",
      });
      setIsDeleteDialogOpen(false);
      setSelectedCompany(null);
      queryClient.invalidateQueries({ queryKey: ['/api/companies'] });
    },
    onError: (error) => {
      toast({
        title: "회사 정보 삭제 실패",
        description: error instanceof Error ? error.message : "회사 정보 삭제 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  // 기본 회사 설정 mutation
  const setDefaultCompanyMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("PUT", `/api/companies/${id}/default`, {});
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "기본 회사 설정 완료",
        description: "기본 회사가 성공적으로 설정되었습니다.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/companies'] });
    },
    onError: (error) => {
      toast({
        title: "기본 회사 설정 실패",
        description: error instanceof Error ? error.message : "기본 회사 설정 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  // 회사 추가 핸들러
  const handleAddCompany = (data: CompanyFormValues) => {
    addCompanyMutation.mutate(data);
  };

  // 회사 수정 핸들러
  const handleEditCompany = (data: CompanyFormValues) => {
    if (!selectedCompany) return;
    updateCompanyMutation.mutate({ id: selectedCompany.id, data });
  };

  // 회사 삭제 핸들러
  const handleDeleteCompany = () => {
    if (!selectedCompany) return;
    deleteCompanyMutation.mutate(selectedCompany.id);
  };

  // 회사 편집 모달 열기
  const handleOpenEditDialog = (company: Company) => {
    setSelectedCompany(company);
    editForm.reset({
      name: company.name || "",
      address: company.address || "",
      tel: company.tel || "",
      fax: company.fax || "",
      ceo: company.ceo || "",
      businessNumber: company.businessNumber || "",
    });
    setIsEditDialogOpen(true);
  };

  // 회사 삭제 모달 열기
  const handleOpenDeleteDialog = (company: Company) => {
    setSelectedCompany(company);
    setIsDeleteDialogOpen(true);
  };

  // 기본 회사 설정 핸들러
  const handleSetDefaultCompany = (id: number) => {
    setDefaultCompanyMutation.mutate(id);
  };
  
  // 도장 이미지 업로드 관련 기능
  const uploadStampMutation = useMutation({
    mutationFn: async ({ id, file }: { id: number; file: File }) => {
      const formData = new FormData();
      formData.append('stampImage', file);
      
      const response = await fetch(`/api/companies/${id}/stamp`, {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || '도장 이미지 업로드 중 오류가 발생했습니다.');
      }
      
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "도장 이미지 업로드 완료",
        description: "도장 이미지가 성공적으로 업로드되었습니다.",
      });
      setIsStampDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['/api/companies'] });
      setIsUploading(false);
    },
    onError: (error) => {
      toast({
        title: "도장 이미지 업로드 실패",
        description: error instanceof Error ? error.message : "도장 이미지 업로드 중 오류가 발생했습니다.",
        variant: "destructive",
      });
      setIsUploading(false);
    },
  });

  // 도장 이미지 업로드 핸들러
  const handleStampUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedCompany) return;
    
    const files = event.target.files;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    // 이미지 파일만 허용 (JPEG, PNG, GIF)
    if (!file.type.match('image/jpeg') && !file.type.match('image/png') && !file.type.match('image/gif')) {
      toast({
        title: "지원되지 않는 파일 형식",
        description: "도장 이미지는 JPG, PNG, GIF 형식만 지원합니다.",
        variant: "destructive",
      });
      return;
    }
    
    // 파일 크기 제한 (최대 1MB)
    if (file.size > 1024 * 1024) {
      toast({
        title: "파일 크기 초과",
        description: "도장 이미지는 최대 1MB까지 업로드 가능합니다.",
        variant: "destructive",
      });
      return;
    }
    
    setIsUploading(true);
    uploadStampMutation.mutate({ id: selectedCompany.id, file });
  };
  
  // 도장 이미지 관리 모달 열기
  const handleOpenStampDialog = (company: Company) => {
    setSelectedCompany(company);
    setIsStampDialogOpen(true);
  };
  
  // 도장 이미지 삭제 핸들러
  const handleDeleteStamp = async () => {
    if (!selectedCompany) return;
    
    try {
      setIsDeleteStampLoading(true);
      
      const response = await fetch(`/api/companies/${selectedCompany.id}/stamp`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || '도장 이미지 삭제 중 오류가 발생했습니다.');
      }
      
      toast({
        title: "도장 이미지 삭제 완료",
        description: "도장 이미지가 성공적으로 삭제되었습니다.",
      });
      
      queryClient.invalidateQueries({ queryKey: ['/api/companies'] });
    } catch (error) {
      toast({
        title: "도장 이미지 삭제 실패",
        description: error instanceof Error ? error.message : "도장 이미지 삭제 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    } finally {
      setIsDeleteStampLoading(false);
    }
  };

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button onClick={() => setIsAddDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> 회사 추가
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-8">
          <p>회사 정보를 불러오는 중...</p>
        </div>
      ) : companies && companies.length > 0 ? (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>회사명</TableHead>
                <TableHead>대표자</TableHead>
                <TableHead>연락처</TableHead>
                <TableHead>상태</TableHead>
                <TableHead className="text-right">관리</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {companies.map((company) => (
                <TableRow key={company.id}>
                  <TableCell className="font-medium">{company.name}</TableCell>
                  <TableCell>{company.ceo || '-'}</TableCell>
                  <TableCell>{company.tel || '-'}</TableCell>
                  <TableCell>
                    {company.isDefault === 1 ? (
                      <Badge className="bg-primary">기본</Badge>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSetDefaultCompany(company.id)}
                        title="기본 회사로 설정"
                      >
                        <Star className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenStampDialog(company)}
                        title="도장 이미지 관리"
                      >
                        <ImageIcon className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenEditDialog(company)}
                        title="회사 정보 수정"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      {company.isDefault !== 1 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenDeleteDialog(company)}
                          className="text-red-500 hover:text-red-700"
                          title="회사 정보 삭제"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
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
            <p className="text-muted-foreground">등록된 회사 정보가 없습니다.</p>
            <p className="text-sm text-muted-foreground mt-2">상단의 '회사 추가' 버튼을 클릭하여 회사 정보를 등록해주세요.</p>
          </CardContent>
        </Card>
      )}

      {/* 회사 추가 다이얼로그 */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>회사 정보 추가</DialogTitle>
            <DialogDescription>
              발주서에 표시될 회사 정보를 추가합니다.
            </DialogDescription>
          </DialogHeader>
          <Form {...addForm}>
            <form onSubmit={addForm.handleSubmit(handleAddCompany)} className="space-y-4">
              <FormField
                control={addForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>회사명</FormLabel>
                    <FormControl>
                      <Input placeholder="회사명을 입력하세요" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={addForm.control}
                name="ceo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>대표자</FormLabel>
                    <FormControl>
                      <Input placeholder="대표자 이름을 입력하세요" {...field} />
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
                      <Input placeholder="회사 주소를 입력하세요" {...field} />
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
                name="businessNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>사업자등록번호</FormLabel>
                    <FormControl>
                      <Input placeholder="사업자등록번호를 입력하세요" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  취소
                </Button>
                <Button type="submit" disabled={addCompanyMutation.isPending}>
                  {addCompanyMutation.isPending ? "처리 중..." : "저장"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* 회사 수정 다이얼로그 */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>회사 정보 수정</DialogTitle>
            <DialogDescription>
              회사 정보를 수정합니다.
            </DialogDescription>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(handleEditCompany)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>회사명</FormLabel>
                    <FormControl>
                      <Input placeholder="회사명을 입력하세요" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="ceo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>대표자</FormLabel>
                    <FormControl>
                      <Input placeholder="대표자 이름을 입력하세요" {...field} />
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
                      <Input placeholder="회사 주소를 입력하세요" {...field} />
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
                name="businessNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>사업자등록번호</FormLabel>
                    <FormControl>
                      <Input placeholder="사업자등록번호를 입력하세요" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                  취소
                </Button>
                <Button type="submit" disabled={updateCompanyMutation.isPending}>
                  {updateCompanyMutation.isPending ? "처리 중..." : "저장"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* 회사 삭제 다이얼로그 */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>회사 정보 삭제</DialogTitle>
            <DialogDescription>
              선택한 회사 정보를 삭제하시겠습니까?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground">
              회사명: <span className="font-semibold text-foreground">{selectedCompany?.name}</span>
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
              onClick={handleDeleteCompany}
              disabled={deleteCompanyMutation.isPending}
            >
              {deleteCompanyMutation.isPending ? "처리 중..." : "삭제"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 도장 이미지 관리 다이얼로그 */}
      <Dialog open={isStampDialogOpen} onOpenChange={setIsStampDialogOpen}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>도장 이미지 관리</DialogTitle>
            <DialogDescription>
              발주서에 표시될 회사 도장 이미지를 업로드합니다.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4 space-y-4">
            <div className="flex flex-col items-center justify-center">
              {selectedCompany?.stampImage ? (
                <div className="relative border rounded-md p-4 mb-4 w-[200px] h-[200px] flex items-center justify-center bg-muted/20">
                  <img 
                    src={`/api/companies/${selectedCompany.id}/stamp`} 
                    alt="회사 도장" 
                    className="max-w-full max-h-full object-contain"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2YxZjFmMSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIiBmaWxsPSIjNjY2Ij7snbzsp4Drp4jrj4Qg7JeF7YOc7JWg7JmAPC90ZXh0Pjwvc3ZnPg==';
                    }}
                  />
                </div>
              ) : (
                <div className="border border-dashed rounded-md p-8 mb-4 w-[200px] h-[200px] flex flex-col items-center justify-center bg-muted/20">
                  <ImageIcon className="h-10 w-10 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground text-center">
                    업로드된 도장 이미지가 없습니다.
                  </p>
                </div>
              )}
              
              <input 
                type="file" 
                ref={fileInputRef}
                className="hidden" 
                accept="image/jpeg,image/png,image/gif"
                onChange={handleStampUpload}
              />
              
              <div className="flex items-center space-x-2 mt-2">
                <Button 
                  type="button" 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  {isUploading ? "업로드 중..." : "도장 이미지 업로드"}
                </Button>
                
                {selectedCompany?.stampImage && (
                  <Button 
                    type="button" 
                    variant="destructive"
                    onClick={handleDeleteStamp}
                    disabled={isUploading || isDeleteStampLoading}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    {isDeleteStampLoading ? "삭제 중..." : "도장 이미지 삭제"}
                  </Button>
                )}
              </div>
            </div>
            
            <Alert variant="outline" className="mt-4">
              <AlertDescription className="text-xs text-muted-foreground">
                • 이미지 형식: JPG, PNG, GIF<br />
                • 최대 파일 크기: 1MB<br />
                • 투명 배경의 이미지 사용을 권장합니다.<br />
                • 도장 이미지는 회사 정보와 함께 저장됩니다.<br />
                • 현재 버전에서는 PDF에 도장 이미지가 포함되지 않습니다.
              </AlertDescription>
            </Alert>
          </div>
          
          <DialogFooter>
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setIsStampDialogOpen(false)}
            >
              닫기
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
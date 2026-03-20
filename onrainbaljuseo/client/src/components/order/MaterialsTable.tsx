import { useState, useRef } from "react";
import { v4 as uuidv4 } from "uuid";
import { Plus, Trash2, RefreshCw, Search, FileSpreadsheet, Upload, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MaterialItem, MaterialCategory } from "@shared/schema";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface MaterialsTableProps {
  materials: MaterialItem[];
  onChange: (materials: MaterialItem[]) => void;
}

export default function MaterialsTable({ materials, onChange }: MaterialsTableProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<{index: number, id: string | undefined} | null>(null);
  const [isExcelDialogOpen, setIsExcelDialogOpen] = useState(false);
  const [excelUploadStatus, setExcelUploadStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [excelUploadError, setExcelUploadError] = useState<string | null>(null);
  const [excelUploadResult, setExcelUploadResult] = useState<{ count: number } | null>(null);
  const excelFileInputRef = useRef<HTMLInputElement>(null);
  
  // 자재 카테고리 목록 조회
  const { data: materialCategories, isLoading: isLoadingCategories } = useQuery<MaterialCategory[]>({
    queryKey: ['/api/material-categories'],
  });

  const calculateTotal = (quantity: number, price: number) => {
    return quantity * price;
  };

  const handleAddRow = () => {
    const newId = uuidv4();
    const newMaterial: MaterialItem = {
      id: newId,
      name: "",
      spec: "",
      quantity: 1,
      price: 0,
      total: 0
    };
    onChange([...materials, newMaterial]);
  };

  const handleDeleteRow = (id: string | undefined) => {
    if (!id) return;
    const updatedMaterials = materials.filter(material => material.id !== id);
    onChange(updatedMaterials);
  };
  
  const updateMaterial = (index: number, field: keyof MaterialItem, value: any) => {
    const updatedMaterials = [...materials];
    const material = { ...updatedMaterials[index] };
    
    // 필드 업데이트
    (material[field] as any) = value;
    
    // 수량 또는 단가 변경 시 합계 재계산
    if (field === 'quantity' || field === 'price') {
      material.total = calculateTotal(
        field === 'quantity' ? value : material.quantity,
        field === 'price' ? value : material.price
      );
    }
    
    updatedMaterials[index] = material;
    onChange(updatedMaterials);
  };
  
  // 자재 카테고리에서 자재 선택
  const selectMaterialFromCategory = (category: MaterialCategory) => {
    if (!selectedMaterial) return;
    
    const { index } = selectedMaterial;
    const updatedMaterials = [...materials];
    const material = { ...updatedMaterials[index] };
    
    material.name = category.name;
    material.spec = category.specification || "";
    
    // 합계 재계산
    material.total = calculateTotal(material.quantity, material.price);
    
    updatedMaterials[index] = material;
    onChange(updatedMaterials);
    
    // 선택 후 선택 상태 초기화
    setSelectedMaterial(null);
  };

  // 자재 카테고리 검색과 직접 입력을 위한 상태
  const [searchTerm, setSearchTerm] = useState("");
  const [directInputName, setDirectInputName] = useState("");
  const [directInputSpec, setDirectInputSpec] = useState("");
  
  // 검색어에 따라 자재 카테고리 필터링
  const filteredCategories = materialCategories
    ? materialCategories.filter(
        category => 
          category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (category.specification && category.specification.toLowerCase().includes(searchTerm.toLowerCase()))
      )
    : [];

  const openExcelDialog = () => {
    setIsExcelDialogOpen(true);
    setExcelUploadStatus('idle');
    setExcelUploadError(null);
    setExcelUploadResult(null);
  };

  const handleExcelUpload = async () => {
    if (!excelFileInputRef.current?.files?.[0]) {
      toast({
        title: '파일 없음',
        description: '업로드할 엑셀 파일을 선택해주세요.',
        variant: 'destructive',
      });
      return;
    }

    const file = excelFileInputRef.current.files[0];
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (extension !== 'xlsx' && extension !== 'xls') {
      toast({
        title: '파일 형식 오류',
        description: 'Excel 파일(.xlsx 또는 .xls)만 업로드 가능합니다.',
        variant: 'destructive',
      });
      return;
    }

    setExcelUploadStatus('loading');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/orders/parse-excel-materials', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || '파일 업로드 중 오류가 발생했습니다.');
      }

      const result = await response.json();

      if (result.materials && result.materials.length > 0) {
        const newMaterials: MaterialItem[] = result.materials.map((m: any) => ({
          id: uuidv4(),
          name: m.name,
          spec: m.spec || "",
          quantity: m.quantity || 1,
          price: m.price || 0,
          total: m.total || (m.quantity || 1) * (m.price || 0),
        }));

        const existingNonEmpty = materials.filter(m => m.name.trim() !== "");
        onChange([...existingNonEmpty, ...newMaterials]);

        setExcelUploadStatus('success');
        setExcelUploadResult({ count: newMaterials.length });

        toast({
          title: '엑셀 업로드 완료',
          description: `${newMaterials.length}개의 자재가 목록에 추가되었습니다.`,
        });
      } else {
        setExcelUploadStatus('error');
        setExcelUploadError('엑셀 파일에서 자재 데이터를 찾을 수 없습니다.');
      }
    } catch (error: any) {
      setExcelUploadStatus('error');
      setExcelUploadError(error.message || '파일 업로드 중 오류가 발생했습니다.');
    }
  };

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-medium">자재 목록</h3>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={openExcelDialog}
            className="inline-flex items-center px-3 py-1.5 text-sm font-medium rounded"
          >
            <FileSpreadsheet className="h-4 w-4 mr-1" />
            엑셀 일괄등록
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleAddRow}
            className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded text-white bg-primary hover:bg-blue-700"
          >
            <Plus className="h-4 w-4 mr-1" />
            행 추가
          </Button>
        </div>
      </div>

      {/* 자재 선택 다이얼로그는 tr안에 직접 연결 */}

      <div className="overflow-x-auto rounded-lg border">
        <table className="min-w-full divide-y">
          <thead>
            <tr>
              <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider" style={{ width: '4%' }}>
                번호
              </th>
              <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider" style={{ width: '26%' }}>
                자재명
              </th>
              <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider" style={{ width: '26%' }}>
                규격
              </th>
              <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider" style={{ width: '10%' }}>
                수량
              </th>
              <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider" style={{ width: '12%' }}>
                단가 (원)
              </th>
              <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider" style={{ width: '10%' }}>
                금액 (원)
              </th>
              <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider" style={{ width: '12%' }}>
                관리
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {materials.map((material, index) => (
              <tr key={material.id || index}>
                <td className="px-3 py-3 text-sm">
                  {index + 1}
                </td>
                <td className="px-3 py-3">
                  <div className="flex gap-2">
                    <Input
                      className="w-full px-3 py-2"
                      placeholder="자재명"
                      value={material.name}
                      onChange={(e) => updateMaterial(index, 'name', e.target.value)}
                      style={{ height: '40px', fontSize: '16px' }}
                    />
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button 
                          variant="outline" 
                          size="icon"
                          onClick={() => setSelectedMaterial({ index, id: material.id })}
                          title="자재 카테고리에서 선택"
                        >
                          <Search className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[600px]">
                        <DialogHeader>
                          <DialogTitle>자재 선택 또는 직접 입력</DialogTitle>
                        </DialogHeader>
                        
                        <div className="mb-4">
                          <div className="relative">
                            <Input
                              placeholder="자재명 또는 규격으로 검색..."
                              value={searchTerm}
                              onChange={(e) => setSearchTerm(e.target.value)}
                              className="pr-10"
                            />
                            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                              <Search className="h-5 w-5 text-muted-foreground" />
                            </div>
                          </div>
                        </div>
                        
                        {/* 직접 입력 섹션 추가 */}
                        <div className="mb-6 p-4 border rounded-md border-primary/20 bg-primary/5">
                          <h3 className="font-semibold mb-3">직접 입력하기</h3>
                          <div className="grid gap-3">
                            <div className="grid gap-2">
                              <label htmlFor="direct-name" className="text-sm font-medium">자재명</label>
                              <Input 
                                id="direct-name" 
                                placeholder="자재명 직접 입력..." 
                                className="bg-background"
                                value={directInputName}
                                onChange={(e) => setDirectInputName(e.target.value)}
                              />
                            </div>
                            <div className="grid gap-2">
                              <label htmlFor="direct-spec" className="text-sm font-medium">규격</label>
                              <Input 
                                id="direct-spec" 
                                placeholder="규격 직접 입력..." 
                                className="bg-background"
                                value={directInputSpec}
                                onChange={(e) => setDirectInputSpec(e.target.value)}
                              />
                            </div>
                            <DialogClose asChild>
                              <Button 
                                onClick={() => {
                                  // 직접 입력한 데이터로 자재 업데이트
                                  if (!selectedMaterial) return;
                                  
                                  if (directInputName) {
                                    const customCategory: MaterialCategory = {
                                      id: -1, // 임시 ID
                                      name: directInputName,
                                      specification: directInputSpec || null,
                                      unit: "개",
                                      createdAt: null,
                                      updatedAt: null
                                    };
                                    selectMaterialFromCategory(customCategory);
                                    
                                    // 입력 필드 초기화
                                    setDirectInputName("");
                                    setDirectInputSpec("");
                                  }
                                }}
                                className="w-full mt-2"
                              >
                                직접 입력 적용
                              </Button>
                            </DialogClose>
                          </div>
                        </div>
                        
                        <div className="mt-4 mb-2">
                          <h3 className="font-semibold">자재 카테고리에서 선택</h3>
                        </div>
                        
                        <div className="max-h-[250px] overflow-y-auto">
                          {isLoadingCategories ? (
                            <div className="flex justify-center py-8">
                              <RefreshCw className="h-8 w-8 animate-spin text-primary" />
                            </div>
                          ) : filteredCategories.length > 0 ? (
                            <div className="grid gap-2">
                              {filteredCategories.map((category) => (
                                <DialogClose key={category.id} asChild>
                                  <Button
                                    variant="outline"
                                    className="justify-start text-left h-auto py-3"
                                    onClick={() => selectMaterialFromCategory(category)}
                                  >
                                    <div>
                                      <div className="font-medium">{category.name}</div>
                                      {category.specification && (
                                        <div className="text-sm text-muted-foreground">{category.specification}</div>
                                      )}
                                    </div>
                                  </Button>
                                </DialogClose>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-4 text-muted-foreground">
                              {searchTerm 
                                ? "검색 결과가 없습니다. 직접 입력을 이용해보세요."
                                : "등록된 자재 카테고리가 없습니다. 직접 입력을 이용해보세요."}
                            </div>
                          )}
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <Input
                    className="w-full px-3 py-2"
                    placeholder="규격"
                    value={material.spec}
                    onChange={(e) => updateMaterial(index, 'spec', e.target.value)}
                    style={{ height: '40px', fontSize: '16px' }}
                  />
                </td>
                <td className="px-3 py-3">
                  <Input
                    type="number"
                    className="w-full px-3 py-2"
                    placeholder="수량"
                    value={material.quantity}
                    min={1}
                    style={{ height: '40px', fontSize: '16px', width: '100%' }}
                    onChange={(e) => updateMaterial(index, 'quantity', parseInt(e.target.value) || 0)}
                  />
                </td>
                <td className="px-3 py-3">
                  <Input
                    type="number"
                    className="w-full px-3 py-2"
                    placeholder="단가"
                    value={material.price}
                    min={0}
                    style={{ height: '40px', fontSize: '16px', width: '100%' }}
                    onChange={(e) => updateMaterial(index, 'price', parseInt(e.target.value) || 0)}
                  />
                </td>
                <td className="px-3 py-3 text-sm font-medium">
                  {material.total.toLocaleString()}
                </td>
                <td className="px-3 py-3 text-center text-sm font-medium">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteRow(material.id)}
                    className="text-destructive hover:text-destructive/70 hover:bg-transparent"
                  >
                    <Trash2 className="h-5 w-5" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={5} className="px-4 py-3 text-right text-sm font-medium">
                합계
              </td>
              <td className="px-4 py-3 text-sm font-bold">
                {materials.reduce((sum, item) => sum + item.total, 0).toLocaleString()}원
              </td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>

      {isExcelDialogOpen && (
        <Dialog open={isExcelDialogOpen} onOpenChange={setIsExcelDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center">
                <FileSpreadsheet className="h-5 w-5 mr-2 text-primary" />
                엑셀 파일로 자재 일괄 등록
              </DialogTitle>
              <DialogDescription>
                Excel 파일(.xlsx 또는 .xls)을 업로드하여 자재를 한 번에 등록할 수 있습니다.
                파일에는 '자재명', '규격', '수량', '단가' 컬럼이 포함되어야 합니다.
              </DialogDescription>
            </DialogHeader>

            <div className="mt-2 mb-4">
              <a
                href="/api/orders/sample-excel-materials"
                download="order_materials_sample.xlsx"
                className="text-primary hover:text-primary/80 text-sm flex items-center"
              >
                <Download className="h-4 w-4 mr-1" />
                샘플 엑셀 양식 다운로드
              </a>
            </div>

            {excelUploadStatus === 'error' && (
              <Alert variant="destructive" className="mb-4">
                <AlertTitle>오류 발생</AlertTitle>
                <AlertDescription>
                  {excelUploadError || '파일 업로드 중 오류가 발생했습니다.'}
                </AlertDescription>
              </Alert>
            )}

            {excelUploadStatus === 'success' && excelUploadResult && (
              <Alert className="mb-4 bg-green-50 border-green-200">
                <AlertTitle>업로드 완료</AlertTitle>
                <AlertDescription>
                  {excelUploadResult.count}개의 자재가 목록에 추가되었습니다.
                </AlertDescription>
              </Alert>
            )}

            <div className="mb-4">
              <Input
                ref={excelFileInputRef}
                type="file"
                accept=".xlsx,.xls"
                disabled={excelUploadStatus === 'loading'}
                className="input-field"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsExcelDialogOpen(false)}
                disabled={excelUploadStatus === 'loading'}
              >
                닫기
              </Button>
              <Button
                type="button"
                onClick={handleExcelUpload}
                disabled={excelUploadStatus === 'loading'}
              >
                {excelUploadStatus === 'loading' ? (
                  <>
                    <div className="animate-spin mr-2 h-4 w-4 border-2 border-b-transparent border-white rounded-full"></div>
                    처리 중...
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
    </div>
  );
}

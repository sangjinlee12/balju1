import { useState, useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Trash2, Edit2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MaterialItem } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";

// 수정 폼 스키마 정의
const editOrderSchema = z.object({
  orderDate: z.string().min(1, "발주일은 필수 입력 항목입니다"),
  siteName: z.string().optional(),
  manager: z.string().min(1, "현장 담당자는 필수 입력 항목입니다"),
  phone: z.string().min(1, "전화번호는 필수 입력 항목입니다"),
  orderManager: z.string().optional(),
  company: z.string().min(1, "공급업체명은 필수 입력 항목입니다"),
  email: z.string().email("유효한 이메일 형식이 아닙니다"),
  remarks: z.string().optional(),
  vatIncluded: z.number().optional().default(0),
  vatAmount: z.number().optional().default(0),
  materials: z.array(
    z.object({
      id: z.string().optional(),
      name: z.string().min(1, "자재명은 필수 입력 항목입니다"),
      spec: z.string().min(1, "규격은 필수 입력 항목입니다"),
      quantity: z.number().min(1, "수량은 최소 1 이상이어야 합니다"),
      price: z.number().min(0, "단가는 0 이상이어야 합니다"),
      total: z.number(),
    })
  ).optional(),
  changeDescription: z.string().min(1, "변경 내용 설명은 필수 항목입니다"),
});

type EditOrderFormValues = z.infer<typeof editOrderSchema>;

interface EditOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: any | null;
}

export function EditOrderModal({ isOpen, onClose, order }: EditOrderModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showMaterialEditModal, setShowMaterialEditModal] = useState(false);
  const [editingMaterialIndex, setEditingMaterialIndex] = useState<number | null>(null);

  // 공급업체 목록 조회
  const { data: suppliers } = useQuery<any[]>({
    queryKey: ['/api/suppliers'],
    enabled: isOpen,
  });

  // 담당자 목록 조회
  const { data: staffMembers } = useQuery<any[]>({
    queryKey: ['/api/staff-members'],
    enabled: isOpen,
  });
  
  // 자재 카테고리 목록 조회
  const { data: materialCategories } = useQuery<any[]>({
    queryKey: ['/api/material-categories'],
    enabled: isOpen,
  });

  // 폼 설정
  const form = useForm<EditOrderFormValues>({
    resolver: zodResolver(editOrderSchema),
    defaultValues: {
      orderDate: "",
      siteName: "",
      manager: "",
      phone: "",
      orderManager: "",
      company: "",
      email: "",
      remarks: "",
      materials: [],
      changeDescription: "발주서 정보 수정",
    },
  });
  
  // 자재 목록 관리를 위한 필드 배열 설정
  const { fields, append, remove, update } = useFieldArray({
    control: form.control,
    name: "materials",
  });

  // 발주서 정보가 변경되면 폼 값 업데이트
  useEffect(() => {
    if (order) {
      const { materials, ...orderData } = order;
      
      form.reset({
        ...orderData,
        materials: Array.isArray(materials) ? materials : [],
        changeDescription: "발주서 정보 수정"
      });
    }
  }, [order, form]);

  // 자재 금액 자동 계산
  const calculateTotal = (price: number, quantity: number) => {
    return Math.round(price * quantity);
  };

  // 제출 핸들러
  const onSubmit = async (data: EditOrderFormValues) => {
    if (!order) return;
    
    try {
      setIsSubmitting(true);
      
      // 수정된 발주서 데이터 생성
      const updatedOrderData = {
        ...data,
        totalAmount: data.materials?.reduce((sum, item) => sum + item.total, 0) || 0,
      };
      
      // 발주서 수정 API 호출
      await apiRequest("PUT", `/api/orders/${order.id}`, {
        orderData: updatedOrderData,
        changeDescription: data.changeDescription,
      });
      
      // 캐시 무효화
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      queryClient.invalidateQueries({ queryKey: [`/api/orders/${order.id}`] });
      
      toast({
        title: "발주서 수정 완료",
        description: "발주서가 성공적으로 수정되었습니다.",
      });
      
      onClose();
    } catch (error) {
      toast({
        title: "발주서 수정 실패",
        description: error instanceof Error ? error.message : "발주서 수정 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // 자재 추가 모달 열기
  const handleAddMaterial = () => {
    setEditingMaterialIndex(null);
    setShowMaterialEditModal(true);
  };

  // 자재 편집 모달 열기
  const handleEditMaterial = (index: number) => {
    setEditingMaterialIndex(index);
    setShowMaterialEditModal(true);
  };

  // 자재 삭제 처리
  const handleDeleteMaterial = (index: number) => {
    remove(index);
    
    // 변경 내용 설명 업데이트
    if (form.getValues("changeDescription") === "발주서 정보 수정") {
      form.setValue("changeDescription", "자재 목록 수정 (품목 삭제)");
    }
  };
  
  // 자재 모달에서 저장 처리
  const handleSaveMaterial = (material: any) => {
    // 총액 계산
    const total = calculateTotal(material.price, material.quantity);
    const newMaterial = { ...material, total };
    
    if (editingMaterialIndex !== null) {
      // 기존 자재 수정
      update(editingMaterialIndex, newMaterial);
      
      // 변경 내용 설명 업데이트
      if (form.getValues("changeDescription") === "발주서 정보 수정") {
        form.setValue("changeDescription", "자재 목록 수정 (품목 수정)");
      }
    } else {
      // 새 자재 추가
      append(newMaterial);
      
      // 변경 내용 설명 업데이트
      if (form.getValues("changeDescription") === "발주서 정보 수정") {
        form.setValue("changeDescription", "자재 목록 수정 (품목 추가)");
      }
    }
    
    setShowMaterialEditModal(false);
  };

  // 자재 목록 렌더링
  const renderMaterialsTable = () => {
    const materials = form.watch("materials") || [];
    
    if (!materials || materials.length === 0) {
      return (
        <div className="text-center py-4 text-muted-foreground">
          자재 목록이 없습니다.
        </div>
      );
    }
    
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[150px]">자재명</TableHead>
            <TableHead className="w-[150px]">규격</TableHead>
            <TableHead className="w-[80px] text-center">수량</TableHead>
            <TableHead className="w-[100px] text-right">단가</TableHead>
            <TableHead className="w-[100px] text-right">금액</TableHead>
            <TableHead className="w-[100px] text-center">관리</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {materials.map((material: MaterialItem, index: number) => (
            <TableRow key={index}>
              <TableCell>{material.name}</TableCell>
              <TableCell>{material.spec}</TableCell>
              <TableCell className="text-center">{material.quantity}</TableCell>
              <TableCell className="text-right">{material.price?.toLocaleString()}</TableCell>
              <TableCell className="text-right">{material.total?.toLocaleString()}</TableCell>
              <TableCell className="text-center">
                <div className="flex justify-center space-x-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleEditMaterial(index)}
                    title="자재 수정"
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteMaterial(index)}
                    title="자재 삭제"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  };

  // 자재 편집 모달
  const MaterialEditModal = () => {
    const [materialData, setMaterialData] = useState<any>({
      name: "",
      spec: "",
      quantity: 1,
      price: 0,
    });
    
    // 자재 편집 폼 스키마 정의
    const materialSchema = z.object({
      name: z.string().min(1, "자재명은 필수 입력 항목입니다"),
      spec: z.string().min(1, "규격은 필수 입력 항목입니다"),
      quantity: z.number().min(1, "수량은 최소 1 이상이어야 합니다"),
      price: z.number().min(0, "단가는 0 이상이어야 합니다"),
    });
    
    // 자재 편집용 별도 폼
    const materialForm = useForm<z.infer<typeof materialSchema>>({
      resolver: zodResolver(materialSchema),
      defaultValues: {
        name: "",
        spec: "",
        quantity: 1,
        price: 0,
      }
    });
    
    // 편집 중인 자재 데이터 가져오기
    useEffect(() => {
      if (editingMaterialIndex !== null) {
        const material = form.getValues("materials")[editingMaterialIndex];
        setMaterialData({ ...material });
        materialForm.reset({
          name: material.name,
          spec: material.spec,
          quantity: material.quantity,
          price: material.price
        });
      } else {
        setMaterialData({
          name: "",
          spec: "",
          quantity: 1,
          price: 0,
        });
        materialForm.reset({
          name: "",
          spec: "",
          quantity: 1,
          price: 0
        });
      }
    }, [editingMaterialIndex, form, materialForm]);
    
    // 자재 정보 저장 처리
    const onMaterialFormSubmit = () => {
      const data = materialForm.getValues();
      
      if (!data.name || !data.spec || !data.quantity || data.quantity < 1) {
        toast({
          title: "입력 오류",
          description: "모든 필수 항목을 올바르게 입력해주세요.",
          variant: "destructive",
        });
        return;
      }
      
      const total = calculateTotal(data.price, data.quantity);
      handleSaveMaterial({...data, total});
    };
    
    return (
      <Dialog open={showMaterialEditModal} onOpenChange={(open) => !open && setShowMaterialEditModal(false)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingMaterialIndex !== null ? "자재 수정" : "자재 추가"}</DialogTitle>
            <DialogDescription>
              {editingMaterialIndex !== null ? "자재 정보를 수정합니다." : "새 자재를 추가합니다."}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">자재명 *</label>
              <Select
                value={materialData.name || ""}
                onValueChange={(value) => {
                  setMaterialData({ ...materialData, name: value });
                  materialForm.setValue("name", value);
                  
                  // 선택한 자재로부터 규격 자동 설정
                  const selectedMaterial = materialCategories?.find(m => m.name === value);
                  if (selectedMaterial?.spec) {
                    setMaterialData(prev => ({ ...prev, spec: selectedMaterial.spec }));
                    materialForm.setValue("spec", selectedMaterial.spec);
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="자재 선택 또는 직접 입력" />
                </SelectTrigger>
                <SelectContent>
                  {materialCategories?.map((category, index) => (
                    <SelectItem key={index} value={category.name}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Input
                className="mt-2"
                placeholder="또는 자재명 직접 입력"
                value={materialData.name || ""}
                onChange={(e) => {
                  setMaterialData({ ...materialData, name: e.target.value });
                  materialForm.setValue("name", e.target.value);
                }}
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">규격 *</label>
              <Input 
                placeholder="규격 입력" 
                value={materialData.spec || ""}
                onChange={(e) => {
                  setMaterialData({ ...materialData, spec: e.target.value });
                  materialForm.setValue("spec", e.target.value);
                }}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">수량 *</label>
                <Input 
                  type="number" 
                  min={1}
                  placeholder="1" 
                  value={materialData.quantity || ""}
                  onChange={(e) => {
                    const quantity = parseInt(e.target.value) || 0;
                    setMaterialData({ 
                      ...materialData, 
                      quantity,
                      total: calculateTotal(materialData.price || 0, quantity)
                    });
                    materialForm.setValue("quantity", quantity);
                  }}
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">단가 (원) *</label>
                <Input 
                  type="number" 
                  min={0}
                  placeholder="0" 
                  value={materialData.price || ""}
                  onChange={(e) => {
                    const price = parseInt(e.target.value) || 0;
                    setMaterialData({ 
                      ...materialData, 
                      price,
                      total: calculateTotal(price, materialData.quantity || 0)
                    });
                    materialForm.setValue("price", price);
                  }}
                />
              </div>
            </div>
            
            <div className="pt-2">
              <div className="flex justify-between items-center py-2 px-3 bg-muted rounded-md">
                <span className="font-semibold">합계 금액:</span>
                <span className="font-semibold">
                  {calculateTotal(materialData.price || 0, materialData.quantity || 0).toLocaleString()}원
                </span>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowMaterialEditModal(false)}
              type="button"
            >
              취소
            </Button>
            <Button
              onClick={onMaterialFormSubmit}
              type="button"
            >
              저장
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>발주서 수정</DialogTitle>
          <DialogDescription>
            발주서 정보를 수정합니다. 수정된 내용은 발주서 이력에 기록됩니다.
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="orderDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>발주일 *</FormLabel>
                    <FormControl>
                      <Input {...field} type="date" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="siteName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>현장명</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="예: 춘천-화천3공구 전기" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="manager"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>현장 담당자 *</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>연락처 *</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="orderManager"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>발주 담당자</FormLabel>
                    <Select 
                      value={field.value || ""} 
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="담당자 선택" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {staffMembers?.map((staff) => (
                          <SelectItem key={staff.id} value={staff.name}>
                            {staff.name} ({staff.position || ''})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="company"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>공급업체 *</FormLabel>
                    <Select 
                      value={field.value} 
                      onValueChange={(value) => {
                        field.onChange(value);
                        // 공급업체에 따라 이메일 자동 업데이트
                        const selectedSupplier = suppliers?.find(s => s.name === value);
                        if (selectedSupplier?.email) {
                          form.setValue("email", selectedSupplier.email);
                        }
                      }}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="공급업체 선택" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {suppliers?.map((supplier) => (
                          <SelectItem key={supplier.id} value={supplier.name}>
                            {supplier.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>이메일 *</FormLabel>
                    <FormControl>
                      <Input {...field} type="email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div>
              <div className="flex justify-between items-center mb-2">
                <FormLabel>자재 목록</FormLabel>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleAddMaterial}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  자재 추가
                </Button>
              </div>
              
              <div className="border rounded-md">
                {renderMaterialsTable()}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                자재 목록에 품목을 추가하거나 수정, 삭제할 수 있습니다. 변경된 내용은 이력에 기록됩니다.
              </p>
            </div>
            
            <FormField
              control={form.control}
              name="remarks"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>비고 사항</FormLabel>
                  <FormControl>
                    <Textarea 
                      {...field} 
                      placeholder="비고 사항을 입력하세요" 
                      rows={3}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="changeDescription"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>변경 내용 설명 *</FormLabel>
                  <FormControl>
                    <Textarea 
                      {...field} 
                      placeholder="변경된 내용에 대한 설명을 입력하세요 (예: 담당자 정보 수정, 공급업체 변경 등)" 
                      rows={2}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isSubmitting}
              >
                취소
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                발주서 수정
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
      
      {/* 자재 편집 모달 */}
      {showMaterialEditModal && <MaterialEditModal />}
    </Dialog>
  );
}
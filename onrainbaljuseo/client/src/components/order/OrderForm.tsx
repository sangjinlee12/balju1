import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { v4 as uuidv4 } from "uuid";
import { orderValidationSchema, MaterialItem, Company, Supplier, EmailSetting } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Eye, Download, Mail, RefreshCw, Upload, FileText, Save } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import MaterialsTable from "./MaterialsTable";
import OrderPreviewModal from "./OrderPreviewModal";
import EmailModal from "./EmailModal";
import { generatePdf, downloadPdf } from "@/lib/pdf-generator";
import { queryClient } from "@/lib/queryClient";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface OrderFormProps {
  onOrderSubmitted?: (orderId: number) => void;
}

export default function OrderForm({ onOrderSubmitted }: OrderFormProps) {
  const { toast } = useToast();
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [extractedMaterials, setExtractedMaterials] = useState<MaterialItem[]>([]);
  const [currentOrderId, setCurrentOrderId] = useState<number | null>(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>("");
  const [selectedStaffId, setSelectedStaffId] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // 기본 발주일을 오늘 날짜로 설정
  const today = new Date().toISOString().split('T')[0];

  // 폼 초기값 설정
  const form = useForm({
    resolver: zodResolver(orderValidationSchema),
    defaultValues: {
      orderDate: today,
      siteName: "",
      manager: "",
      orderManager: "", // 발주자 담당자 필드 추가
      phone: "",
      company: "",
      email: "",
      remarks: "",
      totalAmount: 0,
      vatIncluded: 0, // VAT 포함 여부 (0: 제외, 1: 포함)
      vatAmount: 0, // VAT 금액
      materials: [
        {
          id: uuidv4(),
          name: "",
          spec: "",
          quantity: 1,
          price: 0,
          total: 0
        }
      ] as MaterialItem[]
    }
  });
  
  // 회사 정보 로드
  const { data: companies, isLoading: isCompaniesLoading } = useQuery<Company[]>({
    queryKey: ['/api/companies'],
  });
  
  // 기본 회사 정보 로드
  const { data: defaultCompany } = useQuery<Company>({
    queryKey: ['/api/companies/default']
  });
  
  // 공급업체 정보 로드
  const { data: suppliers, isLoading: isSuppliersLoading } = useQuery<Supplier[]>({
    queryKey: ['/api/suppliers'],
  });
  
  // 특정 공급업체 정보 로드
  const { data: selectedSupplier } = useQuery<Supplier>({
    queryKey: ['/api/suppliers', selectedSupplierId],
    enabled: !!selectedSupplierId && selectedSupplierId !== ""
  });
  
  // 발주담당자 정보 로드
  const { data: staffMembers, isLoading: isStaffLoading } = useQuery<any[]>({
    queryKey: ['/api/staff-members'],
  });
  
  // 특정 발주담당자 정보 로드
  const { data: selectedStaff } = useQuery<any>({
    queryKey: ['/api/staff-members', selectedStaffId],
    enabled: !!selectedStaffId && selectedStaffId !== ""
  });
  
  // 선택된 공급업체 정보가 변경될 때 자동으로 폼 업데이트
  useEffect(() => {
    if (selectedSupplier) {
      form.setValue('company', selectedSupplier.name);
      if (selectedSupplier.email) {
        form.setValue('email', selectedSupplier.email);
      }
    }
  }, [selectedSupplier, form]);
  
  // 선택된 발주담당자 정보가 변경될 때 자동으로 폼 업데이트
  useEffect(() => {
    if (selectedStaff) {
      form.setValue('orderManager', selectedStaff.name);
      if (selectedStaff.phone) {
        form.setValue('phone', selectedStaff.phone);
      }
    }
  }, [selectedStaff, form]);

  // 발주서 생성 Mutation
  const createOrderMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/orders", data);
      return await response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "발주서 생성 완료",
        description: "발주서가 성공적으로 생성되었습니다.",
      });
      
      // 생성된 발주서 ID 저장
      setCurrentOrderId(data.id);
      
      // 콜백 호출
      if (onOrderSubmitted) {
        onOrderSubmitted(data.id);
      }
      
      // 캐시 갱신
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
    },
    onError: (error) => {
      toast({
        title: "발주서 생성 실패",
        description: error instanceof Error ? error.message : "발주서 생성 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    }
  });

  // 총 금액이 변경될 때마다 폼 업데이트 (VAT 포함)
  useEffect(() => {
    const materials = form.watch('materials');
    const vatIncluded = form.watch('vatIncluded');
    const subtotal = materials.reduce((sum, item) => sum + (item.total || 0), 0);
    
    let vatAmount = 0;
    let totalAmount = subtotal;
    
    if (vatIncluded === 1) {
      // VAT 포함인 경우 10% 부가세 추가
      vatAmount = Math.round(subtotal * 0.1);
      totalAmount = subtotal + vatAmount;
    }
    
    form.setValue('vatAmount', vatAmount);
    form.setValue('totalAmount', totalAmount);
  }, [form.watch('materials'), form.watch('vatIncluded')]);

  // 폼 제출 처리
  // 발주서 저장 전용 함수
  const handleSave = async () => {
    // 폼 유효성 검사 (materials 필드 제외)
    // 참고: 자재 목록은 필수 필드에서 제외되어 유효성 검사에 영향을 주지 않음
    const isValid = await form.trigger(['orderDate', 'manager', 'phone', 'email']);
    if (!isValid) {
      toast({
        title: "입력 오류",
        description: "모든 필수 항목을 올바르게 입력해주세요.",
        variant: "destructive",
      });
      return;
    }
    
    // 발주담당자와 공급업체 선택 여부 확인
    if (!selectedStaffId) {
      toast({
        title: "발주담당자 필요",
        description: "발주담당자를 선택해주세요.",
        variant: "destructive",
      });
      return;
    }
    
    if (!selectedSupplierId) {
      toast({
        title: "공급업체 필요",
        description: "공급업체를 선택해주세요.",
        variant: "destructive",
      });
      return;
    }
    
    setIsLoading(true);
    
    try {
      const formState = form.getValues();
      
      // 필수 데이터 확인 및 업데이트
      const processedData = { ...formState };
      
      // 발주담당자 정보가 없으면 선택된 스태프에서 가져옴
      if (!processedData.orderManager || processedData.orderManager.trim() === '') {
        const selectedStaff = staffMembers?.find(staff => staff.id.toString() === selectedStaffId);
        if (selectedStaff) {
          processedData.orderManager = selectedStaff.name;
        }
      }
      
      // 공급업체 정보가 없으면 선택된 공급업체에서 가져옴
      if (!processedData.company || processedData.company.trim() === '') {
        const selectedSupplier = suppliers?.find(supplier => supplier.id.toString() === selectedSupplierId);
        if (selectedSupplier) {
          processedData.company = selectedSupplier.name;
        }
      }
      
      if (!currentOrderId) {
        // 신규 발주서인 경우
        const result = await createOrderMutation.mutateAsync(processedData);
        setCurrentOrderId(result.id);
        
        toast({
          title: "발주서 저장 완료",
          description: "발주서가 성공적으로 저장되었습니다.",
        });
      } else {
        // 기존 발주서 업데이트인 경우
        await apiRequest("PUT", `/api/orders/${currentOrderId}`, processedData);
        
        toast({
          title: "발주서 업데이트 완료",
          description: "발주서가 성공적으로 업데이트되었습니다.",
        });
        
        // 캐시 갱신
        queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      }
    } catch (error) {
      console.error("발주서 저장 오류:", error);
      toast({
        title: "발주서 저장 실패",
        description: error instanceof Error ? error.message : "발주서 저장 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const onSubmit = async (data: any) => {
    try {
      // 발주담당자와 공급업체 선택 여부 확인
      if (!selectedStaffId) {
        toast({
          title: "발주담당자 필요",
          description: "발주담당자를 선택해주세요.",
          variant: "destructive",
        });
        return;
      }
      
      if (!selectedSupplierId) {
        toast({
          title: "공급업체 필요",
          description: "공급업체를 선택해주세요.",
          variant: "destructive",
        });
        return;
      }
      
      // 필수 데이터가 누락된 경우 자동으로 설정
      const processedData = { ...data };
      
      // 발주담당자 정보가 없으면 선택된 스태프에서 가져옴
      if (!processedData.orderManager || processedData.orderManager.trim() === '') {
        const selectedStaff = staffMembers?.find(staff => staff.id.toString() === selectedStaffId);
        if (selectedStaff) {
          processedData.orderManager = selectedStaff.name;
        }
      }
      
      // 공급업체 정보가 없으면 선택된 공급업체에서 가져옴
      if (!processedData.company || processedData.company.trim() === '') {
        const selectedSupplier = suppliers?.find(supplier => supplier.id.toString() === selectedSupplierId);
        if (selectedSupplier) {
          processedData.company = selectedSupplier.name;
        }
      }
      
      await createOrderMutation.mutateAsync(processedData);
    } catch (error) {
      console.error("폼 제출 오류:", error);
    }
  };

  // 자재 목록 변경 핸들러
  const handleMaterialsChange = (materials: MaterialItem[]) => {
    form.setValue('materials', materials, { shouldValidate: true });
  };

  // 미리보기 버튼 핸들러
  const handlePreview = async () => {
    const formState = form.getValues();
    
    // 발주담당자와 공급업체 선택 여부 확인
    if (!selectedStaffId) {
      toast({
        title: "발주담당자 필요",
        description: "발주담당자를 선택해주세요.",
        variant: "destructive",
      });
      return;
    }
    
    if (!selectedSupplierId) {
      toast({
        title: "공급업체 필요",
        description: "공급업체를 선택해주세요.",
        variant: "destructive",
      });
      return;
    }
    
    // 폼 유효성 검사
    const isValid = await form.trigger();
    if (!isValid) {
      toast({
        title: "입력 오류",
        description: "모든 필수 항목을 올바르게 입력해주세요.",
        variant: "destructive",
      });
      return;
    }
    
    // 필수 데이터 확인 및 업데이트
    const processedData = { ...formState };
    
    // 발주담당자 정보가 없으면 선택된 스태프에서 가져옴
    if (!processedData.orderManager || processedData.orderManager.trim() === '') {
      const selectedStaff = staffMembers?.find(staff => staff.id.toString() === selectedStaffId);
      if (selectedStaff) {
        processedData.orderManager = selectedStaff.name;
      }
    }
    
    // 공급업체 정보가 없으면 선택된 공급업체에서 가져옴
    if (!processedData.company || processedData.company.trim() === '') {
      const selectedSupplier = suppliers?.find(supplier => supplier.id.toString() === selectedSupplierId);
      if (selectedSupplier) {
        processedData.company = selectedSupplier.name;
      }
    }
    
    // 현재 선택된 공급업체 정보 가져오기
    const currentSupplier = suppliers?.find(supplier => supplier.id.toString() === selectedSupplierId);
    const supplierInfo = currentSupplier ? {
      supplier: currentSupplier.id.toString(),
      company: currentSupplier.name
    } : undefined;
    
    if (!currentOrderId) {
      // 발주서가 아직 저장되지 않은 경우 먼저 저장
      try {
        const result = await createOrderMutation.mutateAsync(processedData);
        setCurrentOrderId(result.id);
        // 공급업체 정보 포함하여 PDF 생성
        await generatePdf(result.id, supplierInfo);
        setIsPreviewModalOpen(true);
      } catch (error) {
        toast({
          title: "발주서 저장 실패",
          description: error instanceof Error ? error.message : "발주서 저장 중 오류가 발생했습니다.",
          variant: "destructive",
        });
      }
    } else {
      // 기존 발주서인 경우도 공급업체 정보 업데이트하여 PDF 생성
      try {
        await generatePdf(currentOrderId, supplierInfo);
        setIsPreviewModalOpen(true);
      } catch (error) {
        console.error("PDF 미리보기 생성 오류:", error);
        toast({
          title: "PDF 생성 실패",
          description: "미리보기를 위한 PDF 생성 중 오류가 발생했습니다.",
          variant: "destructive",
        });
      }
    }
  };

  // PDF 다운로드 핸들러
  const handleDownloadPDF = async () => {
    const formState = form.getValues();
    
    // 발주담당자와 공급업체 선택 여부 확인
    if (!selectedStaffId) {
      toast({
        title: "발주담당자 필요",
        description: "발주담당자를 선택해주세요.",
        variant: "destructive",
      });
      return;
    }
    
    if (!selectedSupplierId) {
      toast({
        title: "공급업체 필요",
        description: "공급업체를 선택해주세요.",
        variant: "destructive",
      });
      return;
    }
    
    // 폼 유효성 검사
    const isValid = await form.trigger();
    if (!isValid) {
      toast({
        title: "입력 오류",
        description: "모든 필수 항목을 올바르게 입력해주세요.",
        variant: "destructive",
      });
      return;
    }
    
    setIsLoading(true);
    
    try {
      // 필수 데이터 확인 및 업데이트
      const processedData = { ...formState };
      
      // 발주담당자 정보가 없으면 선택된 스태프에서 가져옴
      if (!processedData.orderManager || processedData.orderManager.trim() === '') {
        const selectedStaff = staffMembers?.find(staff => staff.id.toString() === selectedStaffId);
        if (selectedStaff) {
          processedData.orderManager = selectedStaff.name;
        }
      }
      
      // 공급업체 정보가 없으면 선택된 공급업체에서 가져옴
      if (!processedData.company || processedData.company.trim() === '') {
        const selectedSupplier = suppliers?.find(supplier => supplier.id.toString() === selectedSupplierId);
        if (selectedSupplier) {
          processedData.company = selectedSupplier.name;
        }
      }
      
      // 현재 선택된 공급업체 정보 가져오기
      const currentSupplier = suppliers?.find(supplier => supplier.id.toString() === selectedSupplierId);
      const supplierInfo = currentSupplier ? {
        supplier: currentSupplier.id.toString(),
        company: currentSupplier.name
      } : undefined;
      
      // 발주서가 아직 저장되지 않은 경우 먼저 저장
      if (!currentOrderId) {
        const result = await createOrderMutation.mutateAsync(processedData);
        setCurrentOrderId(result.id);
        // 공급업체 정보 포함하여 PDF 생성
        await generatePdf(result.id, supplierInfo);
        downloadPdf(result.id);
      } else {
        // 기존 발주서인 경우도 공급업체 정보 업데이트하여 PDF 생성
        await generatePdf(currentOrderId, supplierInfo);
        downloadPdf(currentOrderId);
      }
      
      toast({
        title: "PDF 다운로드",
        description: "발주서 PDF가 다운로드 되었습니다.",
      });
    } catch (error) {
      toast({
        title: "PDF 생성 실패",
        description: error instanceof Error ? error.message : "PDF 생성 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // 이메일 전송 모달 핸들러
  const handleEmailModal = async () => {
    const formState = form.getValues();
    
    // 발주담당자와 공급업체 선택 여부 확인
    if (!selectedStaffId) {
      toast({
        title: "발주담당자 필요",
        description: "발주담당자를 선택해주세요.",
        variant: "destructive",
      });
      return;
    }
    
    if (!selectedSupplierId) {
      toast({
        title: "공급업체 필요",
        description: "공급업체를 선택해주세요.",
        variant: "destructive",
      });
      return;
    }
    
    // 폼 유효성 검사
    const isValid = await form.trigger();
    if (!isValid) {
      toast({
        title: "입력 오류",
        description: "모든 필수 항목을 올바르게 입력해주세요.",
        variant: "destructive",
      });
      return;
    }
    
    // 필수 데이터 확인 및 업데이트
    const processedData = { ...formState };
    
    // 발주담당자 정보가 없으면 선택된 스태프에서 가져옴
    if (!processedData.orderManager || processedData.orderManager.trim() === '') {
      const selectedStaff = staffMembers?.find(staff => staff.id.toString() === selectedStaffId);
      if (selectedStaff) {
        processedData.orderManager = selectedStaff.name;
      }
    }
    
    // 공급업체 정보가 없으면 선택된 공급업체에서 가져옴
    if (!processedData.company || processedData.company.trim() === '') {
      const selectedSupplier = suppliers?.find(supplier => supplier.id.toString() === selectedSupplierId);
      if (selectedSupplier) {
        processedData.company = selectedSupplier.name;
      }
    }
    
    // 현재 선택된 공급업체 정보 가져오기
    const currentSupplier = suppliers?.find(supplier => supplier.id.toString() === selectedSupplierId);
    const supplierInfo = currentSupplier ? {
      supplier: currentSupplier.id.toString(),
      company: currentSupplier.name
    } : undefined;
    
    // 발주서가 아직 저장되지 않은 경우 먼저 저장
    if (!currentOrderId) {
      try {
        const result = await createOrderMutation.mutateAsync(processedData);
        setCurrentOrderId(result.id);
        // 공급업체 정보 포함하여 PDF 생성
        await generatePdf(result.id, supplierInfo);
        // 이메일 모달 열기
        setIsEmailModalOpen(true);
      } catch (error) {
        toast({
          title: "발주서 저장 실패",
          description: error instanceof Error ? error.message : "발주서 저장 중 오류가 발생했습니다.",
          variant: "destructive",
        });
      }
    } else {
      // 기존 발주서인 경우도 공급업체 정보 업데이트하여 PDF 생성
      await generatePdf(currentOrderId, supplierInfo);
      // 이메일 모달 열기
      setIsEmailModalOpen(true);
    }
  };
  
  // PDF 파일 업로드 및 자재 정보 추출 핸들러
  const handleUploadPDF = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) {
      return;
    }
    
    const file = e.target.files[0];
    
    // PDF 파일 형식 확인
    if (file.type !== 'application/pdf') {
      toast({
        title: "파일 형식 오류",
        description: "PDF 파일만 업로드할 수 있습니다.",
        variant: "destructive",
      });
      return;
    }
    
    // 파일 크기 제한 (10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "파일 크기 오류",
        description: "파일 크기는 10MB 이하여야 합니다.",
        variant: "destructive",
      });
      return;
    }
    
    setUploadLoading(true);
    
    try {
      const formData = new FormData();
      formData.append('pdfFile', file);
      
      const response = await fetch('/api/upload-pdf', {
        method: 'POST',
        body: formData
      });
      
      const result = await response.json();
      
      if (result.success) {
        // 추출된 자재 정보 처리
        if (result.materials && result.materials.length > 0) {
          // ID 추가
          const materialsWithId = result.materials.map((material: Omit<MaterialItem, 'id'>) => ({
            ...material,
            id: uuidv4()
          }));
          
          setExtractedMaterials(materialsWithId);
          
          // 기존 자재 목록과 병합
          const currentMaterials = form.getValues('materials');
          
          // 자재명+규격이 중복되지 않도록 필터링
          const uniqueMaterials = [...currentMaterials];
          
          materialsWithId.forEach((newMaterial: MaterialItem) => {
            // 이미 같은 자재명+규격이 있는지 확인
            const isDuplicate = uniqueMaterials.some(
              existingMaterial => 
                existingMaterial.name === newMaterial.name && 
                existingMaterial.spec === newMaterial.spec
            );
            
            // 중복이 아니면 추가
            if (!isDuplicate) {
              uniqueMaterials.push(newMaterial);
            }
          });
          
          // 폼 업데이트
          form.setValue('materials', uniqueMaterials, { shouldValidate: true });
          
          toast({
            title: "자재 정보 추출 완료",
            description: `PDF 파일에서 ${result.materials.length}개의 자재 정보가 추출되었습니다.`,
          });
        } else {
          toast({
            title: "자재 정보 없음",
            description: "PDF 파일에서 자재 정보를 찾을 수 없습니다.",
          });
        }
      } else {
        toast({
          title: "자재 정보 추출 실패",
          description: result.message || "PDF 파일 분석 중 오류가 발생했습니다.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("PDF 업로드 오류:", error);
      toast({
        title: "PDF 업로드 실패",
        description: "PDF 파일 업로드 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    } finally {
      setUploadLoading(false);
      // 파일 입력 필드 초기화
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="bg-card rounded-lg shadow-md p-6">
      <div className="mb-6 border-b border-border pb-4">
        <h2 className="text-2xl font-semibold ">자재 발주서 작성</h2>
        <p className="text-muted-foreground mt-1">필요한 자재를 선택하고 발주서를 작성해 주세요.</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="orderDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="block text-sm font-medium">발주일</FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      className="w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
                      {...field}
                    />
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
                  <FormLabel className="block text-sm font-medium">현장명</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="예: 춘천-화천3공구 전기"
                      className="w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div>
              <label className="block text-sm font-medium mb-1">회사 정보</label>
              <div className="relative">
                <Select
                  value={selectedCompanyId}
                  onValueChange={(value) => {
                    setSelectedCompanyId(value);
                    const selectedCompany = companies?.find(c => c.id.toString() === value);
                    if (selectedCompany?.tel) {
                      form.setValue('phone', selectedCompany.tel);
                    }
                  }}
                >
                  <SelectTrigger className="w-full px-3 py-2 border border-border rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary">
                    <SelectValue placeholder="회사 정보 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {companies?.map((company) => (
                      <SelectItem
                        key={company.id}
                        value={company.id.toString()}
                      >
                        {company.name} {company.isDefault === 1 && '(기본)'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {'회사 정보는 "설정 > 회사 정보"에서 관리할 수 있습니다.'}
              </p>
            </div>

            <FormField
              control={form.control}
              name="manager"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="block text-sm font-medium ">현장 담당자</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="현장 담당자 성함"
                      className="w-full px-3 py-2 border border-border rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div>
              <label className="block text-sm font-medium  mb-1">발주담당자 선택</label>
              <div className="relative">
                <Select
                  value={selectedStaffId}
                  onValueChange={(value) => {
                    setSelectedStaffId(value);
                    const selectedStaff = staffMembers?.find(staff => staff.id.toString() === value);
                    if (selectedStaff) {
                      form.setValue('orderManager', selectedStaff.name);
                      if (selectedStaff.phone) {
                        form.setValue('phone', selectedStaff.phone);
                      }
                    }
                  }}
                >
                  <SelectTrigger className="w-full px-3 py-2 border border-border rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary">
                    <SelectValue placeholder="발주담당자 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {staffMembers?.map((staff) => (
                      <SelectItem
                        key={staff.id}
                        value={staff.id.toString()}
                      >
                        {staff.name} ({staff.position})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {'발주담당자는 "설정 > 발주담당자 관리"에서 관리할 수 있습니다.'}
              </p>
            </div>
            
            {/* 발주담당자 정보를 저장하기 위한 Hidden 필드 */}
            <FormField
              control={form.control}
              name="orderManager"
              render={({ field }) => (
                <FormItem className="hidden">
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="block text-sm font-medium ">전화번호</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="010-0000-0000"
                      className="w-full px-3 py-2 border border-border rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div>
              <label className="block text-sm font-medium  mb-1">공급업체 선택</label>
              <div className="relative">
                <Select
                  value={selectedSupplierId}
                  onValueChange={(value) => {
                    setSelectedSupplierId(value);
                    const selectedSupplier = suppliers?.find(supplier => supplier.id.toString() === value);
                    if (selectedSupplier) {
                      form.setValue('company', selectedSupplier.name);
                      if (selectedSupplier.email) {
                        form.setValue('email', selectedSupplier.email);
                      }
                    }
                  }}
                >
                  <SelectTrigger className="w-full px-3 py-2 border border-border rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary">
                    <SelectValue placeholder="공급업체 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers?.map((supplier) => (
                      <SelectItem
                        key={supplier.id}
                        value={supplier.id.toString()}
                      >
                        {supplier.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {'공급업체는 "설정 > 공급업체 관리"에서 관리할 수 있습니다.'}
              </p>
            </div>
            
            {/* 공급업체 정보를 저장하기 위한 Hidden 필드 */}
            <FormField
              control={form.control}
              name="company"
              render={({ field }) => (
                <FormItem className="hidden">
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="block text-sm font-medium ">발송 이메일</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="example@example.com"
                      className="w-full px-3 py-2 border border-border rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <FormLabel className="text-lg font-medium ">자재 목록</FormLabel>
              
              <div className="relative inline-block">
                <input 
                  type="file" 
                  id="pdf-upload" 
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                  accept=".pdf" 
                  onChange={handleUploadPDF}
                  ref={fileInputRef}
                  disabled={uploadLoading}
                />
                <Button 
                  type="button" 
                  variant="outline" 
                  className="flex items-center gap-2"
                  disabled={uploadLoading}
                >
                  {uploadLoading ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      분석 중...
                    </>
                  ) : (
                    <>
                      <FileText className="h-4 w-4" />
                      PDF에서 자재 추출
                    </>
                  )}
                </Button>
              </div>
            </div>
            
            {extractedMaterials.length > 0 && (
              <Alert className="mb-4">
                <FileText className="h-4 w-4" />
                <AlertTitle>PDF 자재 정보 추출 완료</AlertTitle>
                <AlertDescription>
                  {extractedMaterials.length}개의 자재 정보가 추출되어 목록에 추가되었습니다.
                </AlertDescription>
              </Alert>
            )}
            
            <FormField
              control={form.control}
              name="materials"
              render={({ field }) => (
                <FormItem>
                  <MaterialsTable 
                    materials={field.value} 
                    onChange={handleMaterialsChange}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="pt-4 border-t border-border mt-8 space-y-6">
            <FormField
              control={form.control}
              name="remarks"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="block text-sm font-medium ">비고 사항</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="추가 요청사항이나 특이사항을 입력하세요"
                      className="w-full px-3 py-2 border border-border rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* VAT 포함/제외 선택 */}
            <FormField
              control={form.control}
              name="vatIncluded"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">부가세 포함</FormLabel>
                    <FormDescription>
                      부가세(VAT 10%)를 총 금액에 포함할지 선택하세요.
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Checkbox
                      checked={field.value === 1}
                      onCheckedChange={(checked) => field.onChange(checked ? 1 : 0)}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {/* 금액 요약 */}
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">소계</span>
                <span className="font-medium">
                  {form.watch('materials').reduce((sum, item) => sum + (item.total || 0), 0).toLocaleString()}원
                </span>
              </div>
              {form.watch('vatIncluded') === 1 && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">부가세 (10%)</span>
                  <span className="font-medium">
                    {form.watch('vatAmount').toLocaleString()}원
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center text-lg font-bold border-t pt-2">
                <span>총 금액</span>
                <span className="text-primary">
                  {form.watch('totalAmount').toLocaleString()}원
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-6">
            <Button
              type="button"
              variant="outline"
              onClick={handleSave}
              disabled={isLoading || createOrderMutation.isPending}
              className="inline-flex items-center"
            >
              <Save className="h-5 w-5 mr-2" />
              저장
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handlePreview}
              disabled={isLoading || createOrderMutation.isPending}
              className="inline-flex items-center"
            >
              <Eye className="h-5 w-5 mr-2" />
              미리보기
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleDownloadPDF}
              disabled={isLoading || createOrderMutation.isPending}
              className="inline-flex items-center"
            >
              <Download className="h-5 w-5 mr-2" />
              PDF 저장
            </Button>
            <Button
              type="button"
              onClick={handleEmailModal}
              disabled={isLoading || createOrderMutation.isPending}
              className="inline-flex items-center"
            >
              <Mail className="h-5 w-5 mr-2" />
              이메일 발송
            </Button>
          </div>
        </form>
      </Form>

      {/* 미리보기 모달 */}
      {currentOrderId && (
        <OrderPreviewModal
          isOpen={isPreviewModalOpen}
          onClose={() => setIsPreviewModalOpen(false)}
          orderId={currentOrderId}
          onDownload={handleDownloadPDF}
        />
      )}

      {/* 이메일 발송 모달 */}
      {currentOrderId && (
        <EmailModal
          isOpen={isEmailModalOpen}
          onClose={() => setIsEmailModalOpen(false)}
          orderId={currentOrderId}
          recipientEmail={form.watch('email')}
          siteName={form.watch('siteName')}
          orderDate={form.watch('orderDate')}
          order={{
            id: currentOrderId,
            orderDate: form.watch('orderDate'),
            siteName: form.watch('siteName'),
            manager: form.watch('manager'),
            orderManager: form.watch('orderManager'),
            phone: form.watch('phone'),
            company: form.watch('company'),
            email: form.watch('email'),
            materials: form.watch('materials'),
            totalAmount: form.watch('totalAmount')
          }}
        />
      )}
    </div>
  );
}

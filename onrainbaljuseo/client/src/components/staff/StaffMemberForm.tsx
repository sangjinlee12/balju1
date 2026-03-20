import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

// 폼 검증 스키마
const formSchema = z.object({
  name: z.string().min(1, "이름은 필수 입력 항목입니다"),
  position: z.string().min(1, "직급은 필수 입력 항목입니다"),
  department: z.string().optional(),
  phone: z.string().min(1, "연락처는 필수 입력 항목입니다"),
  email: z.string().email("올바른 이메일 형식으로 입력해주세요").optional().or(z.literal("")),
});

// 타입 정의
type FormValues = z.infer<typeof formSchema>;

interface StaffMemberFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staffId: number | null;
  onClose: () => void;
}

export function StaffMemberForm({ open, onOpenChange, staffId, onClose }: StaffMemberFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);

  // 폼 초기화
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      position: "",
      department: "",
      phone: "",
      email: ""
    }
  });

  // 발주담당자 상세 정보 조회 (수정 시)
  const { data: staffData, isLoading: isStaffLoading } = useQuery({
    queryKey: ['/api/staff-members', staffId],
    queryFn: () => staffId ? apiRequest('GET', `/api/staff-members/${staffId}`).then(res => res.json()) : null,
    enabled: !!staffId && open, // staffId가 있고 모달이 열렸을 때만 실행
  });

  // 발주담당자 생성 Mutation
  const createMutation = useMutation({
    mutationFn: (data: FormValues) => apiRequest('POST', '/api/staff-members', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff-members'] });
      toast({
        title: "등록 완료",
        description: "발주담당자가 성공적으로 등록되었습니다.",
      });
      handleClose();
    },
    onError: (error) => {
      console.error("발주담당자 등록 오류:", error);
      toast({
        title: "오류",
        description: "발주담당자 등록 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setLoading(false);
    }
  });

  // 발주담당자 수정 Mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: FormValues }) => 
      apiRequest('PUT', `/api/staff-members/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff-members'] });
      queryClient.invalidateQueries({ queryKey: ['/api/staff-members', staffId] });
      toast({
        title: "수정 완료",
        description: "발주담당자 정보가 성공적으로 수정되었습니다.",
      });
      handleClose();
    },
    onError: (error) => {
      console.error("발주담당자 수정 오류:", error);
      toast({
        title: "오류",
        description: "발주담당자 정보 수정 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setLoading(false);
    }
  });

  // 발주담당자 정보 폼에 설정 (수정 시)
  useEffect(() => {
    if (staffData) {
      form.reset({
        name: staffData.name || "",
        position: staffData.position || "",
        department: staffData.department || "",
        phone: staffData.phone || "",
        email: staffData.email || ""
      });
    }
  }, [staffData, form]);

  // 모달 닫기
  const handleClose = () => {
    onClose();
    setTimeout(() => {
      form.reset();
    }, 300);
  };

  // 폼 제출 처리
  const onSubmit = (values: FormValues) => {
    setLoading(true);
    
    if (staffId) {
      // 수정
      updateMutation.mutate({ id: staffId, data: values });
    } else {
      // 신규 등록
      createMutation.mutate(values);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {staffId ? "발주담당자 정보 수정" : "발주담당자 등록"}
          </DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>이름 *</FormLabel>
                  <FormControl>
                    <Input placeholder="이름" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="position"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>직급 *</FormLabel>
                  <FormControl>
                    <Input placeholder="직급" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="department"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>부서</FormLabel>
                  <FormControl>
                    <Input placeholder="부서" {...field} />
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
                    <Input placeholder="연락처 (예: 010-1234-5678)" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>이메일</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="이메일" {...field} />
                  </FormControl>
                  <FormDescription>
                    발주서에 표시될 담당자 이메일입니다. 선택 항목입니다.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" type="button" onClick={handleClose}>
                취소
              </Button>
              <Button type="submit" disabled={loading || isStaffLoading}>
                {loading ? "처리 중..." : (staffId ? "수정" : "등록")}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
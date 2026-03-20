import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter 
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Mail, Paperclip, X, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { sendEmail, EmailData } from "@/lib/pdf-generator";
import { useQuery } from "@tanstack/react-query";

const emailFormSchema = z.object({
  recipientEmail: z.string().email("유효한 이메일 형식이 아닙니다"),
  subject: z.string().min(1, "제목을 입력해주세요"),
  message: z.string().min(1, "이메일 내용을 입력해주세요"),
});

interface OrderType {
  id: number;
  orderDate: string;
  siteName: string;
  manager: string;
  orderManager?: string | null;  // 발주담당자 이름 (null 허용)
  phone?: string;        // 연락처
  company: string;
  supplier?: string;      // supplier는 선택사항으로 변경
  email?: string;
  materials: any[];
  totalAmount: number;
  pdfUrl?: string | null;  // null 허용
}

interface EmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: number;
  recipientEmail?: string;
  siteName?: string;
  orderDate?: string;
  order?: OrderType; // 선택한 발주서 정보 (타입 정의, 선택 사항)
}

export default function EmailModal({ 
  isOpen, 
  onClose, 
  orderId,
  recipientEmail = "",
  siteName = "", 
  orderDate = "",
  order
}: EmailModalProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  
  // 발주서 파일명
  const fileName = `${siteName}_발주서_${orderDate}.pdf`;
  
  // 회사 정보 가져오기 (명시적 타입 정의)
  interface CompanyData {
    name: string;
    address: string;
    tel: string;
    fax: string;
    businessNumber: string;
    stampUrl?: string;
    isDefault: number;
    id: number;
  }
  
  // 회사 정보 가져오기
  const { data: companyData, isLoading: isCompanyLoading } = useQuery<CompanyData>({
    queryKey: ['/api/companies/default'],
    enabled: isOpen, // 모달이 열릴 때만 데이터 요청
  });
  
  // 발주서 정보 다시 가져오기 - 항상 최신 데이터를 사용하기 위해 refetchOnMount와 staleTime 설정 추가
  const { data: orderData, isLoading: isOrderLoading } = useQuery<OrderType>({
    queryKey: [`/api/orders/${orderId}`],
    enabled: isOpen && !!orderId, // 모달이 열릴 때만 데이터 요청
    refetchOnMount: true, // 컴포넌트가 마운트될 때마다 다시 가져오기
    staleTime: 0, // 항상 최신 데이터를 가져오도록 staleTime 0으로 설정
  });
  
  const companyName = companyData?.name || "회사";
  
  // 담당자 정보 (최신 데이터 사용)
  const currentOrder = orderData || order;
  const manager = currentOrder?.orderManager || currentOrder?.manager || "";
  const phone = currentOrder?.phone || "";
  
  // 디버깅용 콘솔 출력
  console.log("이메일 담당자 정보:", { 
    orderId: currentOrder?.id,
    manager,
    orderManager: currentOrder?.orderManager,
    phone,
    orderData: !!orderData
  });
  
  // 기본 이메일 내용 (새로운 형식)
  const defaultEmailContent = `안녕하세요 ${manager} 입니다
첨부된 자재 발주서를 확인해 주시기 바랍니다.
문의사항이 있으시면 연락 부탁드립니다.

담당자: ${manager} ${phone ? `(${phone})` : ""}
감사합니다.
${companyName} 드림`;

  // 폼 설정
  const form = useForm<z.infer<typeof emailFormSchema>>({
    resolver: zodResolver(emailFormSchema),
    defaultValues: {
      recipientEmail: recipientEmail,
      subject: `[${companyName}] 자재 발주서`,
      message: defaultEmailContent,
    },
  });
  
  // 회사 정보와 발주서 정보가 로드되면 폼 필드 업데이트
  useEffect(() => {
    if (companyData && isOpen && (orderData || order)) {
      form.setValue('subject', `[${companyName}] 자재 발주서`);
      form.setValue('message', `안녕하세요 ${manager} 입니다
첨부된 자재 발주서를 확인해 주시기 바랍니다.
문의사항이 있으시면 연락 부탁드립니다.

담당자: ${manager} ${phone ? `(${phone})` : ""}
감사합니다.
${companyName} 드림`);
    }
  }, [companyData, orderData, form, isOpen, manager, phone, companyName, order]);

  // 이메일 발송 핸들러
  const handleSendEmail = async (formData: z.infer<typeof emailFormSchema>) => {
    setIsLoading(true);
    
    try {
      const emailData: EmailData = {
        recipientEmail: formData.recipientEmail,
        subject: formData.subject,
        message: formData.message,
      };
      
      const result = await sendEmail(orderId, emailData);
      
      if (result.success) {
        toast({
          title: "이메일 발송 완료",
          description: "발주서가 성공적으로 이메일로 발송되었습니다.",
        });
        onClose();
      } else {
        toast({
          title: "이메일 발송 실패",
          description: result.message || "이메일 발송 중 오류가 발생했습니다.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "이메일 발송 실패",
        description: error instanceof Error ? error.message : "이메일 발송 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>이메일 발송</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSendEmail)} className="space-y-4">
            <FormField
              control={form.control}
              name="recipientEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="block text-sm font-medium text-gray-700">수신자 이메일</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="example@example.com"
                      disabled={isLoading}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="subject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="block text-sm font-medium text-gray-700">이메일 제목</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="이메일 제목"
                      disabled={isLoading}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="block text-sm font-medium text-gray-700">이메일 내용</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="이메일 내용을 입력하세요"
                      rows={5}
                      disabled={isLoading}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="mb-4 p-3 bg-gray-50 rounded-md flex items-center">
              <Paperclip className="h-5 w-5 text-gray-400 mr-2" />
              <div className="flex-1">
                <p className="text-sm text-gray-700 font-medium">첨부 파일</p>
                <p className="text-sm text-gray-600">{fileName}</p>
              </div>
            </div>
            
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isLoading}
                className="mr-2"
              >
                <X className="h-4 w-4 mr-2" />
                취소
              </Button>
              <Button
                type="submit"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    발송 중...
                  </>
                ) : (
                  <>
                    <Mail className="h-4 w-4 mr-2" />
                    발송하기
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

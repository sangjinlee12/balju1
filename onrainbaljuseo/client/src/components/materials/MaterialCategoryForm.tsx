import { MaterialCategory, materialCategoryValidationSchema } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useState } from "react";
import { apiRequest } from "../../lib/queryClient";
import { useToast } from "@/hooks/use-toast";

// 유효성 검사를 위한 스키마 (기존 스키마 확장)
const formSchema = materialCategoryValidationSchema.extend({
  // 필요한 경우 추가 유효성 검사 규칙 추가
  name: z.string().min(1, "자재명은 필수 입력 항목입니다."),
  unit: z.string().min(1, "단위는 필수 입력 항목입니다."),
});

// 폼 필드 타입
type FormValues = z.infer<typeof formSchema>;

interface MaterialCategoryFormProps {
  category: MaterialCategory | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function MaterialCategoryForm({
  category,
  isOpen,
  onClose,
  onSuccess
}: MaterialCategoryFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditing = !!category;

  // 기본값 설정
  const defaultValues: Partial<FormValues> = {
    name: category?.name || "",
    specification: category?.specification || "",
    unit: category?.unit || "개",
  };

  // 폼 설정
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  // 폼 제출 처리
  const onSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    try {
      if (isEditing && category) {
        // 기존 카테고리 수정
        await apiRequest('PUT', `/api/material-categories/${category.id}`, data);
        toast({
          title: "수정 완료",
          description: "자재 카테고리가 성공적으로 수정되었습니다."
        });
      } else {
        // 새 카테고리 생성
        await apiRequest('POST', '/api/material-categories', data);
        toast({
          title: "생성 완료",
          description: "새 자재 카테고리가 성공적으로 생성되었습니다."
        });
      }
      onSuccess();
    } catch (error) {
      console.error("자재 카테고리 저장 오류:", error);
      toast({
        title: "오류 발생",
        description: "자재 카테고리를 저장하는 중 오류가 발생했습니다.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "자재 카테고리 수정" : "새 자재 카테고리 추가"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-4">
            {/* 자재명 필드 */}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>자재명</FormLabel>
                  <FormControl>
                    <Input placeholder="자재명을 입력하세요" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* 규격 필드 */}
            <FormField
              control={form.control}
              name="specification"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>규격</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="규격을 입력하세요 (선택사항)" 
                      {...field} 
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* 단위 필드 */}
            <FormField
              control={form.control}
              name="unit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>단위</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="단위를 입력하세요 (예: 개, m, EA 등)" 
                      {...field} 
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
                {isSubmitting ? (
                  <>
                    <span className="mr-2">저장 중...</span>
                    <div className="animate-spin h-4 w-4 border-2 border-white border-opacity-50 rounded-full border-t-transparent"></div>
                  </>
                ) : (
                  isEditing ? "수정하기" : "추가하기"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
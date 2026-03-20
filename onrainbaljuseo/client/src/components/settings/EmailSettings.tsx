import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { EmailSetting, emailSettingValidationSchema } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Form,
  FormControl,
  FormDescription,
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
import { Switch } from "@/components/ui/switch";
import { Star, Pencil, Trash2, Plus, Mail, Server, SendHorizonal, HelpCircle } from "lucide-react";
import NaverSmtpHelp from "./NaverSmtpHelp";
import GmailSmtpHelp from "./GmailSmtpHelp";

// 이메일 테스트를 위한 검증 스키마
const emailTestSchema = z.object({
  host: z.string().min(1, "서버 주소를 입력해주세요"),
  port: z.number().min(1, "포트 번호를 입력해주세요"),
  secure: z.number(),
  username: z.string().min(1, "사용자 이름을 입력해주세요"),
  password: z.string().min(1, "비밀번호를 입력해주세요"),
  recipientEmail: z.string().email("유효한 이메일 주소를 입력해주세요"),
});

type EmailSettingFormValues = z.infer<typeof emailSettingValidationSchema>;

export default function EmailSettings() {
  const { toast } = useToast();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isTestDialogOpen, setIsTestDialogOpen] = useState(false);
  const [isHelpDialogOpen, setIsHelpDialogOpen] = useState(false);
  const [isGmailHelpOpen, setIsGmailHelpOpen] = useState(false);
  const [selectedEmailSetting, setSelectedEmailSetting] = useState<EmailSetting | null>(null);

  const PRESETS = {
    gmail: { host: "smtp.gmail.com", port: 587, secure: 0 },
    naver: { host: "smtp.naver.com", port: 465, secure: 1 },
    daum:  { host: "smtp.daum.net",  port: 465, secure: 1 },
  };

  const applyPreset = (form: any, provider: keyof typeof PRESETS) => {
    const p = PRESETS[provider];
    form.setValue("host", p.host);
    form.setValue("port", p.port);
    form.setValue("secure", p.secure);
  };

  // 이메일 설정 목록 조회
  const { data: emailSettings, isLoading } = useQuery<EmailSetting[]>({
    queryKey: ['/api/email-settings'],
  });

  // 이메일 설정 추가 form
  const addForm = useForm<EmailSettingFormValues>({
    resolver: zodResolver(emailSettingValidationSchema),
    defaultValues: {
      host: "",
      port: 465,
      secure: 1,
      username: "",
      password: "",
      senderName: "",
      senderEmail: "",
    },
  });

  // 이메일 설정 수정 form
  const editForm = useForm<EmailSettingFormValues>({
    resolver: zodResolver(emailSettingValidationSchema),
    defaultValues: {
      host: "",
      port: 465,
      secure: 1,
      username: "",
      password: "",
      senderName: "",
      senderEmail: "",
    },
  });

  // 이메일 테스트 form
  const testForm = useForm<z.infer<typeof emailTestSchema>>({
    resolver: zodResolver(emailTestSchema),
    defaultValues: {
      host: "",
      port: 465,
      secure: 1,
      username: "",
      password: "",
      recipientEmail: "",
    },
  });

  // 이메일 설정 추가 mutation
  const addEmailSettingMutation = useMutation({
    mutationFn: async (data: EmailSettingFormValues) => {
      const response = await apiRequest("POST", "/api/email-settings", data);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "이메일 설정 추가 완료",
        description: "이메일 설정이 성공적으로 추가되었습니다.",
      });
      setIsAddDialogOpen(false);
      addForm.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/email-settings'] });
    },
    onError: (error) => {
      toast({
        title: "이메일 설정 추가 실패",
        description: error instanceof Error ? error.message : "이메일 설정 추가 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  // 이메일 설정 수정 mutation
  const updateEmailSettingMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: EmailSettingFormValues }) => {
      const response = await apiRequest("PUT", `/api/email-settings/${id}`, data);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "이메일 설정 수정 완료",
        description: "이메일 설정이 성공적으로 수정되었습니다.",
      });
      setIsEditDialogOpen(false);
      editForm.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/email-settings'] });
    },
    onError: (error) => {
      toast({
        title: "이메일 설정 수정 실패",
        description: error instanceof Error ? error.message : "이메일 설정 수정 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  // 이메일 설정 삭제 mutation
  const deleteEmailSettingMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("DELETE", `/api/email-settings/${id}`, null);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "이메일 설정 삭제 완료",
        description: "이메일 설정이 성공적으로 삭제되었습니다.",
      });
      setIsDeleteDialogOpen(false);
      setSelectedEmailSetting(null);
      queryClient.invalidateQueries({ queryKey: ['/api/email-settings'] });
    },
    onError: (error) => {
      toast({
        title: "이메일 설정 삭제 실패",
        description: error instanceof Error ? error.message : "이메일 설정 삭제 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  // 기본 이메일 설정 mutation
  const setDefaultEmailSettingMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("PUT", `/api/email-settings/${id}/default`, {});
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "기본 이메일 설정 완료",
        description: "기본 이메일 설정이 성공적으로 설정되었습니다.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/email-settings'] });
    },
    onError: (error) => {
      toast({
        title: "기본 이메일 설정 실패",
        description: error instanceof Error ? error.message : "기본 이메일 설정 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  // 이메일 테스트 mutation
  const testEmailMutation = useMutation({
    mutationFn: async (data: z.infer<typeof emailTestSchema>) => {
      const response = await apiRequest("POST", "/api/email-settings/test", data);
      return await response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "이메일 테스트 성공",
        description: data.message || "테스트 이메일이 성공적으로 전송되었습니다.",
      });
      setIsTestDialogOpen(false);
    },
    onError: (error) => {
      toast({
        title: "이메일 테스트 실패",
        description: error instanceof Error ? error.message : "이메일 전송 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  // 이메일 설정 추가 핸들러
  const handleAddEmailSetting = (data: EmailSettingFormValues) => {
    addEmailSettingMutation.mutate(data);
  };

  // 이메일 설정 수정 핸들러
  const handleEditEmailSetting = (data: EmailSettingFormValues) => {
    if (!selectedEmailSetting) return;
    updateEmailSettingMutation.mutate({ id: selectedEmailSetting.id, data });
  };

  // 이메일 설정 삭제 핸들러
  const handleDeleteEmailSetting = () => {
    if (!selectedEmailSetting) return;
    deleteEmailSettingMutation.mutate(selectedEmailSetting.id);
  };

  // 이메일 설정 편집 모달 열기
  const handleOpenEditDialog = (emailSetting: EmailSetting) => {
    setSelectedEmailSetting(emailSetting);
    editForm.reset({
      host: emailSetting.host || "",
      port: emailSetting.port || 465,
      secure: emailSetting.secure || 1,
      username: emailSetting.username || "",
      password: emailSetting.password || "",
      senderName: emailSetting.senderName || "",
      senderEmail: emailSetting.senderEmail || "",
    });
    setIsEditDialogOpen(true);
  };

  // 이메일 설정 삭제 모달 열기
  const handleOpenDeleteDialog = (emailSetting: EmailSetting) => {
    setSelectedEmailSetting(emailSetting);
    setIsDeleteDialogOpen(true);
  };

  // 이메일 테스트 모달 열기
  const handleOpenTestDialog = (emailSetting: EmailSetting) => {
    setSelectedEmailSetting(emailSetting);
    testForm.reset({
      host: emailSetting.host || "",
      port: emailSetting.port || 465,
      secure: emailSetting.secure || 1,
      username: emailSetting.username || "",
      password: emailSetting.password || "",
      recipientEmail: "",
    });
    setIsTestDialogOpen(true);
  };

  // 기본 이메일 설정 핸들러
  const handleSetDefaultEmailSetting = (id: number) => {
    setDefaultEmailSettingMutation.mutate(id);
  };
  
  // 이메일 테스트 핸들러
  const handleTestEmail = (data: z.infer<typeof emailTestSchema>) => {
    testEmailMutation.mutate(data);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setIsGmailHelpOpen(true)}
            className="flex items-center text-red-600 border-red-200 hover:bg-red-50"
          >
            <HelpCircle className="mr-2 h-4 w-4" /> Gmail 설정 도움말
          </Button>
          <Button
            variant="outline"
            onClick={() => setIsHelpDialogOpen(true)}
            className="flex items-center text-green-700 border-green-200 hover:bg-green-50"
          >
            <HelpCircle className="mr-2 h-4 w-4" /> 네이버 설정 도움말
          </Button>
        </div>
        <Button onClick={() => setIsAddDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> 이메일 설정 추가
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-8">
          <p>이메일 설정을 불러오는 중...</p>
        </div>
      ) : emailSettings && emailSettings.length > 0 ? (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>이메일 서버</TableHead>
                <TableHead>계정</TableHead>
                <TableHead>보안</TableHead>
                <TableHead>상태</TableHead>
                <TableHead className="text-right">관리</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {emailSettings.map((emailSetting) => (
                <TableRow key={emailSetting.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center">
                      <Server className="h-4 w-4 mr-2 text-gray-500" />
                      <span>{emailSetting.host}</span>
                      <span className="ml-1 text-gray-500">:{emailSetting.port}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center">
                      <Mail className="h-4 w-4 mr-2 text-gray-500" />
                      <span>{emailSetting.username}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {emailSetting.secure === 1 ? (
                      <Badge variant="outline" className="bg-green-50 text-green-600 border-green-200">
                        SSL/TLS
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-yellow-50 text-yellow-600 border-yellow-200">
                        일반
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {emailSetting.isDefault === 1 ? (
                      <Badge className="bg-primary">기본</Badge>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSetDefaultEmailSetting(emailSetting.id)}
                        title="기본 설정으로 지정"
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
                        onClick={() => handleOpenTestDialog(emailSetting)}
                        title="설정 테스트"
                        className="text-blue-500 hover:text-blue-700"
                      >
                        <SendHorizonal className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenEditDialog(emailSetting)}
                        title="설정 편집"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      {emailSetting.isDefault !== 1 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenDeleteDialog(emailSetting)}
                          title="설정 삭제"
                          className="text-red-500 hover:text-red-700"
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
            <p className="text-muted-foreground">등록된 이메일 설정이 없습니다.</p>
            <p className="text-sm text-muted-foreground mt-2">상단의 '이메일 설정 추가' 버튼을 클릭하여 이메일 서버 설정을 등록해주세요.</p>
          </CardContent>
        </Card>
      )}

      {/* 이메일 설정 추가 다이얼로그 */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>이메일 설정 추가</DialogTitle>
            <DialogDescription>
              발주서 이메일 발송에 사용할 이메일 서버 설정을 추가합니다.
            </DialogDescription>
          </DialogHeader>
          <Form {...addForm}>
            <form onSubmit={addForm.handleSubmit(handleAddEmailSetting)} className="space-y-4">
              {/* 빠른 설정 프리셋 */}
              <div className="flex gap-2 p-3 bg-gray-50 rounded-lg border flex-wrap">
                <span className="text-xs text-muted-foreground self-center mr-1 whitespace-nowrap">빠른 설정:</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-red-600 border-red-200 hover:bg-red-50 flex items-center gap-1"
                  onClick={() => applyPreset(addForm, "gmail")}
                >
                  <Mail className="h-3 w-3" /> Gmail
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-green-700 border-green-200 hover:bg-green-50 flex items-center gap-1"
                  onClick={() => applyPreset(addForm, "naver")}
                >
                  <Mail className="h-3 w-3" /> 네이버
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-yellow-700 border-yellow-200 hover:bg-yellow-50 flex items-center gap-1"
                  onClick={() => applyPreset(addForm, "daum")}
                >
                  <Mail className="h-3 w-3" /> 다음(Daum)
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={addForm.control}
                  name="host"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>서버 주소</FormLabel>
                      <FormControl>
                        <Input placeholder="smtp.example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={addForm.control}
                  name="port"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>포트</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="465"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 465)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={addForm.control}
                name="secure"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel>보안 연결 (SSL/TLS) 사용</FormLabel>
                      <FormDescription>
                        SSL/TLS 보안 연결을 사용합니다
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value === 1}
                        onCheckedChange={(checked) => field.onChange(checked ? 1 : 0)}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={addForm.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>사용자 이름</FormLabel>
                    <FormControl>
                      <Input placeholder="username@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={addForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>비밀번호</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="비밀번호"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={addForm.control}
                  name="senderName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>발신자 이름</FormLabel>
                      <FormControl>
                        <Input placeholder="전기공사 주식회사" {...field} value={field.value || ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={addForm.control}
                  name="senderEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>발신자 이메일</FormLabel>
                      <FormControl>
                        <Input placeholder="noreply@example.com" {...field} value={field.value || ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  취소
                </Button>
                <Button type="submit" disabled={addEmailSettingMutation.isPending}>
                  {addEmailSettingMutation.isPending ? "처리 중..." : "저장"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* 이메일 설정 수정 다이얼로그 */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>이메일 설정 수정</DialogTitle>
            <DialogDescription>
              이메일 서버 설정을 수정합니다.
            </DialogDescription>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(handleEditEmailSetting)} className="space-y-4">
              {/* 빠른 설정 프리셋 */}
              <div className="flex gap-2 p-3 bg-gray-50 rounded-lg border flex-wrap">
                <span className="text-xs text-muted-foreground self-center mr-1 whitespace-nowrap">빠른 설정:</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-red-600 border-red-200 hover:bg-red-50 flex items-center gap-1"
                  onClick={() => applyPreset(editForm, "gmail")}
                >
                  <Mail className="h-3 w-3" /> Gmail
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-green-700 border-green-200 hover:bg-green-50 flex items-center gap-1"
                  onClick={() => applyPreset(editForm, "naver")}
                >
                  <Mail className="h-3 w-3" /> 네이버
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-yellow-700 border-yellow-200 hover:bg-yellow-50 flex items-center gap-1"
                  onClick={() => applyPreset(editForm, "daum")}
                >
                  <Mail className="h-3 w-3" /> 다음(Daum)
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="host"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>서버 주소</FormLabel>
                      <FormControl>
                        <Input placeholder="smtp.example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="port"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>포트</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="465"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 465)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={editForm.control}
                name="secure"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel>보안 연결 (SSL/TLS) 사용</FormLabel>
                      <FormDescription>
                        SSL/TLS 보안 연결을 사용합니다
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value === 1}
                        onCheckedChange={(checked) => field.onChange(checked ? 1 : 0)}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>사용자 이름</FormLabel>
                    <FormControl>
                      <Input placeholder="username@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>비밀번호</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="비밀번호 (변경하지 않으려면 비워두세요)"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                    <FormDescription>
                      변경하지 않으려면 비워두세요.
                    </FormDescription>
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="senderName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>발신자 이름</FormLabel>
                      <FormControl>
                        <Input placeholder="전기공사 주식회사" {...field} value={field.value || ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="senderEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>발신자 이메일</FormLabel>
                      <FormControl>
                        <Input placeholder="noreply@example.com" {...field} value={field.value || ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                  취소
                </Button>
                <Button type="submit" disabled={updateEmailSettingMutation.isPending}>
                  {updateEmailSettingMutation.isPending ? "처리 중..." : "저장"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* 이메일 설정 삭제 다이얼로그 */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>이메일 설정 삭제</DialogTitle>
            <DialogDescription>
              선택한 이메일 설정을 삭제하시겠습니까?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground">
              서버: <span className="font-semibold text-foreground">{selectedEmailSetting?.host}</span>
            </p>
            <p className="text-sm text-muted-foreground">
              계정: <span className="font-semibold text-foreground">{selectedEmailSetting?.username}</span>
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              취소
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDeleteEmailSetting}
              disabled={deleteEmailSettingMutation.isPending}
            >
              {deleteEmailSettingMutation.isPending ? "처리 중..." : "삭제"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* 이메일 설정 테스트 다이얼로그 */}
      <Dialog open={isTestDialogOpen} onOpenChange={setIsTestDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>이메일 설정 테스트</DialogTitle>
            <DialogDescription>
              이메일 서버 설정이 올바르게 작동하는지 테스트합니다. 테스트 이메일을 받을 이메일 주소를 입력해주세요.
            </DialogDescription>
          </DialogHeader>
          <Form {...testForm}>
            <form onSubmit={testForm.handleSubmit(handleTestEmail)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={testForm.control}
                  name="host"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>서버 주소</FormLabel>
                      <FormControl>
                        <Input placeholder="smtp.example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={testForm.control}
                  name="port"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>포트</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="465"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 465)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={testForm.control}
                name="secure"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel>보안 연결 (SSL/TLS) 사용</FormLabel>
                      <FormDescription>
                        SSL/TLS 보안 연결을 사용합니다
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value === 1}
                        onCheckedChange={(checked) => field.onChange(checked ? 1 : 0)}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={testForm.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>사용자 이름</FormLabel>
                    <FormControl>
                      <Input placeholder="username@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={testForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>비밀번호</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="비밀번호"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={testForm.control}
                name="recipientEmail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>테스트 이메일 수신 주소</FormLabel>
                    <FormControl>
                      <Input placeholder="test@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                    <FormDescription>
                      테스트 이메일을 받을 이메일 주소를 입력하세요.
                    </FormDescription>
                  </FormItem>
                )}
              />
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setIsTestDialogOpen(false)}>
                  취소
                </Button>
                <Button type="submit" disabled={testEmailMutation.isPending}>
                  {testEmailMutation.isPending ? "테스트 중..." : "이메일 테스트"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* 네이버 SMTP 도움말 모달 */}
      <NaverSmtpHelp
        isOpen={isHelpDialogOpen}
        onClose={() => setIsHelpDialogOpen(false)}
      />

      {/* Gmail SMTP 도움말 모달 */}
      <GmailSmtpHelp
        isOpen={isGmailHelpOpen}
        onClose={() => setIsGmailHelpOpen(false)}
      />
    </div>
  );
}
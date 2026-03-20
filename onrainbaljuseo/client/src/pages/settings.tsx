import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import CompanySettings from "@/components/settings/CompanySettings";
import SupplierSettings from "@/components/settings/SupplierSettings";
import EmailSettings from "@/components/settings/EmailSettings";
import { StaffSettings } from "@/components/settings/StaffSettings";
import BackupSettings from "@/components/settings/BackupSettings";
import { Link } from "wouter";
import { Stamp, UserCheck } from "lucide-react";

export default function Settings() {
  return (
    <div>
      <main className="container mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800">시스템 설정</h1>
          <p className="text-gray-600">자재 발주 시스템에서 사용되는 기본 설정을 관리합니다.</p>
        </div>

        <Tabs defaultValue="company" className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="company">회사 정보</TabsTrigger>
            <TabsTrigger value="suppliers">공급업체 관리</TabsTrigger>
            <TabsTrigger value="staff">발주담당자</TabsTrigger>
            <TabsTrigger value="email">이메일 설정</TabsTrigger>
            <TabsTrigger value="backup">백업/복원</TabsTrigger>
          </TabsList>

          <TabsContent value="company">
            <Card>
              <CardHeader>
                <CardTitle>회사 정보 관리</CardTitle>
                <CardDescription>발주서에 표시될 회사 정보를 관리합니다. 기본 회사를 설정할 수 있습니다.</CardDescription>
              </CardHeader>
              <CardContent>
                <CompanySettings />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="suppliers">
            <Card>
              <CardHeader>
                <CardTitle>공급업체 관리</CardTitle>
                <CardDescription>자재를 공급하는 업체 정보를 관리합니다.</CardDescription>
              </CardHeader>
              <CardContent>
                <SupplierSettings />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="staff">
            <Card>
              <CardHeader>
                <CardTitle>발주담당자 관리</CardTitle>
                <CardDescription>발주서에 표시될 담당자 정보를 관리합니다.</CardDescription>
              </CardHeader>
              <CardContent>
                <StaffSettings />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="email">
            <Card>
              <CardHeader>
                <CardTitle>이메일 설정</CardTitle>
                <CardDescription>발주서 이메일 발송에 사용할 이메일 서버 설정을 관리합니다.</CardDescription>
              </CardHeader>
              <CardContent>
                <EmailSettings />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="backup">
            <Card>
              <CardHeader>
                <CardTitle>데이터베이스 백업 / 복원</CardTitle>
                <CardDescription>
                  전체 데이터를 JSON 파일로 백업하거나, 이전 백업 파일을 업로드하여 데이터를 복원합니다.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <BackupSettings />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* 전자결재 관리 빠른 이동 */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="border-primary/30 hover:border-primary/60 transition-colors cursor-pointer">
            <Link href="/approval-management">
              <CardContent className="pt-5 pb-5 flex items-center gap-4">
                <div className="bg-primary/10 rounded-full p-3">
                  <UserCheck className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="font-semibold">결재자 관리</p>
                  <p className="text-sm text-muted-foreground">기안·검토·승인 담당자 계정 등록</p>
                </div>
              </CardContent>
            </Link>
          </Card>
          <Card className="border-primary/30 hover:border-primary/60 transition-colors cursor-pointer">
            <Link href="/approval-portal">
              <CardContent className="pt-5 pb-5 flex items-center gap-4">
                <div className="bg-primary/10 rounded-full p-3">
                  <Stamp className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="font-semibold">전자결재 포털</p>
                  <p className="text-sm text-muted-foreground">결재 담당자 로그인 및 결재 처리</p>
                </div>
              </CardContent>
            </Link>
          </Card>
        </div>
      </main>
    </div>
  );
}

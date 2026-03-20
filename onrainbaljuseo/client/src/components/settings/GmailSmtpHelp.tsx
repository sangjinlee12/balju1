import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface GmailSmtpHelpProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function GmailSmtpHelp({ isOpen, onClose }: GmailSmtpHelpProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Gmail SMTP 설정 안내</DialogTitle>
          <DialogDescription>
            Gmail 계정으로 이메일을 발송하기 위한 설정 방법입니다.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4 text-sm">
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3 text-yellow-800 text-xs">
            ⚠️ Gmail은 일반 계정 비밀번호 대신 <strong>앱 비밀번호</strong>를 사용해야 합니다. 2단계 인증이 활성화되어 있어야 합니다.
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-primary">1. Google 2단계 인증 활성화</h3>
            <ol className="list-decimal pl-6 space-y-1 text-muted-foreground">
              <li><a href="https://myaccount.google.com/security" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Google 계정 보안 설정</a>으로 이동합니다.</li>
              <li><span className="font-medium">2단계 인증</span>을 찾아 클릭합니다.</li>
              <li>안내에 따라 2단계 인증을 활성화합니다.</li>
            </ol>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-primary">2. 앱 비밀번호 생성</h3>
            <ol className="list-decimal pl-6 space-y-1 text-muted-foreground">
              <li><a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Google 앱 비밀번호 페이지</a>로 이동합니다.</li>
              <li>앱 선택: <span className="font-medium">메일</span>, 기기 선택: <span className="font-medium">기타(직접 입력)</span> → 이름 입력 후 <span className="font-medium">생성</span>을 클릭합니다.</li>
              <li>생성된 <span className="font-medium">16자리 앱 비밀번호</span>를 복사합니다. (공백 없이 입력)</li>
              <li>이 비밀번호를 이메일 설정의 <span className="font-medium">비밀번호 칸</span>에 입력합니다.</li>
            </ol>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-primary">3. SMTP 서버 설정값</h3>
            <div className="bg-gray-50 p-4 rounded-md space-y-2">
              <p className="font-medium">Gmail SMTP 서버 정보:</p>
              <ul className="list-disc pl-6 text-muted-foreground">
                <li>서버 주소: <span className="font-medium text-primary">smtp.gmail.com</span></li>
                <li>포트: <span className="font-medium">587</span> (STARTTLS · 권장)</li>
                <li>또는 포트: <span className="font-medium">465</span> (SSL/TLS)</li>
                <li>보안 연결: <span className="font-medium">포트 587 → 비활성 / 포트 465 → SSL/TLS 활성</span></li>
                <li>사용자 이름: <span className="font-medium">Gmail 전체 주소 (user@gmail.com)</span></li>
                <li>비밀번호: <span className="font-medium">앱 비밀번호</span> (일반 비밀번호 ✗)</li>
              </ul>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-primary">추가 도움말</h3>
            <p className="text-muted-foreground">
              더 자세한 정보는{" "}
              <a
                href="https://support.google.com/mail/answer/7126229"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                Gmail SMTP 공식 가이드
              </a>
              를 참조하세요.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" onClick={onClose} className="mt-4">
            확인
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

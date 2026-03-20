import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface NaverSmtpHelpProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function NaverSmtpHelp({ isOpen, onClose }: NaverSmtpHelpProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle>네이버 메일 SMTP 설정 안내</DialogTitle>
          <DialogDescription>
            네이버 SMTP 서버를 사용하기 위한 설정 방법입니다.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4 text-sm">
          <div className="space-y-2">
            <h3 className="font-semibold text-primary">1. 네이버 메일 POP3/SMTP 설정 활성화</h3>
            <ol className="list-decimal pl-6 space-y-1 text-muted-foreground">
              <li>네이버 메일에 접속합니다.</li>
              <li>우측 상단의 <span className="font-medium">환경설정</span>을 클릭합니다.</li>
              <li><span className="font-medium">POP3/IMAP 설정</span>을 선택합니다.</li>
              <li><span className="font-medium">POP3/SMTP 사용</span>에서 <span className="font-medium">사용함</span>으로 설정합니다.</li>
              <li><span className="font-medium">원본 저장</span> 옵션을 선택하시면 발송한 메일이 네이버 메일에도 보관됩니다.</li>
              <li>설정 변경 후 <span className="font-medium">확인</span> 버튼을 클릭하여 저장합니다.</li>
            </ol>
          </div>
          
          <div className="space-y-2">
            <h3 className="font-semibold text-primary">2. 앱 비밀번호 생성 (필수)</h3>
            <p className="text-muted-foreground">네이버는 보안을 위해 SMTP 서버 접속 시 일반 비밀번호가 아닌 <span className="font-medium">앱 비밀번호</span>를 요구합니다.</p>
            <ol className="list-decimal pl-6 space-y-1 text-muted-foreground">
              <li>네이버 메일 <span className="font-medium">환경설정 &gt; POP3/IMAP 설정</span> 페이지로 이동합니다.</li>
              <li><span className="font-medium">앱 비밀번호</span> 부분을 찾습니다.</li>
              <li><span className="font-medium">생성하기</span> 버튼을 클릭합니다.</li>
              <li>생성된 앱 비밀번호를 복사하여 이메일 설정의 비밀번호 칸에 입력합니다.</li>
              <li>이 비밀번호는 SMTP 연결용으로만 사용됩니다.</li>
            </ol>
          </div>
          
          <div className="space-y-2">
            <h3 className="font-semibold text-primary">3. 올바른 이메일 설정</h3>
            <div className="bg-gray-50 p-4 rounded-md space-y-2">
              <p className="font-medium">네이버 SMTP 서버 정보:</p>
              <ul className="list-disc pl-6 text-muted-foreground">
                <li>서버 주소: <span className="font-medium">smtp.naver.com</span></li>
                <li>포트: <span className="font-medium">465</span> (SSL/TLS 사용 시)</li>
                <li>또는 포트: <span className="font-medium">587</span> (STARTTLS 사용 시)</li>
                <li>보안 연결: <span className="font-medium">SSL/TLS</span> 사용</li>
                <li>사용자 이름: <span className="font-medium">네이버 이메일 전체 주소(user@naver.com)</span></li>
                <li>비밀번호: <span className="font-medium">앱 비밀번호</span> (일반 비밀번호 아님)</li>
              </ul>
            </div>
          </div>
          
          <div className="space-y-2">
            <h3 className="font-semibold text-primary">추가 도움말</h3>
            <p className="text-muted-foreground">
              더 자세한 정보는 <a href="https://help.naver.com/service/5639/contents/18285?lang=ko" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">네이버 메일 POP3/SMTP 설정 도움말</a>을 참조하세요.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button 
            type="button" 
            onClick={onClose}
            className="mt-4"
          >
            확인
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
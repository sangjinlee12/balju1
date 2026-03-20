import { useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Download,
  Upload,
  DatabaseBackup,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  FileJson,
  ShieldCheck,
  Github,
  Settings2,
  CloudUpload,
  Eye,
  EyeOff,
} from "lucide-react";

interface RestoreResult {
  success: boolean;
  message: string;
  exportedAt?: string;
  restored?: Record<string, number>;
}

interface GithubConfig {
  configured: boolean;
  repoUrl?: string;
  branch?: string;
  tokenMasked?: string;
}

const LABEL_MAP: Record<string, string> = {
  companies: "회사 정보",
  suppliers: "공급업체",
  emailSettings: "이메일 설정",
  materialCategories: "자재 카테고리",
  staffMembers: "발주담당자",
  approvers: "결재자",
  orders: "발주서",
};

export default function BackupSettings() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [restoreResult, setRestoreResult] = useState<RestoreResult | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // GitHub 폼 상태
  const [ghRepoUrl, setGhRepoUrl] = useState("");
  const [ghToken, setGhToken] = useState("");
  const [ghBranch, setGhBranch] = useState("main");
  const [showToken, setShowToken] = useState(false);
  const [ghFormOpen, setGhFormOpen] = useState(false);
  const [pushLog, setPushLog] = useState("");

  // GitHub 현재 설정 조회
  const { data: ghConfig, refetch: refetchGhConfig } = useQuery<GithubConfig>({
    queryKey: ["/api/github/config"],
  });

  // ─── 백업 내보내기 ─────────────────────────────
  const handleExport = () => {
    window.location.href = "/api/backup/export";
    toast({ title: "백업 다운로드 시작", description: "백업 파일이 다운로드됩니다." });
  };

  // ─── 백업 복원 ─────────────────────────────────
  const restoreMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("backup", file);
      const res = await fetch("/api/backup/restore", { method: "POST", body: formData });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "복원 중 오류가 발생했습니다.");
      }
      return res.json() as Promise<RestoreResult>;
    },
    onSuccess: (data) => {
      setRestoreResult(data);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      queryClient.invalidateQueries();
      toast({ title: "복원 완료", description: data.message });
    },
    onError: (error: Error) => {
      toast({ title: "복원 실패", description: error.message, variant: "destructive" });
    },
  });

  // ─── GitHub 설정 저장 ──────────────────────────
  const saveGhConfigMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/github/config", {
        repoUrl: ghRepoUrl,
        token: ghToken,
        branch: ghBranch,
      });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "GitHub 설정 저장 완료" });
      setGhToken("");
      setGhFormOpen(false);
      refetchGhConfig();
    },
    onError: (e: Error) => toast({ title: "저장 실패", description: e.message, variant: "destructive" }),
  });

  // ─── GitHub 푸시 ───────────────────────────────
  const pushMutation = useMutation({
    mutationFn: async () => {
      setPushLog("");
      const res = await apiRequest("POST", "/api/github/push", {});
      return res.json();
    },
    onSuccess: (data) => {
      setPushLog(data.message);
      toast({ title: data.success ? "업로드 완료" : "업로드 실패", description: data.message, variant: data.success ? "default" : "destructive" });
    },
    onError: (e: Error) => {
      setPushLog(e.message);
      toast({ title: "업로드 실패", description: e.message, variant: "destructive" });
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) { setSelectedFile(file); setRestoreResult(null); }
  };

  return (
    <div className="space-y-6">

      {/* ── 백업 내보내기 ─────────────────────────── */}
      <div className="rounded-xl border border-border p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <DatabaseBackup className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">백업 내보내기</h3>
            <p className="text-xs text-muted-foreground">현재 데이터 전체를 JSON 파일로 다운로드합니다.</p>
          </div>
        </div>
        <div className="bg-muted/40 rounded-lg p-4">
          <p className="text-xs font-medium text-muted-foreground mb-2">백업에 포함되는 데이터:</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {Object.values(LABEL_MAP).map((label) => (
              <div key={label} className="flex items-center gap-1.5 text-xs text-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />{label}
              </div>
            ))}
          </div>
        </div>
        <Button onClick={handleExport} className="gap-2 w-full sm:w-auto">
          <Download className="h-4 w-4" /> 백업 파일 다운로드
        </Button>
      </div>

      {/* ── 백업 복원 ─────────────────────────────── */}
      <div className="rounded-xl border border-border p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-orange-100 flex items-center justify-center">
            <Upload className="h-5 w-5 text-orange-600" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">백업 복원</h3>
            <p className="text-xs text-muted-foreground">JSON 백업 파일을 업로드하여 데이터를 복원합니다.</p>
          </div>
        </div>
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 flex gap-2">
          <AlertTriangle className="h-4 w-4 text-orange-500 shrink-0 mt-0.5" />
          <p className="text-xs text-orange-800">복원 시 기존 데이터와 병합됩니다. 같은 ID의 항목은 덮어쓰기되고, 없는 항목은 새로 추가됩니다.</p>
        </div>
        <div
          className="border-2 border-dashed border-border rounded-lg p-6 flex flex-col items-center gap-3 cursor-pointer hover:border-primary/50 hover:bg-muted/20 transition-colors"
          onClick={() => fileInputRef.current?.click()}
        >
          <FileJson className="h-10 w-10 text-muted-foreground/50" />
          {selectedFile ? (
            <div className="text-center">
              <p className="text-sm font-medium">{selectedFile.name}</p>
              <p className="text-xs text-muted-foreground">{(selectedFile.size / 1024).toFixed(1)} KB</p>
            </div>
          ) : (
            <div className="text-center">
              <p className="text-sm text-muted-foreground">클릭하여 JSON 백업 파일 선택</p>
              <p className="text-xs text-muted-foreground/70">최대 50MB</p>
            </div>
          )}
          <input ref={fileInputRef} type="file" accept=".json,application/json" className="hidden" onChange={handleFileChange} />
        </div>
        <Button
          onClick={() => selectedFile && restoreMutation.mutate(selectedFile)}
          disabled={!selectedFile || restoreMutation.isPending}
          variant="outline"
          className="gap-2 w-full sm:w-auto border-orange-300 text-orange-700 hover:bg-orange-50"
        >
          {restoreMutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> 복원 중...</> : <><Upload className="h-4 w-4" /> 복원 시작</>}
        </Button>
        {restoreResult?.success && restoreResult.restored && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <p className="text-sm font-medium text-green-800">{restoreResult.message}</p>
            </div>
            {restoreResult.exportedAt && (
              <p className="text-xs text-green-700">백업 생성일: {new Date(restoreResult.exportedAt).toLocaleString("ko-KR")}</p>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {Object.entries(restoreResult.restored).map(([key, count]) => (
                <div key={key} className="bg-white rounded-md border border-green-200 px-3 py-2">
                  <p className="text-xs text-muted-foreground">{LABEL_MAP[key] ?? key}</p>
                  <p className="text-sm font-bold text-green-700">{count}건</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── GitHub 업로드 ─────────────────────────── */}
      <div className="rounded-xl border border-border p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gray-900/10 flex items-center justify-center">
              <Github className="h-5 w-5 text-gray-800" />
            </div>
            <div>
              <h3 className="font-semibold text-sm">GitHub 자동 업로드</h3>
              <p className="text-xs text-muted-foreground">코드를 GitHub에 푸시하여 다른 호스팅으로 이전할 수 있습니다.</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setGhFormOpen(!ghFormOpen)} className="gap-1">
            <Settings2 className="h-4 w-4" /> 설정
          </Button>
        </div>

        {/* 현재 설정 표시 */}
        {ghConfig?.configured && !ghFormOpen && (
          <div className="bg-muted/40 rounded-lg p-3 flex items-center justify-between">
            <div className="space-y-0.5">
              <p className="text-xs font-medium">저장소: <span className="text-primary">{ghConfig.repoUrl}</span></p>
              <p className="text-xs text-muted-foreground">브랜치: {ghConfig.branch} · 토큰: {ghConfig.tokenMasked}</p>
            </div>
          </div>
        )}

        {/* 설정 폼 */}
        {ghFormOpen && (
          <div className="space-y-3 p-4 bg-muted/30 rounded-lg border">
            <div className="space-y-1.5">
              <Label className="text-xs">GitHub 저장소 URL</Label>
              <Input
                placeholder="https://github.com/username/repository"
                value={ghRepoUrl}
                onChange={(e) => setGhRepoUrl(e.target.value)}
                defaultValue={ghConfig?.repoUrl}
              />
              <p className="text-xs text-muted-foreground">예: https://github.com/yourname/ss-order-system</p>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Personal Access Token (PAT)</Label>
              <div className="relative">
                <Input
                  type={showToken ? "text" : "password"}
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                  value={ghToken}
                  onChange={(e) => setGhToken(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowToken(!showToken)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="text-xs text-muted-foreground space-y-1.5 mt-1 bg-yellow-50 border border-yellow-200 rounded p-2">
                <p className="font-medium text-yellow-800">토큰 발급 방법 (권한 필수):</p>
                <p className="text-yellow-700"><strong>Classic 토큰:</strong> GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token → <strong>repo</strong> 전체 체크</p>
                <p className="text-yellow-700"><strong>Fine-grained 토큰:</strong> Fine-grained tokens → Generate → Repository access: 해당 저장소 선택 → Permissions → Contents: <strong>Read and write</strong></p>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">브랜치</Label>
              <Input placeholder="main" value={ghBranch} onChange={(e) => setGhBranch(e.target.value)} />
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => saveGhConfigMutation.mutate()} disabled={saveGhConfigMutation.isPending}>
                {saveGhConfigMutation.isPending ? <><Loader2 className="h-3 w-3 animate-spin" /> 저장 중...</> : "설정 저장"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setGhFormOpen(false)}>취소</Button>
            </div>
          </div>
        )}

        {/* 업로드 안내 */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-1">
          <p className="text-xs font-medium text-blue-800">업로드 시 포함되는 항목:</p>
          <ul className="text-xs text-blue-700 space-y-0.5 list-disc pl-4">
            <li>전체 소스 코드 (서버/클라이언트)</li>
            <li>설정 파일 (package.json, 환경 파일 등)</li>
            <li>데이터 파일 (data/*.json — GitHub 설정 파일 제외)</li>
          </ul>
          <p className="text-xs text-blue-600 mt-1">※ 데이터베이스(PostgreSQL) 데이터는 위의 <strong>백업 내보내기</strong>로 JSON 파일을 받아 새 서버에서 복원하세요.</p>
        </div>

        <Button
          onClick={() => pushMutation.mutate()}
          disabled={!ghConfig?.configured || pushMutation.isPending}
          className="gap-2 w-full sm:w-auto bg-gray-900 hover:bg-gray-700"
        >
          {pushMutation.isPending
            ? <><Loader2 className="h-4 w-4 animate-spin" /> GitHub 업로드 중...</>
            : <><CloudUpload className="h-4 w-4" /> GitHub에 업로드</>}
        </Button>

        {!ghConfig?.configured && (
          <p className="text-xs text-muted-foreground">먼저 오른쪽 위 <strong>설정</strong> 버튼을 눌러 GitHub 저장소를 설정해주세요.</p>
        )}

        {pushLog && (
          <div className={`rounded-lg p-3 text-xs ${pushLog.includes("실패") || pushLog.includes("Error") ? "bg-red-50 border border-red-200 text-red-800" : "bg-green-50 border border-green-200 text-green-800"}`}>
            {pushLog.includes("실패") || pushLog.includes("Error")
              ? <AlertTriangle className="h-3.5 w-3.5 inline mr-1" />
              : <CheckCircle2 className="h-3.5 w-3.5 inline mr-1" />}
            {pushLog}
          </div>
        )}
      </div>

    </div>
  );
}

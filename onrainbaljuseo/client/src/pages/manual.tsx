import { useState } from "react";
import {
  BookOpen, FileText, ClipboardList, Layers, Stamp,
  Settings, ChevronRight, FilePlus, Search, Upload,
  Mail, Download, Edit, Trash2, CheckCircle2, AlertCircle,
  User, Building2, Package, Menu, X
} from "lucide-react";

const sections = [
  { id: "intro",      label: "시작하기",       icon: BookOpen },
  { id: "dashboard",  label: "대시보드",        icon: ClipboardList },
  { id: "new-order",  label: "발주서 작성",     icon: FilePlus },
  { id: "order-list", label: "발주 내역 조회",  icon: Search },
  { id: "material",   label: "자재 카테고리",   icon: Layers },
  { id: "approval",   label: "전자결재",        icon: Stamp },
  { id: "email",      label: "이메일 발송",     icon: Mail },
  { id: "pdf",        label: "PDF 출력",        icon: Download },
  { id: "settings",   label: "설정",            icon: Settings },
];

function Step({ num, children }: { num: number; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold mt-0.5">
        {num}
      </div>
      <div className="text-sm text-foreground leading-relaxed">{children}</div>
    </div>
  );
}

function Tip({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-2.5 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl p-3.5">
      <CheckCircle2 className="h-4 w-4 text-blue-500 flex-shrink-0 mt-0.5" />
      <p className="text-sm text-blue-800 dark:text-blue-200">{children}</p>
    </div>
  );
}

function Warn({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl p-3.5">
      <AlertCircle className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" />
      <p className="text-sm text-amber-800 dark:text-amber-200">{children}</p>
    </div>
  );
}

function SectionTitle({ id, icon: Icon, children }: { id: string; icon: any; children: React.ReactNode }) {
  return (
    <h2 id={id} className="flex items-center gap-2.5 text-xl font-bold text-foreground mb-5 scroll-mt-6">
      <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
        <Icon className="h-4 w-4 text-primary" />
      </div>
      {children}
    </h2>
  );
}

function SubTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-base font-semibold text-foreground mt-6 mb-3">{children}</h3>;
}

function Tag({ children, color = "gray" }: { children: React.ReactNode; color?: string }) {
  const colors: Record<string, string> = {
    blue:   "bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300",
    green:  "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300",
    amber:  "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300",
    red:    "bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300",
    gray:   "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold ${colors[color]}`}>
      {children}
    </span>
  );
}

function KeyboardKey({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="px-2 py-0.5 text-xs font-mono bg-muted border border-border rounded shadow-sm">
      {children}
    </kbd>
  );
}

export default function Manual() {
  const [activeSection, setActiveSection] = useState("intro");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const scrollTo = (id: string) => {
    setActiveSection(id);
    setMobileNavOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="flex min-h-screen bg-muted/30">
      {/* 좌측 목차 (데스크톱) */}
      <aside className="hidden lg:flex flex-col w-56 flex-shrink-0 sticky top-0 h-screen bg-card border-r border-border overflow-y-auto">
        <div className="p-5 border-b border-border">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary" />
            <span className="text-sm font-bold text-foreground">사용설명서</span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">에스에스전력 발주관리시스템</p>
        </div>
        <nav className="flex-1 p-3 space-y-0.5">
          {sections.map((s) => (
            <button
              key={s.id}
              onClick={() => scrollTo(s.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm transition-colors
                ${activeSection === s.id
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
            >
              <s.icon className="h-3.5 w-3.5 flex-shrink-0" />
              {s.label}
            </button>
          ))}
        </nav>
      </aside>

      {/* 모바일 목차 오버레이 */}
      {mobileNavOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMobileNavOpen(false)} />
          <div className="fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border lg:hidden shadow-xl flex flex-col">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" />
                <span className="text-sm font-bold">사용설명서</span>
              </div>
              <button onClick={() => setMobileNavOpen(false)}>
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
              {sections.map((s) => (
                <button
                  key={s.id}
                  onClick={() => scrollTo(s.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left text-sm transition-colors
                    ${activeSection === s.id
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                >
                  <s.icon className="h-3.5 w-3.5 flex-shrink-0" />
                  {s.label}
                </button>
              ))}
            </nav>
          </div>
        </>
      )}

      {/* 본문 */}
      <div className="flex-1 min-w-0">
        {/* 모바일 상단 목차 버튼 */}
        <div className="lg:hidden sticky top-0 z-30 bg-card border-b border-border px-5 py-3 flex items-center gap-3">
          <button
            onClick={() => setMobileNavOpen(true)}
            className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <Menu className="h-4 w-4" />
            목차 열기
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-sm font-semibold text-primary">
            {sections.find(s => s.id === activeSection)?.label}
          </span>
        </div>

        <div className="max-w-3xl px-6 py-8 space-y-14">

          {/* 1. 시작하기 */}
          <section>
            <SectionTitle id="intro" icon={BookOpen}>시작하기</SectionTitle>
            <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
              에스에스전력 자재발주관리시스템은 전기자재 발주서를 작성하고, 전자결재를 진행하며,
              공급업체에 PDF를 이메일로 발송하는 모든 과정을 하나의 화면에서 처리할 수 있는 프로그램입니다.
            </p>

            <SubTitle>화면 구성</SubTitle>
            <div className="grid sm:grid-cols-2 gap-3 mb-5">
              {[
                { icon: ClipboardList, title: "대시보드",     desc: "전체 현황을 한눈에 확인" },
                { icon: FilePlus,      title: "발주서 작성",  desc: "새 발주서 입력 및 저장" },
                { icon: Search,        title: "발주 내역",    desc: "과거 발주서 검색·조회" },
                { icon: Layers,        title: "자재 카테고리",desc: "자재 목록 관리·검색" },
                { icon: Stamp,         title: "전자결재",     desc: "결재 요청 및 승인 처리" },
                { icon: Settings,      title: "설정",         desc: "회사 정보·이메일·거래처 설정" },
              ].map((m, i) => (
                <div key={i} className="flex items-start gap-3 bg-card border border-border rounded-xl p-4">
                  <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <m.icon className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{m.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{m.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <Tip>왼쪽(PC) 또는 상단 메뉴(모바일)에서 원하는 메뉴를 클릭해 이동할 수 있습니다.</Tip>
          </section>

          {/* 2. 대시보드 */}
          <section>
            <SectionTitle id="dashboard" icon={ClipboardList}>대시보드</SectionTitle>
            <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
              로그인 후 처음 보이는 화면으로, 전체 발주 현황과 최근 발주서를 요약해서 보여줍니다.
            </p>

            <SubTitle>통계 카드</SubTitle>
            <div className="space-y-2 mb-5">
              {[
                { label: "전체 발주서",  desc: "지금까지 작성된 발주서 총 건수입니다." },
                { label: "발주 총액",    desc: "모든 발주서 금액의 합계(만원 단위)입니다." },
                { label: "자재 카테고리",desc: "등록된 자재 품목 수입니다." },
                { label: "결재 대기",    desc: "아직 승인 완료되지 않은 발주서 건수입니다." },
              ].map((c, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <ChevronRight className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                  <span className="font-semibold w-28 flex-shrink-0">{c.label}</span>
                  <span className="text-muted-foreground">{c.desc}</span>
                </div>
              ))}
            </div>

            <SubTitle>최근 발주서 테이블</SubTitle>
            <div className="space-y-2.5">
              <Step num={1}>가장 최근에 작성된 발주서 6건이 자동으로 표시됩니다.</Step>
              <Step num={2}><strong>PDF 보기</strong> 버튼(눈 아이콘)으로 발주서를 미리 볼 수 있습니다.</Step>
              <Step num={3}><strong>다운로드</strong> 버튼(화살표 아이콘)으로 PDF 파일을 저장합니다.</Step>
              <Step num={4}>현장명 클릭 또는 오른쪽 화살표 버튼으로 발주서 상세 페이지로 이동합니다.</Step>
            </div>
          </section>

          {/* 3. 발주서 작성 */}
          <section>
            <SectionTitle id="new-order" icon={FilePlus}>발주서 작성</SectionTitle>
            <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
              좌측 메뉴의 <strong>발주서 작성</strong>을 클릭하거나, 대시보드의 <strong>새 발주서 작성</strong> 버튼으로 시작합니다.
            </p>

            <SubTitle>① 기본 정보 입력</SubTitle>
            <div className="space-y-2.5 mb-5">
              <Step num={1}><strong>발주일</strong>: 오늘 날짜가 자동 입력됩니다. 필요시 변경하세요.</Step>
              <Step num={2}><strong>현장명</strong>: 공사 현장 이름을 직접 입력합니다.</Step>
              <Step num={3}><strong>공급업체</strong>: 드롭다운에서 등록된 업체를 선택하거나 직접 입력합니다.</Step>
              <Step num={4}><strong>납기일</strong>: 자재를 받아야 하는 날짜를 선택합니다.</Step>
              <Step num={5}><strong>담당자</strong>: 드롭다운에서 담당 직원을 선택합니다.</Step>
              <Step num={6}><strong>비고</strong>: 특이사항이 있으면 입력합니다. (선택)</Step>
            </div>

            <SubTitle>② 자재 목록 입력</SubTitle>
            <div className="space-y-2.5 mb-4">
              <Step num={1}><strong>품목 검색</strong>: 검색창에 자재 이름을 입력하면 등록된 자재 목록이 자동완성으로 뜹니다. 선택하면 품목명·규격·단위가 자동 입력됩니다.</Step>
              <Step num={2}><strong>수량</strong>을 입력하면 단가와 금액이 자동 계산됩니다.</Step>
              <Step num={3}><strong>행 추가</strong> 버튼(+)으로 자재 항목을 계속 추가합니다.</Step>
              <Step num={4}><strong>행 삭제</strong>: 각 행 오른쪽의 삭제 버튼(휴지통)으로 제거합니다.</Step>
            </div>
            <Tip>자재 목록에 없는 품목은 직접 입력해도 됩니다.</Tip>

            <SubTitle>③ VAT 설정</SubTitle>
            <div className="space-y-2 mb-4">
              <div className="flex items-center gap-3">
                <Tag color="green">VAT 포함</Tag>
                <span className="text-sm text-muted-foreground">공급가에 부가세 10%를 포함하여 합계 금액 계산</span>
              </div>
              <div className="flex items-center gap-3">
                <Tag color="gray">VAT 제외</Tag>
                <span className="text-sm text-muted-foreground">공급가만으로 합계 금액 계산</span>
              </div>
            </div>

            <SubTitle>④ PDF 파일에서 자재 불러오기</SubTitle>
            <div className="space-y-2.5 mb-4">
              <Step num={1}>발주서 작성 화면에서 <strong>PDF 불러오기</strong> 버튼을 클릭합니다.</Step>
              <Step num={2}>기존 발주서 PDF 파일을 선택하면 자재 목록이 자동으로 입력됩니다.</Step>
            </div>

            <SubTitle>⑤ 저장</SubTitle>
            <div className="space-y-2.5">
              <Step num={1}>모든 항목 입력 후 <strong>발주서 저장</strong> 버튼을 클릭합니다.</Step>
              <Step num={2}>저장 완료 후 발주서 상세 페이지로 자동 이동합니다.</Step>
            </div>
          </section>

          {/* 4. 발주 내역 조회 */}
          <section>
            <SectionTitle id="order-list" icon={Search}>발주 내역 조회</SectionTitle>
            <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
              작성된 모든 발주서를 다양한 조건으로 검색하고 조회할 수 있습니다.
            </p>

            <SubTitle>검색·필터 사용법</SubTitle>
            <div className="space-y-2.5 mb-4">
              <Step num={1}><strong>텍스트 검색</strong>: 상단 검색창에 현장명, 업체명, 발주번호 등을 입력합니다.</Step>
              <Step num={2}><strong>담당자 필터</strong>: 드롭다운에서 특정 담당자를 선택합니다.</Step>
              <Step num={3}><strong>연도·월 필터</strong>: 년도와 월을 선택해 기간별로 조회합니다.</Step>
              <Step num={4}><strong>필터 초기화</strong> 버튼을 누르면 모든 조건이 지워집니다.</Step>
            </div>
            <Tip>필터를 조합해서 사용할 수 있습니다. 예: "담당자: 김대식" + "연도: 2026"</Tip>

            <SubTitle>발주서 수정 및 삭제</SubTitle>
            <div className="space-y-2.5">
              <Step num={1}>목록에서 발주서 이름을 클릭해 상세 페이지로 이동합니다.</Step>
              <Step num={2}>상세 페이지에서 <strong>수정</strong> 버튼으로 내용을 변경합니다. 수정 이력이 자동 기록됩니다.</Step>
              <Step num={3}><strong>삭제</strong> 버튼 클릭 시 확인 팝업이 뜨며, 확인 후 영구 삭제됩니다.</Step>
            </div>
          </section>

          {/* 5. 자재 카테고리 */}
          <section>
            <SectionTitle id="material" icon={Layers}>자재 카테고리 관리</SectionTitle>
            <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
              발주서 작성 시 자동완성에 사용되는 자재 마스터 데이터를 관리합니다.
            </p>

            <SubTitle>자재 개별 등록</SubTitle>
            <div className="space-y-2.5 mb-5">
              <Step num={1}>자재 카테고리 페이지에서 <strong>자재 추가</strong> 버튼을 클릭합니다.</Step>
              <Step num={2}>품목명, 규격, 단위, 기준단가를 입력하고 <strong>저장</strong>합니다.</Step>
            </div>

            <SubTitle>엑셀 일괄 등록</SubTitle>
            <div className="space-y-2.5 mb-4">
              <Step num={1}><strong>엑셀 템플릿 다운로드</strong> 버튼으로 양식 파일을 내려받습니다.</Step>
              <Step num={2}>템플릿에 자재 정보를 채워 저장합니다.</Step>
              <Step num={3}><strong>엑셀 업로드</strong> 버튼으로 완성된 파일을 올립니다.</Step>
              <Step num={4}>업로드 완료 후 자재 목록에 자동 반영됩니다.</Step>
            </div>
            <Tip>엑셀 양식의 열 순서를 바꾸지 않도록 주의하세요.</Tip>

            <SubTitle>자재 검색</SubTitle>
            <div className="space-y-2">
              <Step num={1}>상단 검색창에 품목명이나 규격을 입력하면 실시간으로 필터링됩니다.</Step>
              <Step num={2}>카테고리 드롭다운으로 분류별 조회도 가능합니다.</Step>
            </div>
          </section>

          {/* 6. 전자결재 */}
          <section>
            <SectionTitle id="approval" icon={Stamp}>전자결재</SectionTitle>
            <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
              발주서에 대해 <strong>기안 → 검토 → 승인</strong> 3단계 결재를 진행합니다.
              결재 내역은 PDF에도 자동으로 출력됩니다.
            </p>

            <div className="flex items-center gap-2 mb-6 flex-wrap">
              {["기안 (1단계)", "→", "검토 (2단계)", "→", "승인 (3단계)"].map((s, i) => (
                <span key={i} className={i % 2 === 0
                  ? "px-3 py-1 bg-primary/10 text-primary text-sm font-semibold rounded-lg"
                  : "text-muted-foreground text-lg font-bold"
                }>{s}</span>
              ))}
            </div>

            <SubTitle>결재 요청 방법 (기안)</SubTitle>
            <div className="space-y-2.5 mb-5">
              <Step num={1}>발주서 상세 페이지로 이동합니다.</Step>
              <Step num={2}><strong>결재 요청</strong> 버튼을 클릭합니다.</Step>
              <Step num={3}>기안자란에 발주 담당자 이름이 자동 입력됩니다. 필요시 수정합니다.</Step>
              <Step num={4}><strong>기안 완료</strong> 버튼을 클릭하면 1단계가 완료되고 자동으로 검토 단계로 넘어갑니다.</Step>
            </div>

            <SubTitle>결재 포털 접속 (검토·승인자용)</SubTitle>
            <div className="space-y-2.5 mb-5">
              <Step num={1}>좌측 메뉴에서 <strong>전자결재</strong>를 클릭합니다.</Step>
              <Step num={2}>이름과 비밀번호를 입력해 로그인합니다. (관리자에게 비밀번호 문의)</Step>
              <Step num={3}>결재 대기 중인 발주서 목록이 표시됩니다.</Step>
              <Step num={4}>발주서를 선택해 내용을 확인한 후 <strong>승인</strong> 또는 <strong>반려</strong>를 선택합니다.</Step>
              <Step num={5}>의견(코멘트)을 입력하고 처리 버튼을 클릭합니다.</Step>
            </div>
            <Warn>검토자와 승인자는 관리자가 사전에 <strong>설정 → 결재자 관리</strong>에서 등록해야 합니다.</Warn>

            <SubTitle>결재 상태 표시</SubTitle>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
              {[
                { label: "미결재", color: "gray",  desc: "결재 미요청" },
                { label: "결재중", color: "amber", desc: "진행 중" },
                { label: "완료",   color: "green", desc: "전원 승인" },
                { label: "반려",   color: "red",   desc: "반려됨" },
              ].map((s, i) => (
                <div key={i} className="bg-card border border-border rounded-xl p-3 text-center">
                  <Tag color={s.color}>{s.label}</Tag>
                  <p className="text-xs text-muted-foreground mt-1.5">{s.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 7. 이메일 발송 */}
          <section>
            <SectionTitle id="email" icon={Mail}>이메일 발송</SectionTitle>
            <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
              발주서를 PDF로 첨부해 공급업체에 직접 이메일을 발송할 수 있습니다.
            </p>

            <SubTitle>이메일 발송 순서</SubTitle>
            <div className="space-y-2.5 mb-5">
              <Step num={1}>발주서 상세 페이지에서 <strong>이메일 발송</strong> 버튼을 클릭합니다.</Step>
              <Step num={2}>수신자 이메일 주소를 확인합니다. (공급업체 등록 이메일이 자동 입력)</Step>
              <Step num={3}>제목과 본문을 확인하고 필요시 수정합니다.</Step>
              <Step num={4}><strong>발송</strong> 버튼을 클릭하면 PDF가 자동 첨부되어 전송됩니다.</Step>
            </div>
            <Warn>이메일 발송을 사용하려면 <strong>설정 → 이메일 설정</strong>에서 SMTP 정보가 먼저 등록되어 있어야 합니다.</Warn>
          </section>

          {/* 8. PDF 출력 */}
          <section>
            <SectionTitle id="pdf" icon={Download}>PDF 출력</SectionTitle>
            <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
              발주서를 한글 PDF로 자동 생성합니다. 회사 직인과 전자결재 내역이 자동으로 포함됩니다.
            </p>

            <SubTitle>PDF 보기 및 다운로드</SubTitle>
            <div className="space-y-2.5 mb-5">
              <Step num={1}>발주서 상세 페이지 또는 목록에서 <strong>PDF 보기</strong>(눈 아이콘) 버튼을 클릭합니다.</Step>
              <Step num={2}>브라우저에서 PDF가 열립니다. 내용을 확인할 수 있습니다.</Step>
              <Step num={3}><strong>다운로드</strong> 버튼으로 파일을 PC에 저장합니다.</Step>
            </div>

            <SubTitle>PDF 포함 항목</SubTitle>
            <div className="grid sm:grid-cols-2 gap-2">
              {[
                "발주 기본 정보 (번호·날짜·현장명·업체)",
                "자재 목록 표 (품목·규격·수량·단가·금액)",
                "VAT 및 합계 금액",
                "회사 정보 및 직인 이미지",
                "담당자 및 납기 정보",
                "전자결재란 (기안·검토·승인 + 직급)",
              ].map((t, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />
                  <span className="text-muted-foreground">{t}</span>
                </div>
              ))}
            </div>
            <Tip className="mt-4">결재가 완료된 후 PDF를 생성하면 결재자 이름·직급·날짜가 자동으로 포함됩니다.</Tip>
          </section>

          {/* 9. 설정 */}
          <section>
            <SectionTitle id="settings" icon={Settings}>설정</SectionTitle>
            <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
              시스템 전반에 사용되는 회사 정보, 이메일, 공급업체, 담당자를 관리합니다.
            </p>

            <SubTitle>회사 정보 설정</SubTitle>
            <div className="space-y-2.5 mb-5">
              <Step num={1}><strong>설정</strong> 메뉴 → <strong>회사 정보</strong> 탭으로 이동합니다.</Step>
              <Step num={2}>회사명, 주소, 전화, 팩스, 사업자번호, 대표자명을 입력합니다.</Step>
              <Step num={3}><strong>회사 직인 이미지</strong>를 업로드하면 PDF에 자동으로 날인됩니다. (PNG, JPG)</Step>
              <Step num={4}><strong>저장</strong> 버튼을 클릭합니다.</Step>
            </div>

            <SubTitle>이메일(SMTP) 설정</SubTitle>
            <div className="space-y-2.5 mb-4">
              <Step num={1}><strong>이메일 설정</strong> 탭으로 이동합니다.</Step>
              <Step num={2}>SMTP 서버 주소, 포트, 이메일 주소, 비밀번호를 입력합니다.</Step>
              <Step num={3}><strong>테스트 발송</strong> 버튼으로 설정이 정상인지 확인합니다.</Step>
              <Step num={4}><strong>저장</strong> 버튼을 클릭합니다.</Step>
            </div>
            <div className="bg-muted rounded-xl p-4 mb-5">
              <p className="text-xs font-semibold text-muted-foreground mb-2">네이버 메일 SMTP 예시</p>
              <div className="space-y-1 text-xs font-mono text-foreground">
                <p>서버: <span className="text-primary">smtp.naver.com</span></p>
                <p>포트: <span className="text-primary">587</span></p>
                <p>이메일: <span className="text-primary">본인 네이버 아이디@naver.com</span></p>
              </div>
            </div>

            <SubTitle>공급업체 관리</SubTitle>
            <div className="space-y-2.5 mb-5">
              <Step num={1}><strong>공급업체</strong> 탭에서 <strong>추가</strong> 버튼을 클릭합니다.</Step>
              <Step num={2}>업체명, 연락처, 이메일 등을 입력하고 저장합니다.</Step>
              <Step num={3}>엑셀 파일로 여러 업체를 한 번에 등록할 수도 있습니다.</Step>
            </div>

            <SubTitle>담당자(직원) 관리</SubTitle>
            <div className="space-y-2.5 mb-5">
              <Step num={1}><strong>담당자</strong> 탭에서 직원 이름, 직급, 연락처를 등록합니다.</Step>
              <Step num={2}>등록된 직원은 발주서 작성 시 드롭다운에서 선택할 수 있습니다.</Step>
            </div>

            <SubTitle>결재자 등록 (관리자 전용)</SubTitle>
            <div className="space-y-2.5">
              <Step num={1}><strong>결재자 관리</strong> 탭 또는 메뉴에서 <strong>결재자 추가</strong>를 클릭합니다.</Step>
              <Step num={2}>이름, 직급, 이메일, 비밀번호를 입력합니다.</Step>
              <Step num={3}><strong>역할</strong>을 선택합니다: <Tag color="blue">검토자</Tag> 또는 <Tag color="green">승인자</Tag></Step>
              <Step num={4}>저장 후 해당 직원은 전자결재 포털에서 로그인할 수 있습니다.</Step>
            </div>
          </section>

          {/* 마무리 */}
          <section className="bg-primary/5 border border-primary/20 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="h-5 w-5 text-primary" />
              <h3 className="font-bold text-foreground">문의 및 도움말</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              사용 중 어려운 점이 있으면 시스템 관리자에게 문의하세요.<br />
              프로그램은 PC, 태블릿, 스마트폰 모두 사용 가능합니다.
            </p>
          </section>

        </div>
      </div>
    </div>
  );
}

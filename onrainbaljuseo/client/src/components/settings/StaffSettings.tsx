import { StaffMemberList } from "../staff/StaffMemberList";

export function StaffSettings() {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">발주담당자 설정</h3>
        <p className="text-sm text-muted-foreground">
          발주담당자 정보를 관리합니다. 발주서에 담당자 정보가 표시됩니다.
        </p>
      </div>
      <StaffMemberList />
    </div>
  );
}
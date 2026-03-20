import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { 
  AlertCircle, 
  AlertTriangle, 
  Calendar, 
  Check, 
  ClipboardEdit, 
  Clock, 
  FileEdit, 
  FilePlus, 
  History, 
  Info, 
  Loader2
} from "lucide-react";
// OrderHistory 타입 정의
interface OrderHistoryItem {
  timestamp: string;
  changes: string;
  user?: string;
  type?: string;
}
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface OrderTimelineProps {
  isOpen: boolean;
  onClose: () => void;
  order: any | null;
  isLoading?: boolean;
}

export function OrderTimeline({ isOpen, onClose, order, isLoading = false }: OrderTimelineProps) {
  if (!isOpen) return null;
  
  // 타임라인 아이템 렌더링
  const renderTimelineItems = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
          <p className="text-sm text-muted-foreground">발주서 이력을 불러오는 중...</p>
        </div>
      );
    }
    
    if (!order) {
      return (
        <div className="text-center py-8">
          <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">발주서 정보를 찾을 수 없습니다.</p>
        </div>
      );
    }
    
    // 이력 목록이 없거나 비어있는 경우
    const historyItems: OrderHistoryItem[] = order.history || [];
    if (historyItems.length === 0) {
      return (
        <div className="text-center py-4 border-l-2 border-dashed border-muted pl-6 ml-3">
          <Info className="h-6 w-6 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">이력 정보가 없습니다.</p>
          <p className="text-xs text-muted-foreground mt-1">발주서가 아직 수정된 적이 없습니다.</p>
        </div>
      );
    }
    
    // 생성 이벤트 추가 (첫 번째 이벤트)
    const timelineItems = [
      {
        timestamp: order.createdAt,
        changes: "발주서 생성",
        type: "creation"
      },
      ...historyItems
    ];
    
    return (
      <div className="space-y-4 pl-3">
        {timelineItems.map((item, index) => {
          const date = new Date(item.timestamp);
          const formattedDate = isNaN(date.getTime()) 
            ? "날짜 정보 없음" 
            : format(date, "yyyy년 MM월 dd일", { locale: ko });
          const formattedTime = isNaN(date.getTime()) 
            ? "" 
            : format(date, "HH:mm:ss", { locale: ko });
          
          // 이벤트 유형에 따른 아이콘 선택
          let StatusIcon = FileEdit;
          let iconClass = "text-blue-500";
          
          if (item.type === "creation") {
            StatusIcon = FilePlus;
            iconClass = "text-green-500";
          } else if (item.changes.includes("삭제")) {
            StatusIcon = AlertTriangle;
            iconClass = "text-yellow-500";
          } else if (item.changes.includes("수정")) {
            StatusIcon = ClipboardEdit;
            iconClass = "text-blue-500";
          }
          
          return (
            <div key={index} className="relative pl-6 border-l-2 border-dashed border-muted">
              <div className="absolute -left-1.5 mt-1.5">
                <div className={`h-3 w-3 rounded-full ${iconClass} bg-background p-1 border border-current`}>
                  <StatusIcon className="h-5 w-5" />
                </div>
              </div>
              
              <div className="mb-1 flex items-center text-sm">
                <Calendar className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                <span className="font-medium">{formattedDate}</span>
                <Clock className="h-3.5 w-3.5 ml-3 mr-1 text-muted-foreground" />
                <span className="text-muted-foreground">{formattedTime}</span>
              </div>
              
              <div className="text-sm">{item.changes}</div>
              
              {item.user && (
                <div className="text-xs text-muted-foreground mt-0.5">
                  작업자: {item.user}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <Card className="w-full max-w-md border shadow-lg">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-center">
          <div>
            <CardTitle className="text-xl flex items-center">
              <History className="h-5 w-5 mr-2" />
              발주서 이력
            </CardTitle>
            <CardDescription>
              발주서 작성 및 수정 이력을 확인합니다
            </CardDescription>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={onClose}
          >
            닫기
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] pr-4">
          {renderTimelineItems()}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
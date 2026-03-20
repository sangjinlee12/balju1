import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, Download } from "lucide-react";
import { Order } from "@shared/schema";

interface OrderPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: number;
  onDownload: () => void;
}

export default function OrderPreviewModal({ isOpen, onClose, orderId, onDownload }: OrderPreviewModalProps) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  // 발주서 데이터 조회
  const { data: order, isLoading } = useQuery<Order>({
    queryKey: [`/api/orders/${orderId}`],
    enabled: isOpen && !!orderId,
  });

  // PDF 생성 및 URL 설정
  useEffect(() => {
    const loadPdf = async () => {
      if (isOpen && orderId && order) {
        try {
          // PDF 생성 요청 (공급업체 정보 전달)
          await fetch(`/api/orders/${orderId}/generate-pdf`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              company: order.company, // 최신 공급업체 이름 전달
              supplier: order.supplierId?.toString() || '' // 공급업체 ID가 있다면 전달
            }),
          });
          
          // 생성된 PDF URL 설정 (캐시 방지를 위한 타임스탬프 추가)
          setPdfUrl(`/api/orders/${orderId}/pdf?preview=true&t=${Date.now()}`);
        } catch (error) {
          console.error('PDF 생성 오류:', error);
          setPdfUrl(null);
        }
      } else {
        setPdfUrl(null);
      }
    };
    
    loadPdf();
  }, [isOpen, orderId, order]);

  // 발주서 정보가 로딩 중인 경우
  if (isLoading) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>발주서 미리보기</DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2">발주서 정보를 불러오는 중...</span>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // 발주서 정보가 없는 경우
  if (!order) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>발주서 미리보기</DialogTitle>
          </DialogHeader>
          <div className="py-8 text-center">
            <p className="text-muted-foreground">발주서 정보를 찾을 수 없습니다.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              닫기
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>발주서 미리보기</DialogTitle>
        </DialogHeader>
        
        <div className="overflow-auto bg-white p-4" style={{ height: "calc(90vh - 180px)" }}>
          {pdfUrl ? (
            <object
              data={pdfUrl}
              type="application/pdf"
              className="w-full h-full"
              style={{ height: "100%" }}
            >
              <p>PDF를 표시할 수 없습니다. <a href={pdfUrl} target="_blank" rel="noopener noreferrer">PDF 직접 보기</a></p>
            </object>
          ) : (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2">PDF를 생성하는 중...</span>
            </div>
          )}
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="mr-2">
            닫기
          </Button>
          <Button onClick={onDownload} className="flex items-center">
            <Download className="h-4 w-4 mr-2" />
            PDF 저장
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

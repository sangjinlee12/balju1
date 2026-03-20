import { MaterialItem } from "@shared/schema";

export interface OrderData {
  id?: number;
  orderDate: string;
  siteName: string;
  manager: string;
  phone: string;
  company: string;
  email: string;
  remarks?: string;
  totalAmount: number;
  materials: MaterialItem[];
}

// PDF 생성 함수
export const generatePdf = async (orderId: number, supplierInfo?: { supplier: string, company: string }): Promise<{ success: boolean; pdfUrl?: string; pdfFileName?: string; message?: string }> => {
  try {
    // 공급업체 정보가 제공된 경우, 함께 전송
    const payload = supplierInfo ? { supplier: supplierInfo.supplier, company: supplierInfo.company } : {};
    
    const response = await fetch(`/api/orders/${orderId}/generate-pdf`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'PDF 생성 중 오류가 발생했습니다.');
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('PDF 생성 오류:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.'
    };
  }
};

// PDF 다운로드 함수
export const downloadPdf = (orderId: number): void => {
  const pdfUrl = `/api/orders/${orderId}/pdf`;
  window.open(pdfUrl, '_blank');
};

// PDF 미리보기 함수
export const previewPdf = (orderId: number): void => {
  const pdfUrl = `/api/orders/${orderId}/pdf?preview=true`;
  window.open(pdfUrl, '_blank');
};

// 이메일 발송 함수
export interface EmailData {
  recipientEmail: string;
  subject: string;
  message: string;
}

export const sendEmail = async (orderId: number, emailData: EmailData): Promise<{ success: boolean; message?: string }> => {
  try {
    const response = await fetch(`/api/orders/${orderId}/send-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(emailData),
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || '이메일 발송 중 오류가 발생했습니다.');
    }

    const data = await response.json();
    return {
      success: true
    };
  } catch (error) {
    console.error('이메일 발송 오류:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.'
    };
  }
};

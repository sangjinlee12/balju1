import path from 'path';
import fs from 'fs';
import html_to_pdf from 'html-pdf-node';
import { Order } from '@shared/schema';

/**
 * HTML 기반 PDF 생성기
 * 기존 PDFKit 대신 html-pdf-node를 사용하여 한글 폰트 문제 해결
 */
export async function generateOrderPdf(
  order: any, 
  company: any = null, 
  outputPath: string
): Promise<string> {
  try {
    // 회사 정보 (발주하는 회사)
    const companyName = company?.name || order.companyName || '전기공사 주식회사';
    const companyTel = company?.tel || order.companyTel || '02-123-4567';
    const companyFax = company?.fax || order.companyFax || '02-123-4568';
    
    // 자재 목록 HTML 테이블 생성
    let materialsHTML = '';
    let subtotalAmount = 0;
    
    order.materials.forEach((material: any, index: number) => {
      subtotalAmount += material.total;
      materialsHTML += `
        <tr>
          <td class="text-center">${index + 1}</td>
          <td>${material.name}</td>
          <td>${material.spec}</td>
          <td class="text-center">${material.quantity}</td>
          <td class="text-right">${material.price.toLocaleString()}</td>
          <td class="text-right">${material.total.toLocaleString()}</td>
        </tr>
      `;
    });

    // VAT 정보 계산
    const vatIncluded = order.vatIncluded === 1;
    const vatAmount = order.vatAmount || 0;
    const finalTotal = order.totalAmount || subtotalAmount;

    // VAT 포함시 금액 요약 HTML 생성
    let amountSummaryHTML = '';
    if (vatIncluded) {
      amountSummaryHTML = `
        <div class="amount-summary">
          <table class="summary-table">
            <tr>
              <td class="summary-label">소계</td>
              <td class="summary-amount">${subtotalAmount.toLocaleString()}원</td>
            </tr>
            <tr>
              <td class="summary-label">부가세 (10%)</td>
              <td class="summary-amount">${vatAmount.toLocaleString()}원</td>
            </tr>
            <tr class="total-row">
              <td class="summary-label total">총 금액</td>
              <td class="summary-amount total">${finalTotal.toLocaleString()}원</td>
            </tr>
          </table>
        </div>
      `;
    }
    
    // 사용자 요청에 따라 도장 이미지 처리 코드 제거됨
    
    // HTML 템플릿 생성
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>자재 발주서</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&display=swap');
          
          body {
            font-family: 'Noto Sans KR', sans-serif;
            margin: 0;
            padding: 20px;
            color: #333;
            font-size: 10pt;
            position: relative;
          }
          
          .watermark {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) rotate(45deg);
            font-size: 48px;
            color: #e0e0e0;
            opacity: 0.3;
            z-index: -1;
            font-weight: bold;
            white-space: nowrap;
            pointer-events: none;
          }
          
          .container {
            max-width: 800px;
            margin: 0 auto;
          }
          
          h1 {
            font-size: 22pt;
            text-align: center;
            margin-bottom: 20px;
            font-weight: 700;
          }
          
          .header {
            margin-bottom: 30px;
          }
          
          .company-info {
            text-align: right;
            margin-bottom: 20px;
          }
          
          .company-name {
            font-size: 14pt;
            font-weight: 700;
            margin-bottom: 5px;
          }
          
          .divider {
            border-top: 1px solid #333;
            margin: 20px 0;
          }
          
          .order-info {
            display: flex;
            flex-wrap: wrap;
            margin-bottom: 30px;
          }
          
          .order-info-item {
            width: 50%;
            margin-bottom: 20px;
          }
          
          .order-info-label {
            font-weight: 700;
            display: block;
            margin-bottom: 5px;
          }
          
          .order-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 30px;
          }
          
          .order-table th, .order-table td {
            border: 1px solid #333;
            padding: 8px;
          }
          
          .order-table th {
            background-color: #f5f5f5;
            font-weight: 700;
            text-align: center;
            font-size: 9pt;
          }
          
          .text-center {
            text-align: center;
          }
          
          .text-right {
            text-align: right;
          }
          
          .summary-row {
            background-color: #f9f9f9;
          }
          
          .summary-label {
            font-weight: normal;
            padding-right: 10px;
          }
          
          .summary-amount {
            font-weight: normal;
          }
          
          .total-row {
            background-color: #f0f0f0;
            border-top: 2px solid #333;
          }
          
          .total-label {
            font-weight: 700;
            padding-right: 10px;
          }
          
          .total-amount {
            font-weight: 700;
          }
          
          .remarks {
            margin-bottom: 30px;
          }
          
          .remarks-title {
            font-weight: 700;
            margin-bottom: 5px;
          }
          
          .amount-summary {
            margin: 20px 0;
            display: flex;
            justify-content: flex-end;
          }
          
          .summary-table {
            border-collapse: collapse;
            min-width: 200px;
          }
          
          .summary-table td {
            padding: 8px 12px;
            border: none;
            border-bottom: 1px solid #ddd;
          }
          
          .summary-label {
            text-align: right;
            font-weight: normal;
          }
          
          .summary-amount {
            text-align: right;
            font-weight: normal;
            width: 100px;
          }
          
          .total-row td {
            font-weight: 700;
            border-top: 2px solid #333;
            border-bottom: 2px solid #333;
          }
          
          /* 직인 관련 스타일 제거됨 */
          
          .footer {
            margin-top: 50px;
            font-size: 8pt;
            color: #666;
          }
        </style>
      </head>
      <body>
        <div class="watermark">${order.orderNumber || 'SS-XXXX-XXXX'}</div>
        <div class="container">
          <div class="header">
            <h1>자재 발주서</h1>
            
            <div class="company-info">
              <div class="company-name">${companyName}</div>
              <div>전화: ${companyTel}</div>
              <div>팩스: ${companyFax}</div>
              <div>발주일: ${order.orderDate}</div>
            </div>
            
            <div class="divider"></div>
          </div>
          
          <div class="order-info">
            <div class="order-info-item">
              <span class="order-info-label">현장명</span>
              <div>${order.siteName || ''}</div>
            </div>
            
            <div class="order-info-item">
              <span class="order-info-label">공급 업체명</span>
              <div>${order.company}</div>
            </div>
            
            <div class="order-info-item">
              <span class="order-info-label">현장 담당자</span>
              <div>${order.manager}</div>
            </div>
            
            <div class="order-info-item">
              <span class="order-info-label">전화번호</span>
              <div>${order.phone}</div>
            </div>
            
            ${order.orderManager ? `
            <div class="order-info-item">
              <span class="order-info-label">발주자 담당자</span>
              <div>${order.orderManager}</div>
            </div>
            ` : ''}
          </div>
          
          <table class="order-table">
            <thead>
              <tr>
                <th style="width: 40px;">번호</th>
                <th style="width: 120px;">자재명</th>
                <th style="width: 120px;">규격</th>
                <th style="width: 50px;">수량</th>
                <th style="width: 80px;">단가 (원)</th>
                <th style="width: 80px;">금액 (원)</th>
              </tr>
            </thead>
            <tbody>
              ${materialsHTML}
              <tr class="summary-row">
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td class="text-right summary-label">공급가 합계</td>
                <td class="text-right summary-amount">${subtotalAmount.toLocaleString()}원</td>
              </tr>
              ${vatIncluded ? `
              <tr class="summary-row">
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td class="text-right summary-label">부가세 (10%)</td>
                <td class="text-right summary-amount">${vatAmount.toLocaleString()}원</td>
              </tr>
              ` : ''}
              <tr class="total-row">
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td class="text-right total-label">총 합계</td>
                <td class="text-right total-amount">${finalTotal.toLocaleString()}원</td>
              </tr>
            </tbody>
          </table>
          
          <div class="remarks">
            <div class="remarks-title">비고 사항</div>
            <div>${order.remarks !== null && order.remarks !== undefined && order.remarks !== '' ? String(order.remarks) : '비고 사항 없음'}</div>
          </div>
          
          <!-- 직인 제거됨 -->
          
          <div class="footer">
            ${order.orderNumber ? `발주번호: ${order.orderNumber}<br>` : ''}
            본 문서는 전자문서로 작성되었습니다.
          </div>
        </div>
      </body>
      </html>
    `;
    
    // HTML을 PDF로 변환
    const options = {
      format: 'A4',
      margin: {
        top: '10mm',
        right: '10mm',
        bottom: '10mm',
        left: '10mm'
      },
      printBackground: true
    };
    
    const file = { content: htmlContent };
    
    // PDF 디렉토리가 없으면 생성
    const pdfDir = path.dirname(outputPath);
    if (!fs.existsSync(pdfDir)) {
      fs.mkdirSync(pdfDir, { recursive: true });
    }
    
    // PDF 생성
    const pdfBuffer = await html_to_pdf.generatePdf(file, options);
    
    // 파일로 저장
    fs.writeFileSync(outputPath, pdfBuffer);
    
    // 성공적으로 생성된 PDF 경로 반환
    return outputPath;
  } catch (error) {
    console.error('PDF 생성 오류:', error);
    throw error;
  }
}
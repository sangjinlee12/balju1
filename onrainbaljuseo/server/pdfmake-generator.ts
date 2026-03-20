import * as fs from 'fs';
import * as path from 'path';
import PdfPrinter from 'pdfmake';

export interface OrderData {
  orderDate: string;
  siteName?: string;
  manager: string;
  phone: string;
  company: string;
  email: string;
  totalAmount: number;
  materials: any[];
  orderManager?: string | null;
  orderNumber?: string;
  remarks?: string | null;
  id?: number;
  companyId?: number;
  supplierId?: number;
  pdfUrl?: string;
  history?: any[] | null;
  vatIncluded?: number;
  vatAmount?: number;
  deliveryDate?: string | null;
  approvals?: Array<{
    step: number;
    role: string;
    approverName: string | null;
    approverPosition?: string | null;
    status: string;
    approvedAt?: Date | string | null;
    comment?: string | null;
  }> | null;
  supplier?: {
    name?: string;
    address?: string;
    tel?: string;
    fax?: string;
    contactPerson?: string;
    email?: string;
  } | null;
}

const GRAY_HEADER = '#e8e8e8';
const BORDER_COLOR = '#999999';
const LABEL_BG = '#f5f5f5';

function cell(
  text: string,
  opts: {
    bold?: boolean;
    align?: string;
    fontSize?: number;
    fill?: string;
    border?: [boolean, boolean, boolean, boolean];
    colSpan?: number;
    rowSpan?: number;
    margin?: number[];
    color?: string;
  } = {}
): any {
  return {
    text,
    alignment: opts.align ?? 'left',
    bold: opts.bold ?? false,
    fontSize: opts.fontSize ?? 9,
    fillColor: opts.fill ?? null,
    border: opts.border ?? [true, true, true, true],
    colSpan: opts.colSpan,
    rowSpan: opts.rowSpan,
    margin: opts.margin ?? [3, 3, 3, 3],
    color: opts.color ?? '#000000',
  };
}

export async function generateOrderPdf(
  order: OrderData,
  company: any = null,
  outputPath: string
): Promise<string> {
  try {
    const fontsDir = path.join(process.cwd(), 'fonts');
    const fontFiles = {
      Pretendard: {
        normal: path.join(fontsDir, 'Pretendard', 'Pretendard-Regular.otf'),
        bold:   path.join(fontsDir, 'Pretendard', 'Pretendard-Bold.otf'),
      },
    };
    const printer = new PdfPrinter(fontFiles);

    // ── 발주사 정보 ──────────────────────────────
    const co = {
      name:           company?.name            ?? '',
      address:        company?.address         ?? '',
      tel:            company?.tel             ?? '',
      fax:            company?.fax             ?? '',
      businessNumber: company?.businessNumber  ?? '',
      ceo:            company?.ceo             ?? '',
    };

    // ── 공급업체 정보 ────────────────────────────
    const sup = {
      name:          order.supplier?.name          ?? order.company  ?? '',
      address:       order.supplier?.address       ?? '',
      tel:           order.supplier?.tel           ?? order.phone    ?? '',
      fax:           order.supplier?.fax           ?? '',
      contactPerson: order.supplier?.contactPerson ?? '',
      email:         order.supplier?.email         ?? order.email    ?? '',
    };

    // ── 금액 계산 ────────────────────────────────
    const subtotal    = order.materials.reduce((s: number, m: any) => s + (m.total ?? 0), 0);
    const vatIncluded = order.vatIncluded === 1;
    const vatAmount   = vatIncluded ? (order.vatAmount ?? Math.round(subtotal * 0.1)) : 0;
    const totalAmount = order.totalAmount ?? (subtotal + vatAmount);

    // ── 자재 행 (최소 12행 확보) ─────────────────
    const MIN_ROWS = 12;
    const matRows: any[][] = order.materials.map((m: any, i: number) => [
      cell((i + 1).toString(), { align: 'center' }),
      cell(m.name ?? '', {}),
      cell(m.spec ?? '', {}),
      cell(m.unit ?? '', { align: 'center' }),
      cell((m.quantity ?? '').toString(), { align: 'right' }),
      cell((m.price ?? 0).toLocaleString(), { align: 'right' }),
      cell((m.total ?? 0).toLocaleString(), { align: 'right' }),
      cell((m.total ?? 0).toLocaleString(), { align: 'right' }),
    ]);

    const emptyCount = Math.max(0, MIN_ROWS - order.materials.length);
    for (let i = 0; i < emptyCount; i++) {
      matRows.push([
        cell('', { align: 'center' }),
        cell(''),
        cell(''),
        cell('', { align: 'center' }),
        cell('', { align: 'right' }),
        cell('', { align: 'right' }),
        cell('', { align: 'right' }),
        cell('', { align: 'right' }),
      ]);
    }

    // ── 결재 데이터 ──────────────────────────────
    const roles   = ['drafter', 'reviewer', 'approver'];
    const labels  = ['기 안', '검 토', '승 인'];
    const approvalCells = labels.map((label, idx) => {
      const ap = (order.approvals ?? []).find((a) => a.step === idx + 1);
      const nameText = ap?.approverName ?? '';
      const posText  = ap?.approverPosition ?? '';
      const dateText = ap?.approvedAt
        ? new Date(ap.approvedAt).toLocaleDateString('ko-KR')
        : '';
      const isApproved = ap?.status === 'approved';
      const isRejected = ap?.status === 'rejected';
      const statusText  = isApproved ? '승인' : isRejected ? '반려' : '';
      const statusColor = isApproved ? '#1565c0' : isRejected ? '#c62828' : '#000000';

      const innerStack: any[] = [];
      if (nameText) innerStack.push({ text: nameText, alignment: 'center', fontSize: 8, bold: true, margin: [0, 4, 0, 1] });
      if (posText)  innerStack.push({ text: posText,  alignment: 'center', fontSize: 7, color: '#555555', margin: [0, 0, 0, 1] });
      if (dateText) innerStack.push({ text: dateText, alignment: 'center', fontSize: 7, color: '#555555', margin: [0, 0, 0, 1] });
      if (statusText) innerStack.push({ text: statusText, alignment: 'center', fontSize: 8, bold: true, color: statusColor, margin: [0, 2, 0, 2] });

      return {
        stack: [
          { text: label, alignment: 'center', bold: true, fontSize: 8, margin: [0, 2, 0, 4] },
          { canvas: [{ type: 'line', x1: 4, y1: 0, x2: 96, y2: 0, lineWidth: 0.5, lineColor: '#bbbbbb' }] },
          { stack: innerStack.length ? innerStack : [{ text: '', margin: [0, 14, 0, 14] }], margin: [0, 2, 0, 2] },
        ],
        margin: [0, 0, 0, 0],
      };
    });

    // ── 도장 이미지 (있을 경우) ──────────────────
    let stampContent: any = null;
    if (company?.stampImage) {
      const stampPath = path.join(process.cwd(), company.stampImage.replace(/^\//, ''));
      if (fs.existsSync(stampPath)) {
        try {
          const ext = path.extname(stampPath).toLowerCase();
          const mime = ext === '.png' ? 'image/png' : 'image/jpeg';
          const imgData = fs.readFileSync(stampPath);
          const b64 = `data:${mime};base64,${imgData.toString('base64')}`;
          stampContent = { image: b64, width: 60, alignment: 'center' };
        } catch (_) { /* skip */ }
      }
    }

    // ═══════════════════════════════════════════════
    //  문서 정의
    // ═══════════════════════════════════════════════
    const docDefinition: any = {
      pageSize:    'A4',
      pageMargins: [30, 30, 30, 40],
      defaultStyle: { font: 'Pretendard', fontSize: 9 },

      content: [

        // ─── 1. 제목 + 발주번호/일자 ────────────────
        {
          columns: [
            {
              width: '*',
              text: '자  재  발  주  서',
              fontSize: 22,
              bold: true,
              margin: [0, 4, 0, 0],
            },
            {
              width: 'auto',
              table: {
                widths: [50, 80],
                body: [
                  [
                    cell('발주번호', { bold: true, fill: LABEL_BG, align: 'center' }),
                    cell(order.orderNumber ?? '', { align: 'center' }),
                  ],
                  [
                    cell('발주일자', { bold: true, fill: LABEL_BG, align: 'center' }),
                    cell(order.orderDate ?? '', { align: 'center' }),
                  ],
                ],
              },
              layout: {
                hLineWidth: () => 0.5, vLineWidth: () => 0.5,
                hLineColor: () => BORDER_COLOR, vLineColor: () => BORDER_COLOR,
              },
            },
          ],
          margin: [0, 0, 0, 8],
        },

        // ─── 2. 가로선 ──────────────────────────────
        {
          canvas: [{ type: 'line', x1: 0, y1: 0, x2: 535, y2: 0, lineWidth: 1.5, lineColor: '#333333' }],
          margin: [0, 0, 0, 8],
        },

        // ─── 3. 발주사 + 공급업체 정보 ──────────────
        {
          table: {
            widths: ['*', '*'],
            body: [
              // 섹션 헤더
              [
                cell('발  주  사', { bold: true, align: 'center', fill: GRAY_HEADER, fontSize: 10,
                  border: [true, true, false, true] }),
                cell('공  급  업  체', { bold: true, align: 'center', fill: GRAY_HEADER, fontSize: 10,
                  border: [false, true, true, true] }),
              ],
              // 회사명 행 (각 측은 2열 셀로 구성)
              [
                {
                  table: {
                    widths: [45, '*'],
                    body: [
                      [
                        cell('회 사 명', { fill: LABEL_BG, bold: true, align: 'center', border: [false, false, true, true] }),
                        cell(co.name, { border: [true, false, false, true] }),
                      ],
                      [
                        cell('주    소', { fill: LABEL_BG, bold: true, align: 'center', border: [false, false, true, true] }),
                        cell(co.address, { border: [true, false, false, true] }),
                      ],
                      [
                        cell('T E L', { fill: LABEL_BG, bold: true, align: 'center', border: [false, false, true, true] }),
                        cell(co.tel, { border: [true, false, false, true] }),
                      ],
                      [
                        cell('F A X', { fill: LABEL_BG, bold: true, align: 'center', border: [false, false, true, true] }),
                        cell(co.fax, { border: [true, false, false, true] }),
                      ],
                      [
                        cell('사업자번호', { fill: LABEL_BG, bold: true, align: 'center', fontSize: 8, border: [false, false, true, true] }),
                        cell(co.businessNumber, { border: [true, false, false, true] }),
                      ],
                      [
                        cell('대 표 자', { fill: LABEL_BG, bold: true, align: 'center', border: [false, false, true, false] }),
                        cell(co.ceo, { border: [true, false, false, false] }),
                      ],
                    ],
                  },
                  layout: {
                    hLineWidth: (i: number, node: any) => (i === 0 || i === node.table.body.length) ? 0 : 0.5,
                    vLineWidth: (i: number, node: any) => (i === 0 || i === node.table.widths.length) ? 0 : 0.5,
                    hLineColor: () => BORDER_COLOR,
                    vLineColor: () => BORDER_COLOR,
                  },
                  border: [true, false, true, true],
                  margin: [0, 0, 0, 0],
                },
                {
                  table: {
                    widths: [45, '*'],
                    body: [
                      [
                        cell('회 사 명', { fill: LABEL_BG, bold: true, align: 'center', border: [false, false, true, true] }),
                        cell(sup.name, { border: [true, false, false, true] }),
                      ],
                      [
                        cell('주    소', { fill: LABEL_BG, bold: true, align: 'center', border: [false, false, true, true] }),
                        cell(sup.address, { border: [true, false, false, true] }),
                      ],
                      [
                        cell('T E L', { fill: LABEL_BG, bold: true, align: 'center', border: [false, false, true, true] }),
                        cell(sup.tel, { border: [true, false, false, true] }),
                      ],
                      [
                        cell('F A X', { fill: LABEL_BG, bold: true, align: 'center', border: [false, false, true, true] }),
                        cell(sup.fax, { border: [true, false, false, true] }),
                      ],
                      [
                        cell('담 당 자', { fill: LABEL_BG, bold: true, align: 'center', border: [false, false, true, true] }),
                        cell(sup.contactPerson, { border: [true, false, false, true] }),
                      ],
                      [
                        cell('이 메 일', { fill: LABEL_BG, bold: true, align: 'center', border: [false, false, true, false] }),
                        cell(sup.email, { border: [true, false, false, false] }),
                      ],
                    ],
                  },
                  layout: {
                    hLineWidth: (i: number, node: any) => (i === 0 || i === node.table.body.length) ? 0 : 0.5,
                    vLineWidth: (i: number, node: any) => (i === 0 || i === node.table.widths.length) ? 0 : 0.5,
                    hLineColor: () => BORDER_COLOR,
                    vLineColor: () => BORDER_COLOR,
                  },
                  border: [true, false, true, true],
                  margin: [0, 0, 0, 0],
                },
              ],
            ],
          },
          layout: {
            hLineWidth: () => 0.5,
            vLineWidth: () => 0.5,
            hLineColor: () => BORDER_COLOR,
            vLineColor: () => BORDER_COLOR,
          },
          margin: [0, 0, 0, 0],
        },

        // ─── 4. 현장명 / 납기일 / 담당자 ───────────
        {
          table: {
            widths: [38, '*', 38, 80, 38, 60],
            body: [
              [
                cell('현 장 명', { bold: true, fill: LABEL_BG, align: 'center', border: [true, false, true, true] }),
                cell(order.siteName ?? '', { border: [true, false, true, true] }),
                cell('납 기 일', { bold: true, fill: LABEL_BG, align: 'center', border: [true, false, true, true] }),
                cell(order.deliveryDate ?? '', { align: 'center', border: [true, false, true, true] }),
                cell('담 당 자', { bold: true, fill: LABEL_BG, align: 'center', border: [true, false, true, true] }),
                cell(order.manager ?? '', { align: 'center', border: [true, false, true, true] }),
              ],
            ],
          },
          layout: {
            hLineWidth: () => 0.5,
            vLineWidth: () => 0.5,
            hLineColor: () => BORDER_COLOR,
            vLineColor: () => BORDER_COLOR,
          },
          margin: [0, 0, 0, 0],
        },

        // ─── 5. 자재 목록 테이블 ────────────────────
        {
          table: {
            headerRows: 1,
            widths: [20, '*', 100, 24, 30, 48, 52, 52],
            body: [
              // 헤더
              [
                cell('번\n호', { bold: true, fill: GRAY_HEADER, align: 'center', margin: [2, 4, 2, 4] }),
                cell('품  목  명', { bold: true, fill: GRAY_HEADER, align: 'center', margin: [2, 4, 2, 4] }),
                cell('규    격', { bold: true, fill: GRAY_HEADER, align: 'center', margin: [2, 4, 2, 4] }),
                cell('단위', { bold: true, fill: GRAY_HEADER, align: 'center', margin: [2, 4, 2, 4] }),
                cell('수량', { bold: true, fill: GRAY_HEADER, align: 'center', margin: [2, 4, 2, 4] }),
                cell('단  가', { bold: true, fill: GRAY_HEADER, align: 'center', margin: [2, 4, 2, 4] }),
                cell('공급가액', { bold: true, fill: GRAY_HEADER, align: 'center', margin: [2, 4, 2, 4] }),
                cell('합계금액', { bold: true, fill: GRAY_HEADER, align: 'center', margin: [2, 4, 2, 4] }),
              ],
              ...matRows,
            ],
          },
          layout: {
            hLineWidth: () => 0.5,
            vLineWidth: () => 0.5,
            hLineColor: () => BORDER_COLOR,
            vLineColor: () => BORDER_COLOR,
          },
          margin: [0, 0, 0, 0],
        },

        // ─── 6. 금액 요약 + 비고 (풀 너비 단일 테이블) ─────────────
        {
          table: {
            widths: [70, '*'],
            body: [
              [
                cell('공  급  가  액', { bold: true, fill: LABEL_BG, align: 'center' }),
                cell(subtotal.toLocaleString() + ' 원', { align: 'right' }),
              ],
              [
                cell('부가세액 (10%)', { bold: true, fill: LABEL_BG, align: 'center' }),
                cell(vatAmount.toLocaleString() + ' 원', { align: 'right' }),
              ],
              [
                cell('V A T  구 분', { bold: true, fill: LABEL_BG, align: 'center' }),
                cell(vatIncluded ? 'VAT 포함' : 'VAT 제외', { align: 'right' }),
              ],
              [
                cell('총  금  액', { bold: true, fill: LABEL_BG, align: 'center', fontSize: 10 }),
                {
                  text: totalAmount.toLocaleString() + ' 원',
                  alignment: 'right',
                  bold: true,
                  fontSize: 11,
                  color: '#1a237e',
                  margin: [3, 4, 3, 4],
                },
              ],
              [
                cell('비    고', { bold: true, fill: LABEL_BG, align: 'center', margin: [3, 8, 3, 8] }),
                cell(order.remarks ?? '', { margin: [3, 8, 3, 8] }),
              ],
            ],
          },
          layout: {
            hLineWidth: () => 0.5,
            vLineWidth: () => 0.5,
            hLineColor: () => BORDER_COLOR,
            vLineColor: () => BORDER_COLOR,
          },
          margin: [0, 0, 0, 6],
        },

        // ─── 7. 전자결재 ─────────────────────────────
        {
          columns: [
            { width: '*', text: '' },
            {
              width: 330,
              stack: [
                {
                  table: {
                    widths: ['*'],
                    body: [
                      [
                        cell('전  자  결  재', {
                          bold: true, align: 'center', fill: GRAY_HEADER,
                          fontSize: 10, margin: [0, 4, 0, 4],
                          border: [true, true, true, true],
                        }),
                      ],
                    ],
                  },
                  layout: { hLineWidth: () => 0.5, vLineWidth: () => 0.5, hLineColor: () => BORDER_COLOR, vLineColor: () => BORDER_COLOR },
                },
                {
                  table: {
                    widths: ['*', '*', '*'],
                    body: [
                      approvalCells.map((c, idx) => ({
                        ...c,
                        border: idx === 0 ? [true, false, true, true] : idx === 2 ? [true, false, true, true] : [true, false, true, true],
                      })),
                    ],
                  },
                  layout: {
                    hLineWidth: () => 0.5,
                    vLineWidth: () => 0.5,
                    hLineColor: () => BORDER_COLOR,
                    vLineColor: () => BORDER_COLOR,
                  },
                },
              ],
            },
          ],
          margin: [0, 2, 0, 0],
        },
      ],

      footer: (currentPage: number, pageCount: number) => ({
        margin: [30, 4, 30, 0],
        columns: [
          { text: `발주번호: ${order.orderNumber ?? ''}`, fontSize: 7, color: '#888888' },
          { text: `${currentPage} / ${pageCount}`, alignment: 'right', fontSize: 7, color: '#888888' },
        ],
      }),
    };

    // PDF 생성
    const pdfDoc = printer.createPdfKitDocument(docDefinition as any);
    const pdfDir = path.dirname(outputPath);
    if (!fs.existsSync(pdfDir)) fs.mkdirSync(pdfDir, { recursive: true });

    return new Promise((resolve, reject) => {
      const ws = fs.createWriteStream(outputPath);
      pdfDoc.pipe(ws);
      ws.on('finish', () => resolve(outputPath));
      ws.on('error', (err) => { console.error('PDF 쓰기 오류:', err); reject(err); });
      pdfDoc.end();
    });
  } catch (error) {
    console.error('PDF 생성 오류:', error);
    throw error;
  }
}

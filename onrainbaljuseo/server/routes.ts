import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import crypto from "crypto";
import { exec } from "child_process";
import {
  orderValidationSchema,
  companyValidationSchema,
  supplierValidationSchema,
  emailSettingValidationSchema,
  materialCategoryValidationSchema,
  staffMemberValidationSchema,
  MaterialItem,
  insertMaterialCategorySchema,
} from "@shared/schema";
import { ZodError } from "zod";
import nodemailer from "nodemailer";
import { fromZodError } from "zod-validation-error";
import PDFDocument from "pdfkit";
import fs from "fs";
import fsExtra from "fs-extra";
import path from "path";
import multer from "multer";
import xlsx from "xlsx";
import pdf from "pdf-parse";
import * as XLSX from "xlsx";

// 도장 이미지 업로드를 위한 multer 설정
const stampStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/stamps/");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    // 원본 파일 확장자 추출
    const ext = path.extname(file.originalname);
    cb(null, "stamp-" + uniqueSuffix + ext);
  },
});

const stampUpload = multer({
  storage: stampStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 최대 5MB
  fileFilter: (req, file, cb) => {
    // 이미지 파일만 허용
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("이미지 파일만 업로드 가능합니다."));
    }
  },
});

// PDF 파일 업로드를 위한 multer 설정
const pdfStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/pdf/");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    // 원본 파일 확장자 추출
    const ext = path.extname(file.originalname);
    cb(null, "pdf-" + uniqueSuffix + ext);
  },
});

const pdfUpload = multer({
  storage: pdfStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 최대 10MB
  fileFilter: (req, file, cb) => {
    // PDF 파일만 허용
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("PDF 파일만 업로드 가능합니다."));
    }
  },
});

// 엑셀 파일 업로드를 위한 multer 설정
const excelStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/excel/");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    // 원본 파일 확장자 추출
    const ext = path.extname(file.originalname);
    cb(null, "excel-" + uniqueSuffix + ext);
  },
});

const excelUpload = multer({
  storage: excelStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 최대 5MB
  fileFilter: (req, file, cb) => {
    // Excel 파일만 허용
    if (
      file.mimetype === "application/vnd.ms-excel" ||
      file.mimetype ===
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
      file.originalname.endsWith(".xlsx") ||
      file.originalname.endsWith(".xls")
    ) {
      cb(null, true);
    } else {
      cb(new Error("Excel 파일(.xlsx 또는 .xls)만 업로드 가능합니다."));
    }
  },
});

// 공급업체 엑셀 파일 업로드를 위한 multer 설정 - 재사용
const supplierExcelUpload = multer({
  storage: excelStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 최대 5MB
  fileFilter: (req, file, cb) => {
    // Excel 파일만 허용
    if (
      file.mimetype === "application/vnd.ms-excel" ||
      file.mimetype ===
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
      file.originalname.endsWith(".xlsx") ||
      file.originalname.endsWith(".xls")
    ) {
      cb(null, true);
    } else {
      cb(new Error("Excel 파일(.xlsx 또는 .xls)만 업로드 가능합니다."));
    }
  },
});

// PDF 파일에서 자재 정보를 추출하는 함수
async function extractMaterialsFromPDF(
  pdfFilePath: string,
): Promise<MaterialItem[]> {
  try {
    // PDF 파일 읽기
    const dataBuffer = fs.readFileSync(pdfFilePath);

    // PDF 파싱하여 텍스트 추출
    const data = await pdf(dataBuffer);
    const text = data.text;

    // 자재 정보 추출을 위한 정규식 패턴
    // 일반적인 패턴: 자재명과 규격이 한 줄에 있고, 그 뒤에 숫자가 나오는 패턴
    const materialsPattern =
      /([가-힣A-Za-z0-9\s.,()\-]{2,})\s{2,}([가-힣A-Za-z0-9\s.,()\-]+)\s{2,}(\d+(?:,\d+)*)\s{2,}(?:[가-힣\s]+)\s{2,}(\d+(?:,\d+)*)/g;

    // 중복 체크를 위한 맵 (자재명+규격 기준)
    const uniqueMaterials: Map<string, MaterialItem> = new Map();

    // 모든 매칭 결과 찾기
    let match;
    while ((match = materialsPattern.exec(text)) !== null) {
      // 자재명과 규격에서 앞뒤 공백 제거
      const name = match[1].trim();
      const spec = match[2].trim();
      const key = `${name}_${spec}`;

      // 이미 추가된 자재(자재명+규격 조합이 같은)가 있는지 확인
      if (!uniqueMaterials.has(key) && name !== "누계" && name.length >= 2) {
        // 수량, 단가 추출 (쉼표 제거 후 숫자로 변환)
        const quantity = parseInt(match[3].replace(/,/g, ""), 10) || 0;
        const price = parseInt(match[4].replace(/,/g, ""), 10) || 0;
        const total = quantity * price;

        // 자재 정보 저장
        uniqueMaterials.set(key, {
          id: crypto.randomUUID(), // 고유 ID 생성
          name,
          spec,
          quantity,
          price,
          total,
        });
      }
    }

    // 로그 출력
    console.log(`PDF에서 추출된 자재 수: ${uniqueMaterials.size}`);

    // 맵에서 배열로 변환하여 반환
    return Array.from(uniqueMaterials.values());
  } catch (error) {
    console.error("PDF 파일 분석 중 오류 발생:", error);
    return [];
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // 회사 정보 API
  app.get("/api/companies", async (_req: Request, res: Response) => {
    try {
      const companies = await storage.getAllCompanies();
      return res.json(companies);
    } catch (error) {
      console.error("회사 정보 목록 조회 중 오류 발생:", error);
      return res.status(500).json({
        message: "회사 정보 목록을 불러오는 중에 오류가 발생했습니다.",
      });
    }
  });

  // 회사 도장 이미지 업로드 API
  app.post(
    "/api/companies/:id/stamp",
    stampUpload.single("stampImage"),
    async (req: Request, res: Response) => {
      try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res
            .status(400)
            .json({ message: "유효하지 않은 회사 ID입니다." });
        }

        if (!req.file) {
          return res
            .status(400)
            .json({ message: "도장 이미지 파일이 업로드되지 않았습니다." });
        }

        // 파일 경로 저장
        const stampImagePath = req.file.path;

        // 회사 정보 업데이트
        const updatedCompany = await storage.updateCompany(id, {
          stampImage: stampImagePath,
        });

        if (!updatedCompany) {
          return res
            .status(404)
            .json({ message: "회사 정보를 찾을 수 없습니다." });
        }

        return res.json(updatedCompany);
      } catch (error) {
        console.error("도장 이미지 업로드 중 오류 발생:", error);
        return res
          .status(500)
          .json({ message: "도장 이미지 업로드 중에 오류가 발생했습니다." });
      }
    },
  );

  // 회사 도장 이미지 조회 API
  app.get("/api/companies/:id/stamp", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 회사 ID입니다." });
      }

      const company = await storage.getCompanyById(id);
      if (!company || !company.stampImage) {
        return res
          .status(404)
          .json({ message: "회사 도장 이미지를 찾을 수 없습니다." });
      }

      // 파일 존재 확인
      if (!fs.existsSync(company.stampImage)) {
        return res
          .status(404)
          .json({ message: "도장 이미지 파일을 찾을 수 없습니다." });
      }

      // 이미지 파일 전송
      return res.sendFile(path.resolve(company.stampImage));
    } catch (error) {
      console.error("도장 이미지 조회 중 오류 발생:", error);
      return res
        .status(500)
        .json({ message: "도장 이미지 조회 중에 오류가 발생했습니다." });
    }
  });

  // 회사 도장 이미지 삭제 API
  app.delete(
    "/api/companies/:id/stamp",
    async (req: Request, res: Response) => {
      try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res
            .status(400)
            .json({ message: "유효하지 않은 회사 ID입니다." });
        }

        const company = await storage.getCompanyById(id);
        if (!company) {
          return res
            .status(404)
            .json({ message: "회사 정보를 찾을 수 없습니다." });
        }

        // 기존 이미지 파일이 있는지 확인
        if (company.stampImage && fs.existsSync(company.stampImage)) {
          try {
            // 파일 삭제
            fs.unlinkSync(company.stampImage);
            console.log(`도장 이미지 파일 삭제 완료: ${company.stampImage}`);
          } catch (fileError) {
            console.error("도장 이미지 파일 삭제 중 오류 발생:", fileError);
            // 파일 삭제 실패해도 DB에서는 업데이트 진행
          }
        }

        // 회사 정보에서 도장 이미지 경로 제거
        const updatedCompany = await storage.updateCompany(id, {
          stampImage: null,
        });

        if (!updatedCompany) {
          return res
            .status(404)
            .json({ message: "회사 정보를 찾을 수 없습니다." });
        }

        return res.json({
          success: true,
          message: "도장 이미지가 성공적으로 삭제되었습니다.",
        });
      } catch (error) {
        console.error("도장 이미지 삭제 중 오류 발생:", error);
        return res
          .status(500)
          .json({ message: "도장 이미지 삭제 중에 오류가 발생했습니다." });
      }
    },
  );

  app.get("/api/companies/default", async (_req: Request, res: Response) => {
    try {
      const company = await storage.getDefaultCompany();
      if (!company) {
        return res
          .status(404)
          .json({ message: "기본 회사 정보를 찾을 수 없습니다." });
      }
      return res.json(company);
    } catch (error) {
      console.error("기본 회사 정보 조회 중 오류 발생:", error);
      return res.status(500).json({
        message: "기본 회사 정보를 불러오는 중에 오류가 발생했습니다.",
      });
    }
  });

  app.get("/api/companies/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 회사 ID입니다." });
      }

      const company = await storage.getCompanyById(id);
      if (!company) {
        return res
          .status(404)
          .json({ message: "회사 정보를 찾을 수 없습니다." });
      }

      return res.json(company);
    } catch (error) {
      console.error("회사 정보 조회 중 오류 발생:", error);
      return res
        .status(500)
        .json({ message: "회사 정보를 불러오는 중에 오류가 발생했습니다." });
    }
  });

  app.post("/api/companies", async (req: Request, res: Response) => {
    try {
      const companyData = companyValidationSchema.parse(req.body);
      const newCompany = await storage.createCompany(companyData);
      return res.status(201).json(newCompany);
    } catch (error) {
      console.error("회사 정보 생성 중 오류 발생:", error);

      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }

      return res
        .status(500)
        .json({ message: "회사 정보 생성 중에 오류가 발생했습니다." });
    }
  });

  app.put("/api/companies/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 회사 ID입니다." });
      }

      const companyData = companyValidationSchema.parse(req.body);
      const updatedCompany = await storage.updateCompany(id, companyData);

      if (!updatedCompany) {
        return res
          .status(404)
          .json({ message: "회사 정보를 찾을 수 없습니다." });
      }

      return res.json(updatedCompany);
    } catch (error) {
      console.error("회사 정보 업데이트 중 오류 발생:", error);

      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }

      return res
        .status(500)
        .json({ message: "회사 정보 업데이트 중에 오류가 발생했습니다." });
    }
  });

  app.delete("/api/companies/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 회사 ID입니다." });
      }

      const result = await storage.deleteCompany(id);

      if (!result) {
        return res
          .status(400)
          .json({ message: "기본 회사 정보는 삭제할 수 없습니다." });
      }

      return res.json({ success: true });
    } catch (error) {
      console.error("회사 정보 삭제 중 오류 발생:", error);
      return res
        .status(500)
        .json({ message: "회사 정보 삭제 중에 오류가 발생했습니다." });
    }
  });

  app.put("/api/companies/:id/default", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 회사 ID입니다." });
      }

      const company = await storage.setDefaultCompany(id);

      if (!company) {
        return res
          .status(404)
          .json({ message: "회사 정보를 찾을 수 없습니다." });
      }

      return res.json(company);
    } catch (error) {
      console.error("기본 회사 설정 중 오류 발생:", error);
      return res
        .status(500)
        .json({ message: "기본 회사 설정 중에 오류가 발생했습니다." });
    }
  });

  // 이메일 설정 API
  app.get("/api/email-settings", async (_req: Request, res: Response) => {
    try {
      const settings = await storage.getAllEmailSettings();
      return res.json(settings);
    } catch (error) {
      console.error("이메일 설정 목록 조회 중 오류 발생:", error);
      return res.status(500).json({
        message: "이메일 설정 목록을 불러오는 중에 오류가 발생했습니다.",
      });
    }
  });

  app.get(
    "/api/email-settings/default",
    async (_req: Request, res: Response) => {
      try {
        const setting = await storage.getDefaultEmailSetting();
        if (!setting) {
          return res
            .status(404)
            .json({ message: "기본 이메일 설정을 찾을 수 없습니다." });
        }
        return res.json(setting);
      } catch (error) {
        console.error("기본 이메일 설정 조회 중 오류 발생:", error);
        return res.status(500).json({
          message: "기본 이메ma� 설정을 불러오는 중에 오류가 발생했습니다.",
        });
      }
    },
  );

  app.get("/api/email-settings/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 이메일 설정 ID입니다." });
      }

      const setting = await storage.getEmailSettingById(id);
      if (!setting) {
        return res
          .status(404)
          .json({ message: "이메일 설정을 찾을 수 없습니다." });
      }

      return res.json(setting);
    } catch (error) {
      console.error("이메일 설정 조회 중 오류 발생:", error);
      return res
        .status(500)
        .json({ message: "이메일 설정을 불러오는 중에 오류가 발생했습니다." });
    }
  });

  app.post("/api/email-settings", async (req: Request, res: Response) => {
    try {
      const settingData = emailSettingValidationSchema.parse(req.body);
      const newSetting = await storage.createEmailSetting(settingData);
      return res.status(201).json(newSetting);
    } catch (error) {
      console.error("이메일 설정 생성 중 오류 발생:", error);

      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }

      return res
        .status(500)
        .json({ message: "이메일 설정 생성 중에 오류가 발생했습니다." });
    }
  });

  app.put("/api/email-settings/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 이메일 설정 ID입니다." });
      }

      const settingData = emailSettingValidationSchema.parse(req.body);
      const updatedSetting = await storage.updateEmailSetting(id, settingData);

      if (!updatedSetting) {
        return res
          .status(404)
          .json({ message: "이메일 설정을 찾을 수 없습니다." });
      }

      return res.json(updatedSetting);
    } catch (error) {
      console.error("이메일 설정 업데이트 중 오류 발생:", error);

      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }

      return res
        .status(500)
        .json({ message: "이메일 설정 업데이트 중에 오류가 발생했습니다." });
    }
  });

  app.delete("/api/email-settings/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 이메일 설정 ID입니다." });
      }

      const result = await storage.deleteEmailSetting(id);

      if (!result) {
        return res
          .status(400)
          .json({ message: "기본 이메일 설정은 삭제할 수 없습니다." });
      }

      return res.json({ success: true });
    } catch (error) {
      console.error("이메일 설정 삭제 중 오류 발생:", error);
      return res
        .status(500)
        .json({ message: "이메일 설정 삭제 중에 오류가 발생했습니다." });
    }
  });

  app.put(
    "/api/email-settings/:id/default",
    async (req: Request, res: Response) => {
      try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res
            .status(400)
            .json({ message: "유효하지 않은 이메일 설정 ID입니다." });
        }

        const setting = await storage.setDefaultEmailSetting(id);

        if (!setting) {
          return res
            .status(404)
            .json({ message: "이메일 설정을 찾을 수 없습니다." });
        }

        return res.json(setting);
      } catch (error) {
        console.error("기본 이메일 설정 지정 중 오류 발생:", error);
        return res
          .status(500)
          .json({ message: "기본 이메일 설정 지정 중에 오류가 발생했습니다." });
      }
    },
  );

  // 공급업체 API
  app.get("/api/suppliers", async (_req: Request, res: Response) => {
    try {
      const suppliers = await storage.getAllSuppliers();
      return res.json(suppliers);
    } catch (error) {
      console.error("공급업체 목록 조회 중 오류 발생:", error);
      return res.status(500).json({
        message: "공급업체 목록을 불러오는 중에 오류가 발생했습니다.",
      });
    }
  });

  // 공급업체 데이터 엑셀 파일 업로드 API
  app.post(
    "/api/suppliers/upload",
    supplierExcelUpload.single("file"),
    async (req: Request, res: Response) => {
      try {
        if (!req.file) {
          return res.status(400).json({
            success: false,
            message: "엑셀 파일이 업로드되지 않았습니다.",
          });
        }

        // 업로드된 파일 경로
        const excelFilePath = req.file.path;

        // 엑셀 파일 읽기
        const fileBuffer = fs.readFileSync(excelFilePath);
        const workbook = XLSX.read(fileBuffer, { type: "buffer" });

        // 첫 번째 시트 선택
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];

        // 시트 데이터를 배열로 변환 (첫 행은 헤더로 간주)
        const data = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];

        if (data.length < 2) {
          // 헤더와 최소 1개의 데이터 행이 필요
          return res.status(400).json({
            success: false,
            message: "엑셀 파일이 비어있거나 올바른 형식이 아닙니다.",
          });
        }

        // 헤더 행 가져오기
        const headers = data[0].map((h: any) => String(h).trim().toLowerCase());

        // 필수 컬럼 인덱스 찾기
        const nameIndex = headers.indexOf("공급업체명");
        const addressIndex = headers.indexOf("주소");
        const telIndex = headers.indexOf("전화번호");
        const faxIndex = headers.indexOf("팩스번호");
        const contactPersonIndex = headers.indexOf("담당자");
        const emailIndex = headers.indexOf("이메일");

        if (nameIndex === -1) {
          return res.status(400).json({
            success: false,
            message: "엑셀 파일에 '공급업체명' 컬럼이 필요합니다.",
          });
        }

        // 통계 초기화
        let success = 0;
        let failed = 0;
        const errors: string[] = [];

        // 데이터 처리 (헤더 제외)
        for (let i = 1; i < data.length; i++) {
          const row = data[i];

          // 빈 행 건너뛰기
          if (!row || !row[nameIndex]) {
            continue;
          }

          const name = String(row[nameIndex]).trim();
          const address =
            addressIndex !== -1 && row[addressIndex]
              ? String(row[addressIndex]).trim()
              : "";
          const tel =
            telIndex !== -1 && row[telIndex]
              ? String(row[telIndex]).trim()
              : "";
          const fax =
            faxIndex !== -1 && row[faxIndex]
              ? String(row[faxIndex]).trim()
              : "";
          const contactPerson =
            contactPersonIndex !== -1 && row[contactPersonIndex]
              ? String(row[contactPersonIndex]).trim()
              : "";
          const email =
            emailIndex !== -1 && row[emailIndex]
              ? String(row[emailIndex]).trim()
              : "";

          if (!name) {
            failed++;
            errors.push(`${i + 1}번째 행: 공급업체명이 비어 있습니다.`);
            continue;
          }

          try {
            // 공급업체 데이터 생성
            const supplierData = {
              name,
              address,
              tel,
              fax,
              contactPerson,
              email,
            };

            // 데이터베이스 저장
            await storage.createSupplier(supplierData);
            success++;
          } catch (error) {
            failed++;
            if (error instanceof ZodError) {
              const validationError = fromZodError(error);
              errors.push(`${i + 1}번째 행: ${validationError.message}`);
            } else {
              errors.push(`${i + 1}번째 행: 처리 중 오류가 발생했습니다.`);
            }
          }
        }

        // 임시 파일 삭제
        try {
          fs.unlinkSync(excelFilePath);
        } catch (error) {
          console.error("임시 파일 삭제 오류:", error);
        }

        return res.json({
          success: true,
          message: `${success}개의 공급업체가 성공적으로 등록되었습니다.`,
          successCount: success,
          failedCount: failed,
          errors: errors.length > 0 ? errors : undefined,
        });
      } catch (error) {
        console.error("엑셀 파일 처리 중 오류 발생:", error);
        return res.status(500).json({
          success: false,
          message: "엑셀 파일 처리 중에 오류가 발생했습니다.",
          error: error instanceof Error ? error.message : String(error),
        });
      }
    },
  );

  // 공급업체 샘플 엑셀 파일 다운로드 API
  app.get(
    "/api/suppliers/sample-excel",
    async (_req: Request, res: Response) => {
      try {
        // 동적으로 엑셀 파일 생성
        const workbook = XLSX.utils.book_new();

        // 샘플 데이터 생성 - 배열 형태로 데이터 준비 (헤더 포함)
        const sampleData = [
          ["공급업체명", "주소", "전화번호", "팩스번호", "담당자", "이메일"],
          [
            "한국전기자재 주식회사",
            "서울시 강동구 천호대로 123",
            "02-123-4567",
            "02-123-4568",
            "김철수",
            "sales@koreaemc.com",
          ],
          [
            "대한전선 주식회사",
            "인천시 남동구 산업로 456",
            "032-987-6543",
            "032-987-6544",
            "박영희",
            "info@daehancable.co.kr",
          ],
          [
            "삼성전기 주식회사",
            "경기도 수원시 영통구 삼성로 789",
            "031-456-7890",
            "031-456-7891",
            "이상철",
            "contact@samsungelec.com",
          ],
        ];

        // 배열 데이터를 시트로 변환
        const worksheet = XLSX.utils.aoa_to_sheet(sampleData);

        // 열 너비 설정
        const columnWidths = [
          { wch: 20 }, // 공급업체명
          { wch: 30 }, // 주소
          { wch: 15 }, // 전화번호
          { wch: 15 }, // 팩스번호
          { wch: 15 }, // 담당자
          { wch: 25 }, // 이메일
        ];

        worksheet["!cols"] = columnWidths;

        // 워크북에 시트 추가
        XLSX.utils.book_append_sheet(workbook, worksheet, "공급업체_템플릿");

        // 임시 파일로 저장
        const tempDir = path.resolve(process.cwd(), "temp");
        if (!fs.existsSync(tempDir)) {
          fs.mkdirSync(tempDir, { recursive: true });
        }

        const excelFilePath = path.join(tempDir, "supplier_template.xlsx");
        XLSX.writeFile(workbook, excelFilePath);

        // 다운로드 응답
        res.setHeader(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        );
        res.setHeader(
          "Content-Disposition",
          "attachment; filename=supplier_template.xlsx",
        );

        // 파일 스트림 생성 및 응답으로 전송
        const fileStream = fs.createReadStream(excelFilePath);
        fileStream.pipe(res);

        // 임시 파일 제거 (스트림 종료 후)
        fileStream.on("end", () => {
          try {
            fs.unlinkSync(excelFilePath);
          } catch (error) {
            console.error("임시 파일 삭제 오류:", error);
          }
        });
      } catch (error) {
        console.error("샘플 엑셀 파일 생성 중 오류 발생:", error);
        return res
          .status(500)
          .json({ message: "샘플 엑셀 파일 생성 중에 오류가 발생했습니다." });
      }
    },
  );

  app.get("/api/suppliers/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 공급업체 ID입니다." });
      }

      const supplier = await storage.getSupplierById(id);
      if (!supplier) {
        return res
          .status(404)
          .json({ message: "공급업체를 찾을 수 없습니다." });
      }

      return res.json(supplier);
    } catch (error) {
      console.error("공급업체 조회 중 오류 발생:", error);
      return res
        .status(500)
        .json({ message: "공급업체를 불러오는 중에 오류가 발생했습니다." });
    }
  });

  app.post("/api/suppliers", async (req: Request, res: Response) => {
    try {
      const supplierData = supplierValidationSchema.parse(req.body);
      const newSupplier = await storage.createSupplier(supplierData);
      return res.status(201).json(newSupplier);
    } catch (error) {
      console.error("공급업체 생성 중 오류 발생:", error);

      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }

      return res
        .status(500)
        .json({ message: "공급업체 생성 중에 오류가 발생했습니다." });
    }
  });

  app.put("/api/suppliers/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 공급업체 ID입니다." });
      }

      const supplierData = supplierValidationSchema.parse(req.body);
      const updatedSupplier = await storage.updateSupplier(id, supplierData);

      if (!updatedSupplier) {
        return res
          .status(404)
          .json({ message: "공급업체를 찾을 수 없습니다." });
      }

      return res.json(updatedSupplier);
    } catch (error) {
      console.error("공급업체 업데이트 중 오류 발생:", error);

      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }

      return res
        .status(500)
        .json({ message: "공급업체 업데이트 중에 오류가 발생했습니다." });
    }
  });

  app.delete("/api/suppliers/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 공급업체 ID입니다." });
      }

      const result = await storage.deleteSupplier(id);

      if (!result) {
        return res
          .status(404)
          .json({ message: "공급업체를 찾을 수 없습니다." });
      }

      return res.json({ success: true });
    } catch (error) {
      console.error("공급업체 삭제 중 오류 발생:", error);
      return res
        .status(500)
        .json({ message: "공급업체 삭제 중에 오류가 발생했습니다." });
    }
  });

  // 모든 발주서 조회 API
  app.get("/api/orders", async (_req: Request, res: Response) => {
    try {
      const orders = await storage.getAllOrders();
      return res.json(orders);
    } catch (error) {
      console.error("발주서 목록 조회 중 오류 발생:", error);
      return res
        .status(500)
        .json({ message: "발주서 목록을 불러오는 중에 오류가 발생했습니다." });
    }
  });

  // 발주서 자재 엑셀 파싱 API
  app.post(
    "/api/orders/parse-excel-materials",
    excelUpload.single("file"),
    async (req: Request, res: Response) => {
      try {
        if (!req.file) {
          return res.status(400).json({
            success: false,
            message: "엑셀 파일이 업로드되지 않았습니다.",
          });
        }

        const excelFilePath = req.file.path;
        const fileBuffer = fs.readFileSync(excelFilePath);
        const workbook = XLSX.read(fileBuffer, { type: "buffer" });

        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        const data = XLSX.utils.sheet_to_json(worksheet, {
          header: 1,
        }) as any[][];

        if (data.length <= 1) {
          return res.status(400).json({
            success: false,
            message: "엑셀 파일에 데이터가 없습니다.",
          });
        }

        const headers = data[0] as string[];
        const nameIndex = headers.findIndex(
          (h) =>
            typeof h === "string" &&
            (h.trim() === "자재명" || h.trim().toLowerCase() === "name"),
        );
        const specIndex = headers.findIndex(
          (h) =>
            typeof h === "string" &&
            (h.trim() === "규격" ||
              h.trim().toLowerCase() === "specification" ||
              h.trim().toLowerCase() === "spec"),
        );
        const quantityIndex = headers.findIndex(
          (h) =>
            typeof h === "string" &&
            (h.trim() === "수량" || h.trim().toLowerCase() === "quantity" || h.trim().toLowerCase() === "qty"),
        );
        const priceIndex = headers.findIndex(
          (h) =>
            typeof h === "string" &&
            (h.trim() === "단가" || h.trim().toLowerCase() === "price" || h.trim() === "단가(원)"),
        );

        if (nameIndex === -1) {
          return res.status(400).json({
            success: false,
            message: "엑셀 파일에 '자재명' 컬럼이 필요합니다. (자재명, 규격, 수량, 단가 컬럼을 사용하세요)",
          });
        }

        const materials: any[] = [];

        for (let i = 1; i < data.length; i++) {
          const row = data[i];
          if (!row || !row[nameIndex]) continue;

          const name = String(row[nameIndex]).trim();
          if (!name) continue;

          const spec = specIndex !== -1 && row[specIndex] ? String(row[specIndex]).trim() : "";
          const quantity = quantityIndex !== -1 && row[quantityIndex] ? Number(row[quantityIndex]) || 1 : 1;
          const price = priceIndex !== -1 && row[priceIndex] ? Number(row[priceIndex]) || 0 : 0;

          materials.push({
            name,
            spec,
            quantity,
            price,
            total: quantity * price,
          });
        }

        try {
          fs.unlinkSync(excelFilePath);
        } catch (e) {
          console.error("임시 파일 삭제 오류:", e);
        }

        return res.json({
          success: true,
          materials,
          count: materials.length,
        });
      } catch (error) {
        console.error("엑셀 파일 파싱 오류:", error);
        return res.status(500).json({
          success: false,
          message: "엑셀 파일 처리 중 오류가 발생했습니다.",
        });
      }
    },
  );

  // 발주서 자재 샘플 엑셀 다운로드 API
  app.get(
    "/api/orders/sample-excel-materials",
    async (_req: Request, res: Response) => {
      try {
        const workbook = XLSX.utils.book_new();
        const sampleData = [
          ["자재명", "규격", "수량", "단가"],
          ["CV 케이블", "6SQ x 3C", 100, 5000],
          ["HFIX 전선", "2.5SQ", 200, 1500],
          ["압착단자", "Y형 6SQ", 50, 300],
        ];

        const ws = XLSX.utils.aoa_to_sheet(sampleData);
        ws["!cols"] = [
          { wch: 25 },
          { wch: 20 },
          { wch: 10 },
          { wch: 15 },
        ];

        XLSX.utils.book_append_sheet(workbook, ws, "자재목록");

        const excelBuffer = XLSX.write(workbook, {
          type: "buffer",
          bookType: "xlsx",
        });

        res.setHeader(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        );
        res.setHeader(
          "Content-Disposition",
          "attachment; filename=order_materials_sample.xlsx",
        );

        return res.send(excelBuffer);
      } catch (error) {
        console.error("샘플 파일 생성 오류:", error);
        res.status(500).json({
          success: false,
          message: "샘플 파일 생성 중 오류가 발생했습니다.",
        });
      }
    },
  );

  // 특정 발주서 조회 API
  app.get("/api/orders/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 발주서 ID입니다." });
      }

      const order = await storage.getOrderById(id);
      if (!order) {
        return res.status(404).json({ message: "발주서를 찾을 수 없습니다." });
      }

      return res.json(order);
    } catch (error) {
      console.error("발주서 조회 중 오류 발생:", error);
      return res
        .status(500)
        .json({ message: "발주서를 불러오는 중에 오류가 발생했습니다." });
    }
  });

  // 발주서 생성 API
  app.post("/api/orders", async (req: Request, res: Response) => {
    try {
      // 발주서 데이터 유효성 검사
      const orderData = orderValidationSchema.parse(req.body);

      // 발주번호 생성: 현재 날짜 + 4자리 랜덤 숫자 (예: SS-YYYYMMDD-XXXX)
      const today = new Date();
      const dateStr =
        today.getFullYear().toString() +
        (today.getMonth() + 1).toString().padStart(2, "0") +
        today.getDate().toString().padStart(2, "0");
      const randomNum = Math.floor(1000 + Math.random() * 9000); // 1000~9999
      const orderNumber = `SS-${dateStr}-${randomNum}`;

      // 발주번호 추가
      const orderDataWithNumber = {
        ...orderData,
        orderNumber,
      };

      // 발주서 저장
      const newOrder = await storage.createOrder(orderDataWithNumber);

      return res.status(201).json(newOrder);
    } catch (error) {
      console.error("발주서 생성 중 오류 발생:", error);

      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }

      return res
        .status(500)
        .json({ message: "발주서 생성 중에 오류가 발생했습니다." });
    }
  });

  // 발주서 업데이트 API
  app.put("/api/orders/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 발주서 ID입니다." });
      }

      // 요청에서 데이터와 변경 설명 추출
      const { orderData, changeDescription } = req.body.orderData
        ? req.body
        : { orderData: req.body, changeDescription: "발주서 정보 수정" };

      // 발주서 데이터 유효성 검사
      const validatedOrderData = orderValidationSchema.parse(orderData);

      // 발주서 업데이트
      const updatedOrder = await storage.updateOrder(
        id,
        validatedOrderData,
        changeDescription,
      );

      if (!updatedOrder) {
        return res.status(404).json({ message: "발주서를 찾을 수 없습니다." });
      }

      // PDF 재생성 (수정된 내용 반영)
      try {
        const order = updatedOrder;
        const company = order.companyId
          ? await storage.getCompanyById(order.companyId)
          : undefined;
        const pdfDoc = await generatePdf(order, company);

        // PDF 파일 저장
        if (!fs.existsSync("pdf")) {
          fs.mkdirSync("pdf", { recursive: true });
        }

        const pdfFileName = `order-${order.id}-${Date.now()}.pdf`;
        const pdfPath = path.join("pdf", pdfFileName);

        pdfDoc.pipe(fs.createWriteStream(pdfPath));
        pdfDoc.end();

        // PDF URL 업데이트
        const pdfUrl = `/api/orders/${order.id}/pdf`;
        await storage.updateOrderPdfUrl(order.id, pdfUrl);
      } catch (pdfError) {
        console.error("PDF 자동 재생성 실패:", pdfError);
        // PDF 생성 실패해도 발주서 수정은 성공으로 처리
      }

      return res.json(updatedOrder);
    } catch (error) {
      console.error("발주서 업데이트 중 오류 발생:", error);

      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }

      return res
        .status(500)
        .json({ message: "발주서 업데이트 중에 오류가 발생했습니다." });
    }
  });

  // 발주서 삭제 API
  app.delete("/api/orders/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 발주서 ID입니다." });
      }

      const result = await storage.deleteOrder(id);

      if (!result) {
        return res.status(404).json({ message: "발주서를 찾을 수 없습니다." });
      }

      return res.json({ success: true });
    } catch (error) {
      console.error("발주서 삭제 중 오류 발생:", error);
      return res
        .status(500)
        .json({ message: "발주서 삭제 중에 오류가 발생했습니다." });
    }
  });

  // PDF 생성 API
  app.post(
    "/api/orders/:id/generate-pdf",
    async (req: Request, res: Response) => {
      try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res
            .status(400)
            .json({ message: "유효하지 않은 발주서 ID입니다." });
        }

        // 요청 본문에서 업데이트된 공급업체 정보가 있으면 우선 발주서 업데이트
        if (req.body && req.body.supplier && req.body.company) {
          console.log("발주서 업데이트 - 공급업체 정보:", req.body.company);
          await storage.updateOrder(id, {
            company: req.body.company,
          });
        }

        // 업데이트된 발주서 데이터 조회
        const order = await storage.getOrderById(id);
        if (!order) {
          return res
            .status(404)
            .json({ message: "발주서를 찾을 수 없습니다." });
        }

        // 발주하는 회사 정보 조회 (기본 회사 또는 발주서에 지정된 회사)
        let company;
        if (order.companyId) {
          try {
            company = await storage.getCompanyById(order.companyId);
          } catch (error) {
            console.error("회사 정보 조회 오류:", error);
          }
        }

        if (!company) {
          try {
            company = await storage.getDefaultCompany();
          } catch (error) {
            console.error("기본 회사 정보 조회 오류:", error);
          }
        }

        // 항상 새 PDF를 생성하기 위해 고유한 타임스탬프 사용
        const timestamp = new Date().getTime();
        const pdfDir = path.resolve(process.cwd(), "pdf");
        const pdfFileName = `order-${id}-${timestamp}.pdf`;
        const pdfPath = path.join(pdfDir, pdfFileName);

        // PDF 디렉토리가 없으면 생성
        if (!fs.existsSync(pdfDir)) {
          fs.mkdirSync(pdfDir, { recursive: true });
        }

        try {
          // 새로운 pdfmake 기반 PDF 생성 모듈 사용
          const pdfGenerator = await import("./pdfmake-generator.js");

          // 디버깅: 발주서 데이터 자세하게 확인
          console.log("PDF 생성 중 발주서 데이터:", {
            id: order.id,
            orderNumber: order.orderNumber,
            remarks: order.remarks,
            remarksType: typeof order.remarks,
            remarksEmpty: order.remarks === "",
            remarksNull: order.remarks === null,
            pdfPath,
          });

          // 비고사항이 null이면 빈 문자열로 변환
          if (order.remarks === null) {
            order.remarks = "";
          }

          // 공급업체 정보 조회
          let supplierData = null;
          if (order.supplierId) {
            try { supplierData = await storage.getSupplierById(order.supplierId); } catch (_) {}
          }

          // 전자결재 이력 조회 + 직급 정보 결합
          const approvals = await storage.getOrderApprovals(id);
          const allApproversForPdf1 = await storage.getAllApprovers();
          const approvalsWithPos = approvals.map(a => {
            const found = a.approverId ? allApproversForPdf1.find(ap => ap.id === a.approverId) : null;
            return { ...a, approverPosition: found?.position ?? null };
          });

          // pdfmake로 PDF 생성
          await pdfGenerator.generateOrderPdf({ ...order, approvals: approvalsWithPos, supplier: supplierData ?? null }, company, pdfPath);

          // 발주서 PDF URL 업데이트
          const pdfUrl = `/api/orders/${id}/pdf?t=${timestamp}`;
          await storage.updateOrderPdfUrl(id, pdfPath);

          return res.json({
            success: true,
            pdfUrl,
            pdfFileName,
          });
        } catch (pdfError) {
          console.error("PDF 생성 프로세스 오류:", pdfError);
          return res.status(500).json({
            success: false,
            message: "PDF 생성 중에 오류가 발생했습니다.",
            error: pdfError.message,
          });
        }
      } catch (error) {
        console.error("PDF 생성 중 오류 발생:", error);
        return res
          .status(500)
          .json({ message: "PDF 생성 중에 오류가 발생했습니다." });
      }
    },
  );

  // PDF 다운로드/미리보기 API
  app.get("/api/orders/:id/pdf", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 발주서 ID입니다." });
      }

      const order = await storage.getOrderById(id);
      if (!order) {
        return res.status(404).json({ message: "발주서를 찾을 수 없습니다." });
      }

      // 결재 정보가 포함된 최신 PDF를 항상 새로 생성
      try {
        // 발주하는 회사 정보 조회
        let company;
        if (order.companyId) {
          try { company = await storage.getCompanyById(order.companyId); } catch {}
        }
        if (!company) {
          try { company = await storage.getDefaultCompany(); } catch {}
        }

        const timestamp = new Date().getTime();
        const pdfDir = path.resolve(process.cwd(), "pdf");
        const pdfFileName2 = `order-${id}-${timestamp}.pdf`;
        const pdfPath = path.join(pdfDir, pdfFileName2);

        if (!fs.existsSync(pdfDir)) {
          fs.mkdirSync(pdfDir, { recursive: true });
        }

        const pdfGenerator = await import("./pdfmake-generator.js");

        if (order.remarks === null) {
          order.remarks = "";
        }

        // 공급업체 정보 조회
        let supplierDataView = null;
        if (order.supplierId) {
          try { supplierDataView = await storage.getSupplierById(order.supplierId); } catch (_) {}
        }

        // 전자결재 이력 조회 + 직급 정보 결합 (최신 상태 반영)
        const approvalsForView = await storage.getOrderApprovals(id);
        const allApproversForPdf2 = await storage.getAllApprovers();
        const approvalsForViewWithPos = approvalsForView.map(a => {
          const found = a.approverId ? allApproversForPdf2.find(ap => ap.id === a.approverId) : null;
          return { ...a, approverPosition: found?.position ?? null };
        });

        await pdfGenerator.generateOrderPdf({ ...order, approvals: approvalsForViewWithPos, supplier: supplierDataView ?? null }, company, pdfPath);
        await storage.updateOrderPdfUrl(id, pdfPath);
        order.pdfUrl = pdfPath;
      } catch (pdfError) {
        console.error("PDF 생성 프로세스 오류:", pdfError);
        // 캐시된 파일이 있으면 폴백으로 사용
        if (!order.pdfUrl || !fs.existsSync(order.pdfUrl)) {
          return res.status(500).json({ message: "PDF 생성 중에 오류가 발생했습니다." });
        }
      }

      // 파일 이름 추출
      const pdfFileName = path.basename(order.pdfUrl);

      // 미리보기 모드인지 확인 (query parameter 'preview'가 존재하면 미리보기 모드)
      const isPreview = req.query.preview !== undefined;

      // 캐시 비활성화
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("Expires", "0");
      res.setHeader("Content-Type", "application/pdf");

      // 미리보기 모드이면 inline으로 표시, 아니면 다운로드
      if (isPreview) {
        res.setHeader(
          "Content-Disposition",
          `inline; filename=${encodeURIComponent(pdfFileName)}`,
        );
      } else {
        res.setHeader(
          "Content-Disposition",
          `attachment; filename=${encodeURIComponent(pdfFileName)}`,
        );
      }

      const fileStream = fs.createReadStream(order.pdfUrl);
      fileStream.pipe(res);
    } catch (error) {
      console.error("PDF 다운로드/미리보기 중 오류 발생:", error);
      return res
        .status(500)
        .json({ message: "PDF 다운로드/미리보기 중에 오류가 발생했습니다." });
    }
  });

  // 이메일 발송 API
  app.post(
    "/api/orders/:id/send-email",
    async (req: Request, res: Response) => {
      try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res
            .status(400)
            .json({ message: "유효하지 않은 발주서 ID입니다." });
        }

        const order = await storage.getOrderById(id);
        if (!order) {
          return res
            .status(404)
            .json({ message: "발주서를 찾을 수 없습니다." });
        }

        const { recipientEmail, subject, message } = req.body;

        if (!recipientEmail || !subject || !message) {
          return res
            .status(400)
            .json({ message: "이메일 정보가 유효하지 않습니다." });
        }

        // DB에서 이메일 설정 정보 가져오기
        const emailSettings = await storage.getDefaultEmailSetting();
        if (!emailSettings) {
          return res.status(500).json({
            message:
              "기본 이메일 설정을 찾을 수 없습니다. 설정 페이지에서 이메일 설정을 추가하세요.",
          });
        }

        const emailUser = emailSettings.username;
        const emailPass = emailSettings.password;
        const emailHost = emailSettings.host;
        const emailPort = emailSettings.port;
        const secure = emailSettings.secure;

        if (!emailUser || !emailPass || !emailHost || !emailPort) {
          return res.status(500).json({
            message:
              "이메일 설정이 올바르지 않습니다. 설정 페이지에서 이메일 설정을 확인하세요.",
          });
        }

        // PDF 파일 경로 확인
        let pdfPath = "";

        // PDF가 이미 생성되어 있고 파일이 존재하는지 확인
        if (order.pdfUrl && fs.existsSync(order.pdfUrl)) {
          pdfPath = order.pdfUrl;
        } else {
          // PDF가 없으면 먼저 생성
          try {
            // 발주하는 회사 정보 조회 (기본 회사 또는 발주서에 지정된 회사)
            let company;
            if (order.companyId) {
              try {
                company = await storage.getCompanyById(order.companyId);
              } catch (error) {
                console.error("회사 정보 조회 오류:", error);
              }
            }

            if (!company) {
              try {
                company = await storage.getDefaultCompany();
              } catch (error) {
                console.error("기본 회사 정보 조회 오류:", error);
              }
            }

            // 항상 새 PDF를 생성하기 위해 고유한 타임스탬프 사용
            const timestamp = new Date().getTime();
            const pdfDir = path.resolve(process.cwd(), "pdf");
            const pdfFileName = `order-${id}-${timestamp}.pdf`;
            pdfPath = path.join(pdfDir, pdfFileName);

            // PDF 디렉토리가 없으면 생성
            if (!fs.existsSync(pdfDir)) {
              fs.mkdirSync(pdfDir, { recursive: true });
            }

            // 새로운 pdfmake 기반 PDF 생성 모듈 사용
            const pdfGenerator = await import("./pdfmake-generator.js");

            // 디버깅: 발주서 데이터 확인
            console.log("PDF 생성 중 발주서 데이터 (이메일 보내기):", {
              id: order.id,
              orderNumber: order.orderNumber,
              remarks: order.remarks,
              remarksType: typeof order.remarks,
              pdfPath,
            });

            // 비고사항이 null이면 빈 문자열로 변환
            if (order.remarks === null) {
              order.remarks = "";
            }

            // 공급업체 정보 조회
            let supplierDataEmail = null;
            if (order.supplierId) {
              try { supplierDataEmail = await storage.getSupplierById(order.supplierId); } catch (_) {}
            }

            // 전자결재 이력 조회 + 직급 정보 결합
            const approvalsForEmail = await storage.getOrderApprovals(id);
            const allApproversForPdf3 = await storage.getAllApprovers();
            const approvalsForEmailWithPos = approvalsForEmail.map(a => {
              const found = a.approverId ? allApproversForPdf3.find(ap => ap.id === a.approverId) : null;
              return { ...a, approverPosition: found?.position ?? null };
            });

            // HTML 템플릿으로 PDF 생성
            await pdfGenerator.generateOrderPdf({ ...order, approvals: approvalsForEmailWithPos, supplier: supplierDataEmail ?? null }, company, pdfPath);

            // 발주서 PDF URL 업데이트
            await storage.updateOrderPdfUrl(id, pdfPath);
          } catch (error) {
            console.error(
              "PDF 생성 오류:",
              error instanceof Error ? error.message : String(error),
            );
            return res
              .status(500)
              .json({ message: "PDF 생성 중 오류가 발생했습니다." });
          }
        }

        // 파일 존재 확인
        if (!fs.existsSync(pdfPath)) {
          return res
            .status(404)
            .json({ message: "PDF 파일을 생성할 수 없습니다." });
        }

        console.log("이메일 설정:", {
          host: emailHost,
          port: emailPort,
          secure: secure,
          auth: {
            user: emailUser,
            pass: "********", // 보안을 위해 비밀번호는 로그에 표시하지 않음
          },
        });

        // 이메일 전송 설정
        const transportOptions = {
          host: emailHost,
          port: emailPort,
          secure: secure, // true = 465, false = 587/other ports
          auth: {
            user: emailUser,
            pass: emailPass,
          },
        };
        const transporter = nodemailer.createTransport(transportOptions as any);

        // 이메일 옵션
        const mailOptions = {
          from: emailUser,
          to: recipientEmail,
          subject: subject,
          text: message,
          attachments: [
            {
              filename: path.basename(pdfPath),
              path: pdfPath,
            },
          ],
        };

        console.log("보내는 이메일 정보:", {
          from: emailUser,
          to: recipientEmail,
          subject: subject,
          attachmentPath: pdfPath,
        });

        // 이메일 전송
        await transporter.sendMail(mailOptions);

        return res.json({
          success: true,
          message: "이메일이 성공적으로 전송되었습니다.",
        });
      } catch (error) {
        console.error("이메일 발송 중 오류 발생:", error);
        return res.status(500).json({
          message: "이메일 발송 중에 오류가 발생했습니다.",
          error: error instanceof Error ? error.message : String(error),
        });
      }
    },
  );

  // 이메일 설정 테스트 API
  app.post("/api/email-settings/test", async (req: Request, res: Response) => {
    try {
      const { host, port, secure, username, password, recipientEmail } =
        req.body;

      if (!host || !port || !username || !password || !recipientEmail) {
        return res.status(400).json({ message: "모든 필드를 입력해주세요." });
      }

      // 네이버메일 사용 시 '@naver.com' 포함 여부 확인
      let formattedUsername = username;
      if (
        host.includes("naver.com") &&
        !username.includes("@naver.com") &&
        !username.includes("@")
      ) {
        formattedUsername = `${username}@naver.com`;
        console.log(
          "네이버 이메일 형식 자동 수정:",
          username,
          "->",
          formattedUsername,
        );
      }

      console.log("이메일 테스트 설정:", {
        host,
        port,
        secure,
        auth: {
          user: formattedUsername,
          pass: "********", // 보안을 위해 비밀번호는 로그에 표시하지 않음
        },
        recipientEmail,
      });

      // 이메일 전송 설정
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: secure === 1, // true = 465, false = 587/other ports
        auth: {
          user: formattedUsername,
          pass: password,
        },
      });

      // 이메일 옵션
      const mailOptions = {
        from: formattedUsername,
        to: recipientEmail,
        subject: "이메일 설정 테스트",
        text: "이 이메일은 이메일 설정이 올바르게 작동하는지 확인하기 위한 테스트 이메일입니다.",
        html: "<p>이 이메일은 이메일 설정이 올바르게 작동하는지 확인하기 위한 테스트 이메일입니다.</p>",
      };

      // 이메일 전송
      const info = await transporter.sendMail(mailOptions);

      return res.json({
        success: true,
        message: "테스트 이메일이 성공적으로 전송되었습니다.",
        messageId: info.messageId,
      });
    } catch (error) {
      console.error("이메일 테스트 중 오류 발생:", error);

      let errorMessage = "이메일 전송 중에 오류가 발생했습니다.";

      // 네이버 계정 인증 오류인 경우 도움말 제공
      if (
        error instanceof Error &&
        error.message.includes("Username and Password not accepted")
      ) {
        errorMessage =
          "네이버 계정 인증에 실패했습니다. 다음 사항을 확인해주세요:\n" +
          "1. 계정명에 '@naver.com'을 포함했는지 확인\n" +
          "2. 일반 비밀번호가 아닌 '네이버 앱 비밀번호'를 사용해야 할 수 있습니다.\n" +
          "   - 네이버 메일 > 환경설정 > POP3/IMAP 설정 > '원본 저장' POP3/SMTP 사용 설정 > '앱 비밀번호' 생성 후 사용";
      }

      return res.status(500).json({
        message: errorMessage,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // 발주담당자 관련 API 라우트
  app.get("/api/staff-members", async (_req: Request, res: Response) => {
    try {
      const staffMembers = await storage.getAllStaffMembers();
      res.json(staffMembers);
    } catch (error) {
      console.error("발주담당자 조회 중 오류 발생:", error);
      res.status(500).json({
        success: false,
        message: "발주담당자 목록을 가져오는 중 오류가 발생했습니다.",
      });
    }
  });

  app.get("/api/staff-members/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 발주담당자 ID입니다." });
      }

      const staffMember = await storage.getStaffMemberById(id);
      if (!staffMember) {
        return res
          .status(404)
          .json({ message: "발주담당자를 찾을 수 없습니다." });
      }

      return res.json(staffMember);
    } catch (error) {
      console.error("발주담당자 조회 중 오류 발생:", error);
      return res.status(500).json({
        message: "발주담당자 정보를 가져오는 중 오류가 발생했습니다.",
      });
    }
  });

  app.post("/api/staff-members", async (req: Request, res: Response) => {
    try {
      const staffData = staffMemberValidationSchema.parse(req.body);
      const newStaffMember = await storage.createStaffMember(staffData);
      return res.status(201).json(newStaffMember);
    } catch (error) {
      console.error("발주담당자 생성 중 오류 발생:", error);

      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }

      return res
        .status(500)
        .json({ message: "발주담당자 정보 생성 중 오류가 발생했습니다." });
    }
  });

  app.put("/api/staff-members/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 발주담당자 ID입니다." });
      }

      const staffData = staffMemberValidationSchema.parse(req.body);
      const updatedStaffMember = await storage.updateStaffMember(id, staffData);

      if (!updatedStaffMember) {
        return res
          .status(404)
          .json({ message: "발주담당자를 찾을 수 없습니다." });
      }

      return res.json(updatedStaffMember);
    } catch (error) {
      console.error("발주담당자 정보 업데이트 중 오류 발생:", error);

      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }

      return res
        .status(500)
        .json({ message: "발주담당자 정보 업데이트 중 오류가 발생했습니다." });
    }
  });

  app.delete("/api/staff-members/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res
          .status(400)
          .json({ message: "유효하지 않은 발주담당자 ID입니다." });
      }

      const success = await storage.deleteStaffMember(id);
      if (!success) {
        return res
          .status(404)
          .json({ message: "발주담당자를 찾을 수 없습니다." });
      }

      return res.json({
        success: true,
        message: "발주담당자가 삭제되었습니다.",
      });
    } catch (error) {
      console.error("발주담당자 삭제 중 오류 발생:", error);
      return res
        .status(500)
        .json({ message: "발주담당자 삭제 중 오류가 발생했습니다." });
    }
  });

  // ==================== 결재자 관리 API ====================

  // 결재자 목록 조회
  app.get("/api/approvers", async (_req: Request, res: Response) => {
    try {
      const approvers = await storage.getAllApprovers();
      // 비밀번호 제외하고 반환
      return res.json(approvers.map(a => ({ ...a, password: undefined })));
    } catch (error) {
      return res.status(500).json({ message: "결재자 목록 조회 중 오류가 발생했습니다." });
    }
  });

  // 결재자 로그인
  app.post("/api/approvers/login", async (req: Request, res: Response) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ message: "아이디와 비밀번호를 입력해주세요." });
      }
      const approver = await storage.getApproverByUsername(username);
      if (!approver || approver.password !== password) {
        return res.status(401).json({ message: "아이디 또는 비밀번호가 일치하지 않습니다." });
      }
      return res.json({ ...approver, password: undefined });
    } catch (error) {
      return res.status(500).json({ message: "로그인 중 오류가 발생했습니다." });
    }
  });

  // 결재자 등록
  app.post("/api/approvers", async (req: Request, res: Response) => {
    try {
      const data = req.body;
      if (!data.name || !data.username || !data.password || !data.role) {
        return res.status(400).json({ message: "이름, 아이디, 비밀번호, 역할은 필수입니다." });
      }
      // 중복 아이디 확인
      const existing = await storage.getApproverByUsername(data.username);
      if (existing) {
        return res.status(400).json({ message: "이미 사용 중인 아이디입니다." });
      }
      const approver = await storage.createApprover(data);
      return res.status(201).json({ ...approver, password: undefined });
    } catch (error) {
      return res.status(500).json({ message: "결재자 등록 중 오류가 발생했습니다." });
    }
  });

  // 결재자 수정
  app.put("/api/approvers/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "유효하지 않은 ID입니다." });
      const data = req.body;
      // 아이디 변경 시 중복 확인
      if (data.username) {
        const existing = await storage.getApproverByUsername(data.username);
        if (existing && existing.id !== id) {
          return res.status(400).json({ message: "이미 사용 중인 아이디입니다." });
        }
      }
      const updated = await storage.updateApprover(id, data);
      if (!updated) return res.status(404).json({ message: "결재자를 찾을 수 없습니다." });
      return res.json({ ...updated, password: undefined });
    } catch (error) {
      return res.status(500).json({ message: "결재자 수정 중 오류가 발생했습니다." });
    }
  });

  // 결재자 삭제
  app.delete("/api/approvers/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "유효하지 않은 ID입니다." });
      await storage.deleteApprover(id);
      return res.json({ success: true, message: "결재자가 삭제되었습니다." });
    } catch (error) {
      return res.status(500).json({ message: "결재자 삭제 중 오류가 발생했습니다." });
    }
  });

  // ==================== 전자결재 API ====================

  // 발주서 결재 현황 조회
  app.get("/api/order-approvals/:orderId", async (req: Request, res: Response) => {
    try {
      const orderId = parseInt(req.params.orderId);
      if (isNaN(orderId)) return res.status(400).json({ message: "유효하지 않은 발주서 ID입니다." });
      const approvals = await storage.getOrderApprovals(orderId);
      return res.json(approvals);
    } catch (error) {
      return res.status(500).json({ message: "결재 현황 조회 중 오류가 발생했습니다." });
    }
  });

  // 결재 요청 (발주서에 결재 프로세스 시작)
  app.post("/api/order-approvals", async (req: Request, res: Response) => {
    try {
      const { orderId, drafterName } = req.body;
      if (!orderId) return res.status(400).json({ message: "발주서 ID가 필요합니다." });
      if (!drafterName || !drafterName.trim()) return res.status(400).json({ message: "기안자 이름을 입력해주세요." });

      const order = await storage.getOrderById(orderId);
      if (!order) return res.status(404).json({ message: "발주서를 찾을 수 없습니다." });

      // 기존 결재 이력 삭제
      await storage.deleteOrderApprovals(orderId);

      // 검토자, 승인자는 결재자 관리에서 조회
      const allApprovers = await storage.getAllApprovers();
      const reviewer = allApprovers.find(a => a.role === 'reviewer');
      const approver = allApprovers.find(a => a.role === 'approver');

      // 3단계 결재 이력 생성 (기안자는 직접 입력한 이름 사용 → 기안 즉시 approved 처리)
      const now = new Date();
      const steps = [
        { step: 1, role: 'drafter', approverId: null, approverName: drafterName.trim(), status: 'approved', approvedAt: now },
        { step: 2, role: 'reviewer', approverId: reviewer?.id ?? null, approverName: reviewer?.name ?? null, status: 'pending', approvedAt: null },
        { step: 3, role: 'approver', approverId: approver?.id ?? null, approverName: approver?.name ?? null, status: 'waiting', approvedAt: null },
      ];

      const createdApprovals = [];
      for (const s of steps) {
        const approval = await storage.createOrderApproval({
          orderId,
          step: s.step,
          role: s.role,
          approverId: s.approverId,
          approverName: s.approverName,
          status: s.status,
          approvedAt: s.approvedAt,
        } as any);
        createdApprovals.push(approval);
      }

      // 발주서 결재 상태 업데이트
      await storage.updateOrder(orderId, { approvalStatus: 'pending' } as any);

      return res.status(201).json({ success: true, approvals: createdApprovals });
    } catch (error) {
      console.error("결재 요청 오류:", error);
      return res.status(500).json({ message: "결재 요청 중 오류가 발생했습니다." });
    }
  });

  // 결재 처리 (승인 또는 반려)
  app.put("/api/order-approvals/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "유효하지 않은 ID입니다." });

      const { status, comment, approverId } = req.body;
      if (!status || !['approved', 'rejected'].includes(status)) {
        return res.status(400).json({ message: "status는 'approved' 또는 'rejected'이어야 합니다." });
      }

      // 결재자 정보 조회
      let approverName = null;
      if (approverId) {
        const approver = await storage.getApproverById(approverId);
        approverName = approver?.name ?? null;
      }

      const updated = await storage.updateOrderApproval(id, {
        status,
        comment: comment || null,
        approverName,
        approvedAt: new Date(),
      });

      if (!updated) return res.status(404).json({ message: "결재 이력을 찾을 수 없습니다." });

      // 다음 단계 활성화 또는 최종 상태 처리
      const allSteps = await storage.getOrderApprovals(updated.orderId);

      if (status === 'rejected') {
        // 반려 시 발주서 상태 업데이트
        await storage.updateOrder(updated.orderId, { approvalStatus: 'rejected' } as any);
      } else if (status === 'approved') {
        const nextStep = allSteps.find(s => s.step === updated.step + 1);
        if (nextStep) {
          await storage.updateOrderApproval(nextStep.id, { status: 'pending' });
        } else {
          // 모든 단계 승인 완료
          await storage.updateOrder(updated.orderId, { approvalStatus: 'approved' } as any);
        }
      }

      return res.json({ success: true, approval: updated });
    } catch (error) {
      console.error("결재 처리 오류:", error);
      return res.status(500).json({ message: "결재 처리 중 오류가 발생했습니다." });
    }
  });

  // 결재 취소 (발주서 결재 상태 초기화)
  app.delete("/api/order-approvals/order/:orderId", async (req: Request, res: Response) => {
    try {
      const orderId = parseInt(req.params.orderId);
      if (isNaN(orderId)) return res.status(400).json({ message: "유효하지 않은 발주서 ID입니다." });
      await storage.deleteOrderApprovals(orderId);
      await storage.updateOrder(orderId, { approvalStatus: 'none' } as any);
      return res.json({ success: true, message: "결재가 취소되었습니다." });
    } catch (error) {
      return res.status(500).json({ message: "결재 취소 중 오류가 발생했습니다." });
    }
  });

  const httpServer = createServer(app);
  // PDF 파일 업로드 및 자재 정보 추출 API
  app.post(
    "/api/upload-pdf",
    pdfUpload.single("pdfFile"),
    async (req: Request, res: Response) => {
      try {
        if (!req.file) {
          return res.status(400).json({
            success: false,
            message: "PDF 파일이 업로드되지 않았습니다.",
          });
        }

        // 업로드된 PDF 파일 경로
        const pdfFilePath = req.file.path;

        try {
          // PDF 파일에서 자재 정보 추출
          const materials = await extractMaterialsFromPDF(pdfFilePath);

          // 추출된 자재 정보 반환
          return res.json({
            success: true,
            message: `PDF 파일에서 ${materials.length}개의 자재 정보가 추출되었습니다.`,
            materials,
          });
        } catch (extractError) {
          console.error("PDF 파일 분석 중 오류 발생:", extractError);
          return res.status(500).json({
            success: false,
            message: "PDF 파일 분석 중 오류가 발생했습니다.",
          });
        } finally {
          // 분석 후 업로드된 파일 삭제 (선택적)
          // fs.unlinkSync(pdfFilePath);
        }
      } catch (error) {
        console.error("PDF 파일 업로드 중 오류 발생:", error);
        return res.status(500).json({
          success: false,
          message: "PDF 파일 업로드 중 오류가 발생했습니다.",
        });
      }
    },
  );

  // 자재 카테고리 관련 API 라우트
  app.get("/api/material-categories", async (_req: Request, res: Response) => {
    try {
      const categories = await storage.getAllMaterialCategories();
      res.json(categories);
    } catch (error) {
      console.error("자재 카테고리 조회 중 오류 발생:", error);
      res.status(500).json({
        success: false,
        message: "자재 카테고리 목록을 가져오는 중 오류가 발생했습니다.",
      });
    }
  });

  app.get(
    "/api/material-categories/paginated",
    async (req: Request, res: Response) => {
      try {
        const page = parseInt(req.query.page as string) || 1; // 페이지 번호
        const limit = parseInt(req.query.limit as string) || 50; // 페이지당 항목 수
        const search = (req.query.search as string) || ""; // 검색어

        // 페이지네이션 및 검색 적용하여 자재 카테고리 조회
        const result = await storage.getMaterialCategoriesPaginated(
          page,
          limit,
          search,
        );
        res.json(result);
      } catch (error) {
        console.error("자재 카테고리 조회 중 오류 발생:", error);
        res.status(500).json({
          success: false,
          message: "자재 카테고리 목록을 가져오는 중 오류가 발생했습니다.",
        });
      }
    },
  );

  // 엑셀 파일을 통한 자재 카테고리 대량 등록 API
  app.post(
    "/api/material-categories/upload",
    excelUpload.single("file"),
    async (req: Request, res: Response) => {
      try {
        if (!req.file) {
          return res.status(400).json({
            success: false,
            message: "엑셀 파일이 업로드되지 않았습니다.",
          });
        }

        // 파일 경로
        const excelFilePath = req.file.path;

        // 엑셀 파일 읽기
        const fileBuffer = fs.readFileSync(excelFilePath);
        const workbook = XLSX.read(fileBuffer, { type: "buffer" });

        // 첫 번째 시트 선택
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        // 데이터 추출 (헤더 포함)
        const data = XLSX.utils.sheet_to_json(worksheet, {
          header: 1,
        }) as any[][];

        if (data.length <= 1) {
          // 데이터가 없는 경우 (헤더만 있음)
          return res.status(400).json({
            success: false,
            message: "엑셀 파일에 데이터가 없습니다.",
          });
        }

        // 헤더 확인 (첫 번째 행)
        const headers = data[0] as string[];
        const nameIndex = headers.findIndex(
          (h) =>
            typeof h === "string" &&
            (h.trim().toLowerCase() === "자재명" ||
              h.trim().toLowerCase() === "name"),
        );
        const specIndex = headers.findIndex(
          (h) =>
            typeof h === "string" &&
            (h.trim().toLowerCase() === "규격" ||
              h.trim().toLowerCase() === "specification" ||
              h.trim().toLowerCase() === "spec"),
        );
        // 단위 컬럼 (선택사항)
        const unitIndex = headers.findIndex(
          (h) =>
            typeof h === "string" &&
            (h.trim().toLowerCase() === "단위" ||
              h.trim().toLowerCase() === "unit"),
        );

        if (nameIndex === -1 || specIndex === -1) {
          return res.status(400).json({
            success: false,
            message: "엑셀 파일에 '자재명'과 '규격' 컬럼이 필요합니다.",
          });
        }

        // 통계 초기화
        let success = 0;
        let skipped = 0;
        let failed = 0;
        const errors: string[] = [];

        // 기존 자재 카테고리 목록 조회 (중복 확인용)
        const existingCategories = await storage.getAllMaterialCategories();

        // 데이터 처리 (헤더 제외)
        for (let i = 1; i < data.length; i++) {
          const row = data[i];

          // 빈 행 건너뛰기
          if (!row || !row[nameIndex]) {
            continue;
          }

          const name = String(row[nameIndex]).trim();
          const specification = row[specIndex]
            ? String(row[specIndex]).trim()
            : "";
          // 단위가 있으면 사용, 없으면 기본값 '개' 사용
          const unit =
            unitIndex !== -1 && row[unitIndex]
              ? String(row[unitIndex]).trim()
              : "개";

          if (!name) {
            failed++;
            errors.push(`${i + 1}번째 행: 자재명이 비어 있습니다.`);
            continue;
          }

          try {
            // 중복 확인: 같은 자재명과 규격을 가진 항목이 있는지 확인
            const isDuplicate = existingCategories.some(
              (cat) => cat.name === name && cat.specification === specification,
            );

            if (isDuplicate) {
              // 중복 항목은 건너뛰기
              skipped++;
              continue;
            }

            // 자재 카테고리 데이터 생성
            const materialCategoryData = {
              name,
              specification,
              unit,
            };

            // 데이터베이 r� 저장
            await storage.createMaterialCategory(materialCategoryData);
            success++;
          } catch (error) {
            failed++;
            if (error instanceof ZodError) {
              const validationError = fromZodError(error);
              errors.push(`${i + 1}번째 행: ${validationError.message}`);
            } else {
              errors.push(`${i + 1}번째 행: 처리 중 오류가 발생했습니다.`);
            }
          }
        }

        // 임시 파일 삭제
        try {
          fs.unlinkSync(excelFilePath);
        } catch (error) {
          console.error("임시 파일 삭제 오류:", error);
        }

        return res.json({
          success: true,
          message: `${success}개의 자재 카테고리가 등록되었습니다. ${skipped}개의 중복 항목은 건너뛰었습니다.`,
          successCount: success,
          failedCount: failed,
          skippedCount: skipped,
          errors: errors.length > 0 ? errors : undefined,
        });
      } catch (error) {
        console.error("엑셀 파일 처리 중 오류 발생:", error);
        return res.status(500).json({
          success: false,
          message: "엑셀 파일 처리 중에 오류가 발생했습니다.",
          error: error instanceof Error ? error.message : String(error),
        });
      }
    },
  );

  // 샘플 엑셀 파일 다운로드 API - 경로 순서 중요! :id 앞에 위치해야 함
  app.get(
    "/api/material-categories/sample-excel",
    async (_req: Request, res: Response) => {
      try {
        // 동적으로 엑셀 파일 생성
        const workbook = XLSX.utils.book_new();

        // 샘플 데이터 생성 - 배열 형태로 데이터 준비 (헤더 포함)
        const sampleData = [
          ["자재명", "규격", "단위"],
          ["CV", "6SQ", "m"],
          ["CV", "10SQ", "m"],
          ["HFIX", "6SQ", "m"],
          ["점퍼선", "2.5SQ", "m"],
          ["압착단자", "Y형 6SQ", "개"],
          ["케이블타이", "소", "묶음"],
          ["케이블타이", "중", "묶음"],
          ["케이블타이", "대", "묶음"],
        ];

        // 워크시트 생성 (배열 데이터로부터 생성)
        const ws = XLSX.utils.aoa_to_sheet(sampleData);

        // 열 너비 설정
        ws["!cols"] = [
          { wch: 20 }, // A열 너비
          { wch: 20 }, // B열 너비
          { wch: 10 }, // C열 너비
        ];

        // 워크시트를 워크북에 추가
        XLSX.utils.book_append_sheet(workbook, ws, "자재카테고리");

        // 메모리에 엑셀 파일 생성 (바이너리 형식)
        const excelBuffer = XLSX.write(workbook, {
          type: "buffer",
          bookType: "xlsx",
        });

        // 파일 전송 설정 - ASCII 문자만 사용
        res.setHeader(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        );
        res.setHeader(
          "Content-Disposition",
          "attachment; filename=material_category_sample.xlsx",
        );

        // 생성한 엑셀 파일 전송
        return res.send(excelBuffer);
      } catch (error) {
        console.error("샘플 파일 다운로드 중 오류 발생:", error);
        res.status(500).json({
          success: false,
          message: "샘플 파일 다운로드 중 오류가 발생했습니다.",
          error: error instanceof Error ? error.message : String(error),
        });
      }
    },
  );

  app.get(
    "/api/material-categories/:id",
    async (req: Request, res: Response) => {
      try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({
            success: false,
            message: "유효하지 않은 카테고리 ID입니다.",
          });
        }

        const category = await storage.getMaterialCategoryById(id);
        if (!category) {
          return res.status(404).json({
            success: false,
            message: "해당 자재 카테고리를 찾을 수 없습니다.",
          });
        }

        res.json(category);
      } catch (error) {
        console.error("자재 카테고리 조회 중 오류 발생:", error);
        res.status(500).json({
          success: false,
          message: "자재 카테고리 정보를 가져오는 중 오류가 발생했습니다.",
        });
      }
    },
  );

  app.post("/api/material-categories", async (req: Request, res: Response) => {
    try {
      // Zod 스키마를 사용한 유효성 검사
      const result = materialCategoryValidationSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({
          success: false,
          message: "유효하지 않은 자재 카테고리 데이터입니다.",
          errors: result.error.format(),
        });
      }

      const category = await storage.createMaterialCategory(req.body);
      res.status(201).json(category);
    } catch (error) {
      console.error("자재 카테고리 생성 중 오류 발생:", error);
      res.status(500).json({
        success: false,
        message: "자재 카테고리를 생성하는 중 오류가 발생했습니다.",
      });
    }
  });

  app.put(
    "/api/material-categories/:id",
    async (req: Request, res: Response) => {
      try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({
            success: false,
            message: "유효하지 않은 카테고리 ID입니다.",
          });
        }

        // Zod 스키마를 사용한 유효성 검사 (부분 업데이트 허용)
        const result = materialCategoryValidationSchema
          .partial()
          .safeParse(req.body);
        if (!result.success) {
          return res.status(400).json({
            success: false,
            message: "유효하지 않은 자재 카테고리 데이터입니다.",
            errors: result.error.format(),
          });
        }

        const updatedCategory = await storage.updateMaterialCategory(
          id,
          req.body,
        );
        if (!updatedCategory) {
          return res.status(404).json({
            success: false,
            message: "해당 자재 카테고리를 찾을 수 없습니다.",
          });
        }

        res.json(updatedCategory);
      } catch (error) {
        console.error("자재 카테고리 업데이트 중 오류 발생:", error);
        res.status(500).json({
          success: false,
          message: "자재 카테고리를 업데이트하는 중 오류가 발생했습니다.",
        });
      }
    },
  );

  app.delete(
    "/api/material-categories/:id",
    async (req: Request, res: Response) => {
      try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({
            success: false,
            message: "유효하지 않은 카테고리 ID입니다.",
          });
        }

        const success = await storage.deleteMaterialCategory(id);
        if (!success) {
          return res.status(404).json({
            success: false,
            message: "해당 자재 카테고리를 찾을 수 없습니다.",
          });
        }

        res.json({
          success: true,
          message: "자재 카테고리가 성공적으로 삭제되었습니다.",
        });
      } catch (error) {
        console.error("자재 카테고리 삭제 중 오류 발생:", error);
        res.status(500).json({
          success: false,
          message: "자재 카테고리를 삭제하는 중 오류가 발생했습니다.",
        });
      }
    },
  );

  // 자재 카테고리 전체 삭제 API
  app.delete(
    "/api/material-categories",
    async (_req: Request, res: Response) => {
      try {
        const success = await storage.deleteAllMaterialCategories();

        if (success) {
          return res.status(200).json({
            success: true,
            message: "모든 자재 카테고리가 성공적으로 삭제되었습니다.",
          });
        } else {
          return res.status(500).json({
            success: false,
            message: "자재 카테고리 삭제 중에 오류가 발생했습니다.",
          });
        }
      } catch (error) {
        console.error("자재 카테고리 전체 삭제 중 오류 발생:", error);
        return res.status(500).json({
          success: false,
          message: "자재 카테고리 전체 삭제 중에 오류가 발생했습니다.",
        });
      }
    },
  );

  // 자재 카테고리 다중 삭제 API
  app.post(
    "/api/material-categories/delete-multiple",
    async (req: Request, res: Response) => {
      try {
        const { ids } = req.body;

        if (!Array.isArray(ids) || ids.length === 0) {
          return res.status(400).json({
            success: false,
            message: "삭제할 카테고리 ID를 배열 형태로 전달해야 합니다.",
          });
        }

        const result = await storage.deleteMaterialCategories(ids);

        return res.status(200).json({
          success: true,
          message: `${result.success}개의 자재 카테고리가 성공적으로 삭제되었습니다.`,
          success_count: result.success,
          failed_count: result.failed,
        });
      } catch (error) {
        console.error("자재 카테고리 다중 삭제 중 오류 발생:", error);
        return res.status(500).json({
          success: false,
          message: "자재 카테고리 다중 삭제 중에 오류가 발생했습니다.",
        });
      }
    },
  );

  // ───────────────────────────────────────────────
  //  GitHub 설정 & 코드 푸시
  // ───────────────────────────────────────────────

  const GITHUB_CONFIG_PATH = path.join(process.cwd(), "data", "github-config.json");

  function loadGithubConfig(): { repoUrl: string; token: string; branch: string } | null {
    try {
      if (fs.existsSync(GITHUB_CONFIG_PATH)) {
        return JSON.parse(fs.readFileSync(GITHUB_CONFIG_PATH, "utf-8"));
      }
    } catch {}
    return null;
  }

  function runCmd(cmd: string): Promise<string> {
    return new Promise((resolve, reject) => {
      exec(cmd, { cwd: process.cwd(), timeout: 60000 }, (err, stdout, stderr) => {
        if (err) reject(new Error(stderr || err.message));
        else resolve(stdout.trim());
      });
    });
  }

  // GitHub 설정 조회 (토큰은 마스킹)
  app.get("/api/github/config", (_req: Request, res: Response) => {
    const cfg = loadGithubConfig();
    if (!cfg) return res.json({ configured: false });
    res.json({
      configured: true,
      repoUrl: cfg.repoUrl,
      branch: cfg.branch || "main",
      tokenMasked: cfg.token ? "****" + cfg.token.slice(-4) : "",
    });
  });

  // GitHub 설정 저장
  app.post("/api/github/config", (req: Request, res: Response) => {
    const { repoUrl, token, branch } = req.body;
    if (!repoUrl || !token) {
      return res.status(400).json({ success: false, message: "저장소 URL과 토큰을 입력해주세요." });
    }
    try {
      fs.writeFileSync(GITHUB_CONFIG_PATH, JSON.stringify({ repoUrl, token, branch: branch || "main" }, null, 2));
      res.json({ success: true, message: "GitHub 설정이 저장되었습니다." });
    } catch (e) {
      res.status(500).json({ success: false, message: "설정 저장 실패" });
    }
  });

  // GitHub 코드 푸시
  app.post("/api/github/push", async (_req: Request, res: Response) => {
    const cfg = loadGithubConfig();
    if (!cfg) return res.status(400).json({ success: false, message: "GitHub 설정이 없습니다. 먼저 설정을 저장해주세요." });

    try {
      const { repoUrl, token, branch } = cfg;

      // GitHub 권장 인증 형식: https://x-access-token:TOKEN@github.com/user/repo.git
      const baseUrl = repoUrl.replace(/\.git$/, "") + ".git";
      const url = new URL(baseUrl);
      const encodedToken = encodeURIComponent(token); // 특수문자 안전 처리
      const remoteUrl = `https://x-access-token:${encodedToken}@${url.host}${url.pathname}`;

      // git 설정
      await runCmd(`git config user.email "ss-system@backup.local"`);
      await runCmd(`git config user.name "SS 발주관리 시스템"`);
      // 자격증명 캐시 비활성화 (토큰 직접 사용)
      await runCmd(`git config --local credential.helper ""`);

      // .gitignore에 민감 파일 추가
      const gitignorePath = path.join(process.cwd(), ".gitignore");
      let gitignore = fs.existsSync(gitignorePath) ? fs.readFileSync(gitignorePath, "utf-8") : "";
      if (!gitignore.includes("github-config.json")) {
        gitignore += "\n# GitHub 설정 (토큰 포함)\ndata/github-config.json\n";
        fs.writeFileSync(gitignorePath, gitignore);
      }

      // remote 설정 (있으면 삭제 후 재추가)
      try { await runCmd(`git remote remove github`); } catch {}
      await runCmd(`git remote add github "${remoteUrl}"`);

      // git index 잠금 파일 제거 (이전 오류로 남아 있을 수 있음)
      const lockFile = path.join(process.cwd(), ".git", "index.lock");
      if (fs.existsSync(lockFile)) {
        try { fs.unlinkSync(lockFile); } catch {}
      }

      // stage & commit
      await runCmd(`git add -A`);
      const commitMsg = `auto-backup: ${new Date().toISOString()}`;
      try {
        await runCmd(`git commit -m "${commitMsg}"`);
      } catch (e: any) {
        const msg = (e.message || "").toLowerCase();
        const isNothingToCommit =
          msg.includes("nothing to commit") ||
          msg.includes("nothing added to commit") ||
          msg.includes("no changes added") ||
          msg.trim() === "" ||
          // "Command failed: git commit ..." 뒤에 실제 에러 내용이 없으면 무시
          (msg.includes("command failed") && !msg.includes("error:") && !msg.includes("fatal:"));
        if (!isNothingToCommit) throw e;
        // 변경사항 없음 → 이전 커밋 그대로 push 진행
      }

      // push (현재 브랜치 이름 확인 후 push)
      let currentBranch = branch;
      try {
        currentBranch = (await runCmd(`git rev-parse --abbrev-ref HEAD`)) || branch;
      } catch {}

      await runCmd(`git push -u github ${currentBranch}:${branch} --force`);

      // push 후 remote URL에서 토큰 제거 (보안)
      try { await runCmd(`git remote set-url github "${baseUrl}"`); } catch {}

      res.json({ success: true, message: `GitHub에 성공적으로 업로드되었습니다. (${currentBranch} → ${branch})` });
    } catch (error: any) {
      // 오류 메시지에서 토큰 제거 후 사용자 친화적 메시지로 변환
      let safeMsg = (error.message || "").replace(cfg.token, "****").replace(encodeURIComponent(cfg.token), "****");

      let guide = "";
      if (safeMsg.includes("403") || safeMsg.includes("Permission") || safeMsg.includes("denied")) {
        guide = " | 해결법: GitHub 토큰의 'repo' 또는 'Contents(read/write)' 권한을 확인하거나 새 토큰을 발급하세요.";
      } else if (safeMsg.includes("404") || safeMsg.includes("not found")) {
        guide = " | 해결법: 저장소 URL이 올바른지, 저장소가 존재하는지 확인하세요.";
      } else if (safeMsg.includes("authentication") || safeMsg.includes("401")) {
        guide = " | 해결법: 토큰이 만료되었거나 올바르지 않습니다. 새 토큰을 발급해주세요.";
      }

      // remote 정리
      try { await runCmd(`git remote remove github`); } catch {}

      res.status(500).json({ success: false, message: `푸시 실패: ${safeMsg}${guide}` });
    }
  });

  // ───────────────────────────────────────────────
  //  백업 / 복원
  // ───────────────────────────────────────────────

  // 백업 내보내기 – 전체 데이터를 JSON 파일로 다운로드
  app.get("/api/backup/export", async (_req: Request, res: Response) => {
    try {
      const [
        companies,
        suppliers,
        emailSettings,
        materialCategories,
        staffMembers,
        approvers,
        orders,
      ] = await Promise.all([
        storage.getAllCompanies(),
        storage.getAllSuppliers(),
        storage.getAllEmailSettings(),
        storage.getAllMaterialCategories(),
        storage.getAllStaffMembers(),
        storage.getAllApprovers(),
        storage.getAllOrders(),
      ]);

      // 각 발주서의 결재 이력도 함께 포함
      const ordersWithApprovals = await Promise.all(
        orders.map(async (order) => {
          const approvals = await storage.getOrderApprovals(order.id);
          return { ...order, approvals };
        })
      );

      const backup = {
        version: "1.0",
        exportedAt: new Date().toISOString(),
        data: {
          companies,
          suppliers,
          emailSettings,
          materialCategories,
          staffMembers,
          approvers,
          orders: ordersWithApprovals,
        },
      };

      const filename = `ss-backup-${new Date().toISOString().slice(0, 10)}.json`;
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.setHeader("Content-Type", "application/json");
      res.json(backup);
    } catch (error) {
      console.error("백업 내보내기 오류:", error);
      res.status(500).json({ success: false, message: "백업 내보내기 중 오류가 발생했습니다." });
    }
  });

  // 백업 복원 – JSON 파일 업로드 후 데이터 복원
  const backupUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024 }, // 최대 50MB
    fileFilter: (_req, file, cb) => {
      if (file.mimetype === "application/json" || file.originalname.endsWith(".json")) {
        cb(null, true);
      } else {
        cb(new Error("JSON 파일만 업로드 가능합니다."));
      }
    },
  });

  app.post(
    "/api/backup/restore",
    backupUpload.single("backup"),
    async (req: Request, res: Response) => {
      try {
        if (!req.file) {
          return res.status(400).json({ success: false, message: "백업 파일이 없습니다." });
        }

        let backup: any;
        try {
          backup = JSON.parse(req.file.buffer.toString("utf-8"));
        } catch {
          return res.status(400).json({ success: false, message: "올바른 JSON 파일이 아닙니다." });
        }

        if (!backup.data) {
          return res.status(400).json({ success: false, message: "올바른 백업 파일 형식이 아닙니다." });
        }

        const { companies, suppliers, emailSettings, materialCategories, staffMembers, approvers, orders } = backup.data;
        const results: Record<string, number> = {};

        // 회사 정보 복원
        if (Array.isArray(companies)) {
          for (const item of companies) {
            try {
              const existing = await storage.getCompanyById(item.id);
              if (existing) {
                await storage.updateCompany(item.id, item);
              } else {
                await storage.createCompany(item);
              }
            } catch {}
          }
          results.companies = companies.length;
        }

        // 공급업체 복원
        if (Array.isArray(suppliers)) {
          for (const item of suppliers) {
            try {
              const existing = await storage.getSupplierById(item.id);
              if (existing) {
                await storage.updateSupplier(item.id, item);
              } else {
                await storage.createSupplier(item);
              }
            } catch {}
          }
          results.suppliers = suppliers.length;
        }

        // 이메일 설정 복원
        if (Array.isArray(emailSettings)) {
          for (const item of emailSettings) {
            try {
              const existing = await storage.getEmailSettingById(item.id);
              if (existing) {
                await storage.updateEmailSetting(item.id, item);
              } else {
                await storage.createEmailSetting(item);
              }
            } catch {}
          }
          results.emailSettings = emailSettings.length;
        }

        // 자재 카테고리 복원
        if (Array.isArray(materialCategories)) {
          for (const item of materialCategories) {
            try {
              const existing = await storage.getMaterialCategoryById(item.id);
              if (existing) {
                await storage.updateMaterialCategory(item.id, item);
              } else {
                await storage.createMaterialCategory(item);
              }
            } catch {}
          }
          results.materialCategories = materialCategories.length;
        }

        // 발주담당자 복원
        if (Array.isArray(staffMembers)) {
          for (const item of staffMembers) {
            try {
              const existing = await storage.getStaffMemberById(item.id);
              if (existing) {
                await storage.updateStaffMember(item.id, item);
              } else {
                await storage.createStaffMember(item);
              }
            } catch {}
          }
          results.staffMembers = staffMembers.length;
        }

        // 결재자 복원
        if (Array.isArray(approvers)) {
          for (const item of approvers) {
            try {
              const existing = await storage.getApproverById(item.id);
              if (existing) {
                await storage.updateApprover(item.id, item);
              } else {
                await storage.createApprover(item);
              }
            } catch {}
          }
          results.approvers = approvers.length;
        }

        // 발주서 + 결재이력 복원
        if (Array.isArray(orders)) {
          for (const item of orders) {
            try {
              const { approvals, ...orderData } = item;
              const existing = await storage.getOrderById(item.id);
              if (existing) {
                await storage.updateOrder(item.id, orderData);
              } else {
                await storage.createOrder(orderData);
              }
              // 결재이력 복원
              if (Array.isArray(approvals)) {
                for (const ap of approvals) {
                  try {
                    await storage.createOrderApproval(ap);
                  } catch {}
                }
              }
            } catch {}
          }
          results.orders = orders.length;
        }

        res.json({
          success: true,
          message: "백업이 성공적으로 복원되었습니다.",
          restored: results,
          exportedAt: backup.exportedAt,
        });
      } catch (error) {
        console.error("백업 복원 오류:", error);
        res.status(500).json({ success: false, message: "백업 복원 중 오류가 발생했습니다." });
      }
    }
  );

  return httpServer;
}

// PDF 생성 함수
async function generatePdf(doc: any, order: any) {
  try {
    // D2Coding 폰트 설정 (한글 처리에 더 안정적인 폰트)
    const regularFontPath = path.join(
      process.cwd(),
      "fonts",
      "D2Coding",
      "D2Coding-Ver1.3.2-20180524.ttf",
    );
    const boldFontPath = path.join(
      process.cwd(),
      "fonts",
      "D2Coding",
      "D2CodingBold-Ver1.3.2-20180524.ttf",
    );

    console.log("폰트 경로 확인 (일반):", regularFontPath);
    console.log("폰트 존재 여부 (일반):", fs.existsSync(regularFontPath));
    console.log("폰트 경로 확인 (볼드):", boldFontPath);
    console.log("폰트 존재 여부 (볼드):", fs.existsSync(boldFontPath));

    try {
      // 한글 폰트 등록
      doc.registerFont("D2Coding", regularFontPath);
      doc.registerFont("D2CodingBold", boldFontPath);

      // 기본 폰트로 설정
      doc.font("D2Coding");
      console.log("D2Coding 폰트 등록 성공");
    } catch (fontError) {
      console.warn("폰트 로딩 오류:", fontError);
      // 폰트 오류가 있어도 계속 진행
    }

    // 헤더 영역 - 한글 폰트 적용
    doc
      .font("D2CodingBold")
      .fontSize(22)
      .text("자재 발주서", { align: "center" });
    doc.moveDown(0.5);

    // 발주 정보 - 한글 폰트 적용
    doc.font("D2Coding").fontSize(10);
    doc.text(`발주일: ${order.orderDate}`, { align: "right" });
    doc.moveDown(1);

    // 발주하는 회사 정보 조회 (기본 회사 또는 발주서에 지정된 회사)
    let company;
    if (order.companyId) {
      try {
        company = await storage.getCompanyById(order.companyId);
      } catch (error) {
        console.error("회사 정보 조회 오류:", error);
      }
    }

    if (!company) {
      try {
        company = await storage.getDefaultCompany();
      } catch (error) {
        console.error("기본 회사 정보 조회 오류:", error);
      }
    }

    // 회사 정보 (발주하는 회사)
    const companyName =
      company?.name || order.companyName || "전기공사 주식회사";
    const companyTel = company?.tel || order.companyTel || "02-123-4567";
    const companyFax = company?.fax || order.companyFax || "02-123-4568";

    doc.font("D2CodingBold").fontSize(12).text(companyName, { align: "right" });
    doc
      .font("D2Coding")
      .fontSize(10)
      .text(`전화: ${companyTel}`, { align: "right" });
    doc.font("D2Coding").text(`팩스: ${companyFax}`, { align: "right" });
    doc.moveDown(1);

    // 가로선
    doc
      .moveTo(50, doc.y)
      .lineTo(doc.page.width - 50, doc.y)
      .stroke();

    doc.moveDown(1);

    // 거래처 및 현장 정보
    const infoStartY = doc.y;

    doc.font("D2CodingBold").fontSize(10).text("현장명", 50, infoStartY);
    doc
      .font("D2Coding")
      .fontSize(11)
      .text(order.siteName || "", 50, infoStartY + 15);

    doc.font("D2CodingBold").fontSize(10).text("공급 업체명", 300, infoStartY);
    doc
      .font("D2Coding")
      .fontSize(11)
      .text(order.company, 300, infoStartY + 15);

    doc
      .font("D2CodingBold")
      .fontSize(10)
      .text("현장 담당자", 50, infoStartY + 40);
    doc
      .font("D2Coding")
      .fontSize(11)
      .text(order.manager, 50, infoStartY + 55);

    doc
      .font("D2CodingBold")
      .fontSize(10)
      .text("전화번호", 300, infoStartY + 40);
    doc
      .font("D2Coding")
      .fontSize(11)
      .text(order.phone, 300, infoStartY + 55);

    // 발주자 담당자 정보 (있는 경우에만 표시)
    if (order.orderManager) {
      doc
        .font("D2CodingBold")
        .fontSize(10)
        .text("발주자 담당자", 50, infoStartY + 80);
      doc
        .font("D2Coding")
        .fontSize(11)
        .text(order.orderManager, 50, infoStartY + 95);
    }

    doc.moveDown(5);

    // 자재 목록 테이블
    const tableTop = doc.y;
    const tableHeaders = [
      "번호",
      "자재명",
      "규격",
      "수량",
      "단가 (원)",
      "금액 (원)",
    ];
    const tableColumnWidths = [40, 120, 120, 50, 80, 80];

    // 테이블 헤더
    let xPosition = 50;
    doc.font("D2CodingBold").fontSize(8);

    tableHeaders.forEach((header, i) => {
      doc.rect(xPosition, tableTop, tableColumnWidths[i], 20).stroke();
      doc.text(header, xPosition + 5, tableTop + 6, {
        width: tableColumnWidths[i] - 10,
        align: "center",
      });
      xPosition += tableColumnWidths[i];
    });

    // 테이블 내용
    let yPosition = tableTop + 20;
    doc.font("D2Coding").fontSize(8);

    order.materials.forEach((material: any, index: number) => {
      xPosition = 50;

      // 번호
      doc.rect(xPosition, yPosition, tableColumnWidths[0], 20).stroke();
      doc.text((index + 1).toString(), xPosition + 5, yPosition + 6, {
        width: tableColumnWidths[0] - 10,
        align: "center",
      });
      xPosition += tableColumnWidths[0];

      // 자재명
      doc.rect(xPosition, yPosition, tableColumnWidths[1], 20).stroke();
      doc.text(material.name, xPosition + 5, yPosition + 6, {
        width: tableColumnWidths[1] - 10,
      });
      xPosition += tableColumnWidths[1];

      // 규격
      doc.rect(xPosition, yPosition, tableColumnWidths[2], 20).stroke();
      doc.text(material.spec, xPosition + 5, yPosition + 6, {
        width: tableColumnWidths[2] - 10,
      });
      xPosition += tableColumnWidths[2];

      // 수량
      doc.rect(xPosition, yPosition, tableColumnWidths[3], 20).stroke();
      doc.text(material.quantity.toString(), xPosition + 5, yPosition + 6, {
        width: tableColumnWidths[3] - 10,
        align: "center",
      });
      xPosition += tableColumnWidths[3];

      // 단가
      doc.rect(xPosition, yPosition, tableColumnWidths[4], 20).stroke();
      doc.text(
        material.price.toLocaleString() + "",
        xPosition + 5,
        yPosition + 6,
        { width: tableColumnWidths[4] - 10, align: "right" },
      );
      xPosition += tableColumnWidths[4];

      // 금액
      doc.rect(xPosition, yPosition, tableColumnWidths[5], 20).stroke();
      doc.text(
        material.total.toLocaleString() + "",
        xPosition + 5,
        yPosition + 6,
        { width: tableColumnWidths[5] - 10, align: "right" },
      );

      yPosition += 20;
    });

    // 합계 행
    xPosition = 50;
    const totalWidth =
      tableColumnWidths.reduce((sum, width) => sum + width, 0) -
      tableColumnWidths[5];

    doc.rect(xPosition, yPosition, totalWidth, 20).stroke();
    doc
      .font("D2CodingBold")
      .fontSize(9)
      .text("합계", xPosition + totalWidth - 50, yPosition + 6, {
        width: 40,
        align: "right",
      });

    // 합계 금액
    doc
      .rect(xPosition + totalWidth, yPosition, tableColumnWidths[5], 20)
      .stroke();
    doc
      .font("D2Coding")
      .fontSize(9)
      .text(
        order.totalAmount.toLocaleString() + "원",
        xPosition + totalWidth + 5,
        yPosition + 6,
        { width: tableColumnWidths[5] - 10, align: "right" },
      );

    yPosition += 40;

    // 비고 사항 적용
    doc.font("D2CodingBold").fontSize(10).text("비고 사항", 50, yPosition);
    doc.moveDown(0.5);
    // 비고사항이 더 잘 보이도록 폰트 크기와 스타일 조정
    doc
      .fontSize(10)
      .font("D2Coding")
      .text(order.remarks || "비고 사항 없음", { width: 500 });

    // 직인 섹션 사용자 요청에 따라 제거됨

    // 하단에 발주번호와 전자문서 표시
    doc.moveDown(2);
    const footerY = doc.y + 20;
    doc.font("D2Coding").fontSize(8);

    // 발주번호 표시 (있는 경우에만)
    if (order.orderNumber) {
      doc.text(`발주번호: ${order.orderNumber}`, 50, footerY);
    }

    // 전자문서 표시
    doc.text("본 문서는 전자문서로 작성되었습니다.", 50, footerY + 15);

    return doc;
  } catch (error) {
    console.error("PDF 생성 오류:", error);
    return doc;
  }
}

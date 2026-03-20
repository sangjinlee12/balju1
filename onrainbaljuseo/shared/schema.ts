import { pgTable, text, serial, integer, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// 사용자 정보 테이블
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

// 회사 정보 테이블
export const companies = pgTable("companies", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address"),
  tel: text("tel"),
  fax: text("fax"),
  ceo: text("ceo"),
  businessNumber: text("business_number"),
  stampImage: text("stamp_image"),
  isDefault: integer("is_default").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCompanySchema = createInsertSchema(companies).omit({
  id: true,
  createdAt: true,
});

export const companyValidationSchema = insertCompanySchema.extend({
  name: z.string().min(1, "회사명은 필수 입력 항목입니다"),
  stampImage: z.string().optional(),
});

// 이메일 서버 설정 테이블
export const emailSettings = pgTable("email_settings", {
  id: serial("id").primaryKey(),
  host: text("host").notNull(),
  port: integer("port").notNull(),
  secure: integer("secure").default(1),
  username: text("username").notNull(),
  password: text("password").notNull(),
  senderName: text("sender_name"),
  senderEmail: text("sender_email"),
  isDefault: integer("is_default").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertEmailSettingSchema = createInsertSchema(emailSettings).omit({
  id: true,
  createdAt: true,
});

export const emailSettingValidationSchema = insertEmailSettingSchema.extend({
  host: z.string().min(1, "호스트는 필수 입력 항목입니다"),
  port: z.number().min(1, "포트는 필수 입력 항목입니다"),
  username: z.string().min(1, "사용자 이름은 필수 입력 항목입니다"),
  password: z.string().min(1, "비밀번호는 필수 입력 항목입니다"),
  senderEmail: z.string().email("유효한 이메일 형식이 아닙니다").optional().or(z.literal('')),
});

// 공급업체 정보 테이블
export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address"),
  tel: text("tel"),
  fax: text("fax"),
  contactPerson: text("contact_person"),
  email: text("email"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertSupplierSchema = createInsertSchema(suppliers).omit({
  id: true,
  createdAt: true,
});

export const supplierValidationSchema = insertSupplierSchema.extend({
  name: z.string().min(1, "공급업체명은 필수 입력 항목입니다"),
  email: z.string().email("유효한 이메일 형식이 아닙니다").optional().or(z.literal('')),
});

// 자재 항목 스키마
export const materialItemSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "자재명은 필수 입력 항목입니다"),
  spec: z.string().min(1, "규격은 필수 입력 항목입니다"),
  quantity: z.number().min(1, "수량은 최소 1 이상이어야 합니다"),
  price: z.number().min(0, "단가는 0 이상이어야 합니다"),
  total: z.number(),
});

export type MaterialItem = z.infer<typeof materialItemSchema>;

// 발주서 수정 이력을 위한 타입 정의
export const orderHistorySchema = z.object({
  timestamp: z.string(),
  user: z.string().optional(),
  changes: z.string(), // 변경 내용에 대한 간략한 설명
});

export type OrderHistory = z.infer<typeof orderHistorySchema>;

// 발주서 테이블
export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number"), // 발주번호 필드 추가
  orderDate: text("order_date").notNull(),
  siteName: text("site_name").notNull(),
  manager: text("manager").notNull(), // 현장 담당자
  orderManager: text("order_manager"), // 발주자 담당자
  phone: text("phone").notNull(),
  companyId: integer("company_id"),
  company: text("company").notNull(),
  supplierId: integer("supplier_id"),
  email: text("email").notNull(),
  remarks: text("remarks"),
  totalAmount: integer("total_amount").notNull(),
  vatIncluded: integer("vat_included").default(0), // VAT 포함 여부 (0: 제외, 1: 포함)
  vatAmount: integer("vat_amount").default(0), // VAT 금액
  materials: json("materials").notNull().$type<MaterialItem[]>(),
  pdfUrl: text("pdf_url"),
  approvalStatus: text("approval_status").default("none"), // 'none' | 'pending' | 'approved' | 'rejected'
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
  history: json("history").$type<OrderHistory[]>(),
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
});

export const orderValidationSchema = insertOrderSchema.extend({
  orderDate: z.string().min(1, "발주일은 필수 입력 항목입니다"),
  siteName: z.string().optional(), // 현장명은 필수 항목에서 제외
  manager: z.string().min(1, "현장 담당자는 필수 입력 항목입니다"),
  orderManager: z.string().optional(), // 발주자 담당자는 선택 사항
  phone: z.string().min(1, "전화번호는 필수 입력 항목입니다"),
  company: z.string().optional().or(z.string().min(1)), // 업체명은 공급업체 선택으로 처리됨
  email: z.string().email("유효한 이메일 형식이 아닙니다"),
  materials: z.array(materialItemSchema).optional().or(z.array(materialItemSchema)), // 자재 목록은 필수 항목에서 제외
  companyId: z.number().optional(),
  supplierId: z.number().optional(),
  remarks: z.string().optional(), // 비고 사항은 선택 사항
  vatIncluded: z.number().optional().default(0), // VAT 포함 여부
  vatAmount: z.number().optional().default(0), // VAT 금액
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type Company = typeof companies.$inferSelect;

export type InsertEmailSetting = z.infer<typeof insertEmailSettingSchema>;
export type EmailSetting = typeof emailSettings.$inferSelect;

export type InsertSupplier = z.infer<typeof insertSupplierSchema>;
export type Supplier = typeof suppliers.$inferSelect;

export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;

// 자재 카테고리 테이블 (자재명과 규격을 관리하기 위한 테이블)
export const materialCategories = pgTable("material_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  specification: text("specification"),
  unit: text("unit").default("개").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertMaterialCategorySchema = createInsertSchema(materialCategories).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const materialCategoryValidationSchema = insertMaterialCategorySchema.extend({
  name: z.string().min(1, "자재명은 필수 입력 항목입니다"),
  unit: z.string().min(1, "단위는 필수 입력 항목입니다"),
});

export type InsertMaterialCategory = z.infer<typeof insertMaterialCategorySchema>;
export type MaterialCategory = typeof materialCategories.$inferSelect;

// 발주담당자 정보 테이블
export const staffMembers = pgTable("staff_members", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  position: text("position"), // 직급
  phone: text("phone"),
  email: text("email"),
  department: text("department"), // 부서
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertStaffMemberSchema = createInsertSchema(staffMembers).omit({
  id: true,
  createdAt: true,
});

export const staffMemberValidationSchema = insertStaffMemberSchema.extend({
  name: z.string().min(1, "담당자 이름은 필수 입력 항목입니다"),
  email: z.string().email("유효한 이메일 형식이 아닙니다").optional().or(z.literal('')),
});

export type InsertStaffMember = z.infer<typeof insertStaffMemberSchema>;
export type StaffMember = typeof staffMembers.$inferSelect;

// 결재자 테이블 (기안/검토/승인)
export const approvers = pgTable("approvers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  position: text("position"),
  role: text("role").notNull(), // 'drafter' | 'reviewer' | 'approver'
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertApproverSchema = createInsertSchema(approvers).omit({
  id: true,
  createdAt: true,
});

export const approverValidationSchema = insertApproverSchema.extend({
  name: z.string().min(1, "이름은 필수 입력 항목입니다"),
  role: z.enum(["drafter", "reviewer", "approver"], { required_error: "역할을 선택해주세요" }),
  username: z.string().min(1, "아이디는 필수 입력 항목입니다"),
  password: z.string().min(4, "비밀번호는 4자 이상이어야 합니다"),
});

export type InsertApprover = z.infer<typeof insertApproverSchema>;
export type Approver = typeof approvers.$inferSelect;

// 발주서 결재 이력 테이블
export const orderApprovals = pgTable("order_approvals", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull(),
  step: integer("step").notNull(), // 1=기안, 2=검토, 3=승인
  role: text("role").notNull(), // 'drafter' | 'reviewer' | 'approver'
  approverId: integer("approver_id"),
  approverName: text("approver_name"),
  status: text("status").notNull().default("pending"), // 'pending' | 'approved' | 'rejected'
  comment: text("comment"),
  approvedAt: timestamp("approved_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertOrderApprovalSchema = createInsertSchema(orderApprovals).omit({
  id: true,
  createdAt: true,
});

export type InsertOrderApproval = z.infer<typeof insertOrderApprovalSchema>;
export type OrderApproval = typeof orderApprovals.$inferSelect;

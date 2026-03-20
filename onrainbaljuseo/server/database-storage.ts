import { 
  users, User, InsertUser,
  companies, Company, InsertCompany,
  emailSettings, EmailSetting, InsertEmailSetting,
  suppliers, Supplier, InsertSupplier,
  orders, Order, InsertOrder,
  approvers, Approver, InsertApprover,
  orderApprovals, OrderApproval, InsertOrderApproval
} from "@shared/schema";
import { db, pool } from "./db";
import { eq, desc, asc } from "drizzle-orm";
import { IStorage } from "./storage";
import { v4 as uuidv4 } from "uuid";

/**
 * PostgreSQL 데이터베이스를 사용하는 스토리지 클래스
 */
export class DatabaseStorage implements IStorage {
  /**
   * 데이터베이스 스키마 초기화 및 기본 데이터 생성
   */
  async initialize(): Promise<void> {
    try {
      // 테이블이 존재하는지 확인
      try {
        // 테이블에 데이터가 있는지 확인
        const userCount = await db.execute(
          `SELECT COUNT(*) FROM companies`
        );
        const count = userCount.rows[0].count;
        const isEmpty = parseInt(String(count)) === 0;
        
        if (isEmpty) {
          console.log("빈 데이터베이스 감지: 초기 데이터를 생성합니다.");
          await this.createInitialData();
        } else {
          console.log("기존 데이터베이스 사용: 초기화를 건너뜁니다.");
        }
      } catch (dbError) {
        // 테이블이 없는 경우 초기 데이터 생성을 건너뜁니다.
        // 테이블은 index.ts에서 생성됩니다.
        console.log("테이블이 아직 생성되지 않았습니다. 초기화를 건너뜁니다.");
      }
      
      return Promise.resolve();
    } catch (error) {
      console.error("데이터베이스 초기화 오류:", error);
      return Promise.reject(error);
    }
  }
  
  /**
   * 초기 데이터 생성
   */
  private async createInitialData(): Promise<void> {
    // 기본 회사 정보 추가
    const defaultCompany: InsertCompany = {
      name: "전기공사 주식회사",
      address: "서울시 강남구 테헤란로 123",
      tel: "02-123-4567",
      fax: "02-123-4568",
      ceo: "김대표",
      businessNumber: "123-45-67890",
      isDefault: 1
    };
    
    // 기본 이메일 설정 추가
    const defaultEmailSetting: InsertEmailSetting = {
      host: "smtp.naver.com",
      port: 465,
      secure: 1,
      username: "username@naver.com",
      password: "password",
      senderName: "전기공사 주식회사",
      senderEmail: "username@naver.com",
      isDefault: 1
    };
    
    // 기본 공급업체 추가
    const defaultSupplier: InsertSupplier = {
      name: "한국전기자재 주식회사",
      address: "서울시 강동구 천호대로 456",
      tel: "02-456-7890",
      contactPerson: "이담당",
      email: "supplier@example.com"
    };
    
    // 기본 데이터 삽입
    await db.insert(companies).values(defaultCompany);
    await db.insert(emailSettings).values(defaultEmailSetting);
    await db.insert(suppliers).values(defaultSupplier);
    
    console.log("초기 데이터가 성공적으로 생성되었습니다.");
  }

  // User 관련 메서드
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // Company 관련 메서드
  async getAllCompanies(): Promise<Company[]> {
    return await db.select().from(companies);
  }

  async getCompanyById(id: number): Promise<Company | undefined> {
    const [company] = await db.select().from(companies).where(eq(companies.id, id));
    return company;
  }

  async createCompany(company: InsertCompany): Promise<Company> {
    // 이미 기본 회사가 있고, 새 회사가 기본으로 설정된 경우 기존 기본값 제거
    if (company.isDefault === 1) {
      await db.update(companies)
        .set({ isDefault: 0 })
        .where(eq(companies.isDefault, 1));
    }
    
    const [newCompany] = await db.insert(companies).values(company).returning();
    return newCompany;
  }

  async updateCompany(id: number, companyData: Partial<InsertCompany>): Promise<Company | undefined> {
    // 이 회사를 기본값으로 설정하는 경우, 다른 기본값 제거
    if (companyData.isDefault === 1) {
      await db.update(companies)
        .set({ isDefault: 0 })
        .where(eq(companies.isDefault, 1));
    }
    
    const [updatedCompany] = await db.update(companies)
      .set(companyData)
      .where(eq(companies.id, id))
      .returning();
      
    return updatedCompany;
  }

  async deleteCompany(id: number): Promise<boolean> {
    // 기본 회사는 삭제할 수 없음
    const [company] = await db.select().from(companies).where(eq(companies.id, id));
    if (company?.isDefault === 1) {
      return false;
    }
    
    await db.delete(companies).where(eq(companies.id, id));
    return true;
  }

  async getDefaultCompany(): Promise<Company | undefined> {
    const [company] = await db.select().from(companies).where(eq(companies.isDefault, 1));
    return company;
  }

  async setDefaultCompany(id: number): Promise<Company | undefined> {
    // 먼저 모든 회사의 기본 설정을 제거
    await db.update(companies).set({ isDefault: 0 });
    
    // 선택한 회사를 기본값으로 설정
    const [company] = await db.update(companies)
      .set({ isDefault: 1 })
      .where(eq(companies.id, id))
      .returning();
      
    return company;
  }

  // EmailSetting 관련 메서드
  async getAllEmailSettings(): Promise<EmailSetting[]> {
    return await db.select().from(emailSettings);
  }

  async getEmailSettingById(id: number): Promise<EmailSetting | undefined> {
    const [setting] = await db.select().from(emailSettings).where(eq(emailSettings.id, id));
    return setting;
  }

  async createEmailSetting(setting: InsertEmailSetting): Promise<EmailSetting> {
    // 이미 기본 설정이 있고, 새 설정이 기본으로 설정된 경우 기존 기본값 제거
    if (setting.isDefault === 1) {
      await db.update(emailSettings)
        .set({ isDefault: 0 })
        .where(eq(emailSettings.isDefault, 1));
    }
    
    const [newSetting] = await db.insert(emailSettings).values(setting).returning();
    return newSetting;
  }

  async updateEmailSetting(id: number, settingData: Partial<InsertEmailSetting>): Promise<EmailSetting | undefined> {
    // 이 설정을 기본값으로 설정하는 경우, 다른 기본값 제거
    if (settingData.isDefault === 1) {
      await db.update(emailSettings)
        .set({ isDefault: 0 })
        .where(eq(emailSettings.isDefault, 1));
    }
    
    const [updatedSetting] = await db.update(emailSettings)
      .set(settingData)
      .where(eq(emailSettings.id, id))
      .returning();
      
    return updatedSetting;
  }

  async deleteEmailSetting(id: number): Promise<boolean> {
    // 기본 이메일 설정은 삭제할 수 없음
    const [setting] = await db.select().from(emailSettings).where(eq(emailSettings.id, id));
    if (setting?.isDefault === 1) {
      return false;
    }
    
    await db.delete(emailSettings).where(eq(emailSettings.id, id));
    return true;
  }

  async getDefaultEmailSetting(): Promise<EmailSetting | undefined> {
    const [setting] = await db.select().from(emailSettings).where(eq(emailSettings.isDefault, 1));
    return setting;
  }

  async setDefaultEmailSetting(id: number): Promise<EmailSetting | undefined> {
    // 먼저 모든 설정의 기본 값을 제거
    await db.update(emailSettings).set({ isDefault: 0 });
    
    // 선택한 설정을 기본값으로 설정
    const [setting] = await db.update(emailSettings)
      .set({ isDefault: 1 })
      .where(eq(emailSettings.id, id))
      .returning();
      
    return setting;
  }

  // Supplier 관련 메서드
  async getAllSuppliers(): Promise<Supplier[]> {
    return await db.select().from(suppliers);
  }

  async getSupplierById(id: number): Promise<Supplier | undefined> {
    const [supplier] = await db.select().from(suppliers).where(eq(suppliers.id, id));
    return supplier;
  }

  async createSupplier(supplier: InsertSupplier): Promise<Supplier> {
    const [newSupplier] = await db.insert(suppliers).values(supplier).returning();
    return newSupplier;
  }

  async updateSupplier(id: number, supplierData: Partial<InsertSupplier>): Promise<Supplier | undefined> {
    const [updatedSupplier] = await db.update(suppliers)
      .set(supplierData)
      .where(eq(suppliers.id, id))
      .returning();
      
    return updatedSupplier;
  }

  async deleteSupplier(id: number): Promise<boolean> {
    await db.delete(suppliers).where(eq(suppliers.id, id));
    return true;
  }

  // Order 관련 메서드
  async getAllOrders(): Promise<Order[]> {
    return await db.select().from(orders).orderBy(desc(orders.id));
  }

  async getOrderById(id: number): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order;
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    try {
      // 자재 목록을 JSON으로 변환 (이미 문자열인 경우 스킵)
      const materialsJson = typeof insertOrder.materials === 'string' 
        ? insertOrder.materials 
        : JSON.stringify(insertOrder.materials);
        
      // SQL 직접 실행 (pool.query 사용)
      const result = await pool.query(
        `INSERT INTO orders (
          order_date, site_name, manager, phone, company_id, company, 
          supplier_id, email, remarks, total_amount, materials
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11
        ) RETURNING *`,
        [
          insertOrder.orderDate,
          insertOrder.siteName,
          insertOrder.manager,
          insertOrder.phone,
          insertOrder.companyId || null,
          insertOrder.company,
          insertOrder.supplierId || null,
          insertOrder.email,
          insertOrder.remarks || null,
          insertOrder.totalAmount,
          materialsJson
        ]
      );
      
      const order = result.rows[0];
      
      // 출력 시 materials를 문자열에서 객체로 변환
      return {
        ...order,
        materials: typeof order.materials === 'string' 
          ? JSON.parse(order.materials) 
          : order.materials
      };
    } catch (error) {
      console.error("발주서 생성 오류:", error);
      throw error;
    }
  }

  async updateOrder(id: number, orderData: Partial<InsertOrder>, changeDescription?: string): Promise<Order | undefined> {
    // 기존 발주서 정보 가져오기
    const existingOrder = await this.getOrderById(id);
    if (!existingOrder) {
      return undefined;
    }
    
    // 자재 목록이 있으면 JSON으로 변환
    const updateData: any = { ...orderData };
    
    if (updateData.materials) {
      updateData.materials = typeof updateData.materials === 'string' 
        ? updateData.materials
        : JSON.stringify(updateData.materials);
    }
    
    // 수정 시간 및 이력 추가
    const now = new Date().toISOString();
    updateData.updatedAt = now;
    
    // 이력 정보 생성
    if (changeDescription) {
      const historyEntry = {
        timestamp: now,
        changes: changeDescription
      };
      
      const existingHistory = existingOrder.history || [];
      const newHistory = [...existingHistory, historyEntry];
      updateData.history = JSON.stringify(newHistory);
    }
    
    const [updatedOrder] = await db.update(orders)
      .set(updateData)
      .where(eq(orders.id, id))
      .returning();
      
    // 출력 시 materials와 history를 문자열에서 객체로 변환
    return {
      ...updatedOrder,
      materials: typeof updatedOrder.materials === 'string' 
        ? JSON.parse(updatedOrder.materials)
        : updatedOrder.materials,
      history: typeof updatedOrder.history === 'string'
        ? JSON.parse(updatedOrder.history)
        : updatedOrder.history || []
    };
  }

  async deleteOrder(id: number): Promise<boolean> {
    await db.delete(orders).where(eq(orders.id, id));
    return true;
  }

  async updateOrderPdfUrl(id: number, pdfUrl: string): Promise<Order | undefined> {
    const [updatedOrder] = await db.update(orders)
      .set({ pdfUrl })
      .where(eq(orders.id, id))
      .returning();
      
    return {
      ...updatedOrder,
      materials: typeof updatedOrder.materials === 'string' 
        ? JSON.parse(updatedOrder.materials)
        : updatedOrder.materials
    };
  }

  // 결재자 관련 메서드
  async getAllApprovers(): Promise<Approver[]> {
    return await db.select().from(approvers).orderBy(asc(approvers.id));
  }

  async getApproverById(id: number): Promise<Approver | undefined> {
    const [approver] = await db.select().from(approvers).where(eq(approvers.id, id));
    return approver;
  }

  async getApproverByUsername(username: string): Promise<Approver | undefined> {
    const [approver] = await db.select().from(approvers).where(eq(approvers.username, username));
    return approver;
  }

  async createApprover(approver: InsertApprover): Promise<Approver> {
    const [newApprover] = await db.insert(approvers).values(approver).returning();
    return newApprover;
  }

  async updateApprover(id: number, approverData: Partial<InsertApprover>): Promise<Approver | undefined> {
    const [updated] = await db.update(approvers).set(approverData).where(eq(approvers.id, id)).returning();
    return updated;
  }

  async deleteApprover(id: number): Promise<boolean> {
    await db.delete(approvers).where(eq(approvers.id, id));
    return true;
  }

  // 발주서 결재 이력 관련 메서드
  async getOrderApprovals(orderId: number): Promise<OrderApproval[]> {
    return await db.select().from(orderApprovals)
      .where(eq(orderApprovals.orderId, orderId))
      .orderBy(asc(orderApprovals.step));
  }

  async createOrderApproval(approval: InsertOrderApproval): Promise<OrderApproval> {
    const [newApproval] = await db.insert(orderApprovals).values(approval).returning();
    return newApproval;
  }

  async updateOrderApproval(id: number, approvalData: Partial<InsertOrderApproval>): Promise<OrderApproval | undefined> {
    const [updated] = await db.update(orderApprovals).set(approvalData).where(eq(orderApprovals.id, id)).returning();
    return updated;
  }

  async deleteOrderApprovals(orderId: number): Promise<boolean> {
    await db.delete(orderApprovals).where(eq(orderApprovals.orderId, orderId));
    return true;
  }
}
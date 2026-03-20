import { 
  MaterialItem, 
  Order, 
  InsertOrder, 
  User, 
  InsertUser, 
  Company, 
  InsertCompany, 
  Supplier, 
  InsertSupplier,
  EmailSetting,
  InsertEmailSetting,
  MaterialCategory,
  InsertMaterialCategory,
  StaffMember,
  InsertStaffMember,
  Approver,
  InsertApprover,
  OrderApproval,
  InsertOrderApproval
} from "@shared/schema";
import { v4 as uuidv4 } from "uuid";
import { DatabaseStorage } from "./database-storage";
import fs from 'fs';
import path from 'path';

// CRUD 인터페이스 정의
export interface IStorage {
  // 초기화 (데이터베이스 연결 등)
  initialize(): Promise<void>;
  // 사용자 관련
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // 회사 정보 관련
  getAllCompanies(): Promise<Company[]>;
  getCompanyById(id: number): Promise<Company | undefined>;
  createCompany(company: InsertCompany): Promise<Company>;
  updateCompany(id: number, company: Partial<InsertCompany>): Promise<Company | undefined>;
  deleteCompany(id: number): Promise<boolean>;
  getDefaultCompany(): Promise<Company | undefined>;
  setDefaultCompany(id: number): Promise<Company | undefined>;
  
  // 이메일 설정 관련
  getAllEmailSettings(): Promise<EmailSetting[]>;
  getEmailSettingById(id: number): Promise<EmailSetting | undefined>;
  createEmailSetting(setting: InsertEmailSetting): Promise<EmailSetting>;
  updateEmailSetting(id: number, setting: Partial<InsertEmailSetting>): Promise<EmailSetting | undefined>;
  deleteEmailSetting(id: number): Promise<boolean>;
  getDefaultEmailSetting(): Promise<EmailSetting | undefined>;
  setDefaultEmailSetting(id: number): Promise<EmailSetting | undefined>;
  
  // 공급업체 정보 관련
  getAllSuppliers(): Promise<Supplier[]>;
  getSupplierById(id: number): Promise<Supplier | undefined>;
  createSupplier(supplier: InsertSupplier): Promise<Supplier>;
  updateSupplier(id: number, supplier: Partial<InsertSupplier>): Promise<Supplier | undefined>;
  deleteSupplier(id: number): Promise<boolean>;
  
  // 발주서 관련
  getAllOrders(): Promise<Order[]>;
  getOrderById(id: number): Promise<Order | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: number, order: Partial<InsertOrder>): Promise<Order | undefined>;
  deleteOrder(id: number): Promise<boolean>;
  
  // 발주서 PDF 관련
  updateOrderPdfUrl(id: number, pdfUrl: string): Promise<Order | undefined>;
  
  // 자재 카테고리 관련
  getAllMaterialCategories(): Promise<MaterialCategory[]>;
  getMaterialCategoriesPaginated(page: number, limit: number, search?: string): Promise<{
    items: MaterialCategory[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>;
  getMaterialCategoryById(id: number): Promise<MaterialCategory | undefined>;
  createMaterialCategory(material: InsertMaterialCategory): Promise<MaterialCategory>;
  updateMaterialCategory(id: number, material: Partial<InsertMaterialCategory>): Promise<MaterialCategory | undefined>;
  deleteMaterialCategory(id: number): Promise<boolean>;
  deleteAllMaterialCategories(): Promise<boolean>;
  deleteMaterialCategories(ids: number[]): Promise<{ success: number; failed: number }>;
  
  // 발주담당자 관련
  getAllStaffMembers(): Promise<StaffMember[]>;
  getStaffMemberById(id: number): Promise<StaffMember | undefined>;
  createStaffMember(staff: InsertStaffMember): Promise<StaffMember>;
  updateStaffMember(id: number, staff: Partial<InsertStaffMember>): Promise<StaffMember | undefined>;
  deleteStaffMember(id: number): Promise<boolean>;

  // 결재자 관련
  getAllApprovers(): Promise<Approver[]>;
  getApproverById(id: number): Promise<Approver | undefined>;
  getApproverByUsername(username: string): Promise<Approver | undefined>;
  createApprover(approver: InsertApprover): Promise<Approver>;
  updateApprover(id: number, approver: Partial<InsertApprover>): Promise<Approver | undefined>;
  deleteApprover(id: number): Promise<boolean>;

  // 발주서 결재 이력 관련
  getOrderApprovals(orderId: number): Promise<OrderApproval[]>;
  createOrderApproval(approval: InsertOrderApproval): Promise<OrderApproval>;
  updateOrderApproval(id: number, approval: Partial<InsertOrderApproval>): Promise<OrderApproval | undefined>;
  deleteOrderApprovals(orderId: number): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private companies: Map<number, Company>;
  private suppliers: Map<number, Supplier>;
  private emailSettings: Map<number, EmailSetting>;
  private orders: Map<number, Order>;
  private materialCategories: Map<number, MaterialCategory>;
  private staffMembers: Map<number, StaffMember>;
  private approversMap: Map<number, Approver>;
  private orderApprovalsMap: Map<number, OrderApproval>;
  
  private currentUserId: number;
  private currentCompanyId: number;
  private currentSupplierId: number;
  private currentEmailSettingId: number;
  private currentOrderId: number;
  private currentMaterialCategoryId: number;
  private currentStaffMemberId: number;
  private currentApproverId: number;
  private currentOrderApprovalId: number;
  
  private dataDir: string;
  private usersFile: string;
  private companiesFile: string;
  private suppliersFile: string;
  private emailSettingsFile: string;
  private ordersFile: string;
  private materialCategoriesFile: string;
  private staffMembersFile: string;
  private approversFile: string;
  private orderApprovalsFile: string;
  private countersFile: string;
  
  constructor() {
    this.users = new Map();
    this.companies = new Map();
    this.suppliers = new Map();
    this.emailSettings = new Map();
    this.orders = new Map();
    this.materialCategories = new Map();
    this.staffMembers = new Map();
    this.approversMap = new Map();
    this.orderApprovalsMap = new Map();
    
    this.currentUserId = 1;
    this.currentCompanyId = 1;
    this.currentSupplierId = 1;
    this.currentEmailSettingId = 1;
    this.currentOrderId = 1;
    this.currentMaterialCategoryId = 1;
    this.currentStaffMemberId = 1;
    this.currentApproverId = 1;
    this.currentOrderApprovalId = 1;
    
    // 데이터 파일 경로 설정
    this.dataDir = path.join(process.cwd(), 'data');
    this.usersFile = path.join(this.dataDir, 'users.json');
    this.companiesFile = path.join(this.dataDir, 'companies.json');
    this.suppliersFile = path.join(this.dataDir, 'suppliers.json');
    this.emailSettingsFile = path.join(this.dataDir, 'email_settings.json');
    this.ordersFile = path.join(this.dataDir, 'orders.json');
    this.materialCategoriesFile = path.join(this.dataDir, 'material_categories.json');
    this.staffMembersFile = path.join(this.dataDir, 'staff_members.json');
    this.approversFile = path.join(this.dataDir, 'approvers.json');
    this.orderApprovalsFile = path.join(this.dataDir, 'order_approvals.json');
    this.countersFile = path.join(this.dataDir, 'counters.json');
    
    // 데이터 디렉토리 생성
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
    
    // 메모리 스토리지 초기화 중임을 콘솔에 알림
    console.log('메모리 스토리지 초기화 중...');
    
    // 초기화 실행 (비동기이지만 생성자에서는 await를 사용할 수 없으므로 나중에 처리)
    this.initialize();
  }
  
  /**
   * 초기화 메서드
   * 데이터를 파일에서 불러오거나 초기 데이터를 생성합니다.
   */
  public async initialize(): Promise<void> {
    try {
      // 저장된 데이터가 있으면 불러오기, 없으면 초기 데이터 생성
      await this.loadData();
    } catch (error) {
      console.error('초기화 오류:', error);
    }
  }
  
  // 데이터를 파일에서 불러오는 메서드
  private async loadData(): Promise<void> {
    try {
      // 카운터 불러오기
      if (fs.existsSync(this.countersFile)) {
        const counters = JSON.parse(fs.readFileSync(this.countersFile, 'utf-8'));
        this.currentUserId = counters.userId || 1;
        this.currentCompanyId = counters.companyId || 1;
        this.currentSupplierId = counters.supplierId || 1;
        this.currentEmailSettingId = counters.emailSettingId || 1;
        this.currentOrderId = counters.orderId || 1;
        this.currentMaterialCategoryId = counters.materialCategoryId || 1;
        this.currentStaffMemberId = counters.staffMemberId || 1;
        this.currentApproverId = counters.approverId || 1;
        this.currentOrderApprovalId = counters.orderApprovalId || 1;
      }
      
      // 사용자 데이터 불러오기
      if (fs.existsSync(this.usersFile)) {
        const users = JSON.parse(fs.readFileSync(this.usersFile, 'utf-8'));
        users.forEach((user: User) => {
          this.users.set(user.id, user);
        });
      }
      
      // 회사 데이터 불러오기
      if (fs.existsSync(this.companiesFile)) {
        const companies = JSON.parse(fs.readFileSync(this.companiesFile, 'utf-8'));
        companies.forEach((company: Company) => {
          this.companies.set(company.id, company);
        });
      }
      
      // 공급업체 데이터 불러오기
      if (fs.existsSync(this.suppliersFile)) {
        const suppliers = JSON.parse(fs.readFileSync(this.suppliersFile, 'utf-8'));
        suppliers.forEach((supplier: Supplier) => {
          this.suppliers.set(supplier.id, supplier);
        });
      }
      
      // 이메일 설정 데이터 불러오기
      if (fs.existsSync(this.emailSettingsFile)) {
        const emailSettings = JSON.parse(fs.readFileSync(this.emailSettingsFile, 'utf-8'));
        emailSettings.forEach((setting: EmailSetting) => {
          this.emailSettings.set(setting.id, setting);
        });
      }
      
      // 발주서 데이터 불러오기
      if (fs.existsSync(this.ordersFile)) {
        const orders = JSON.parse(fs.readFileSync(this.ordersFile, 'utf-8'));
        orders.forEach((order: Order) => {
          this.orders.set(order.id, order);
        });
      }
      
      // 자재 카테고리 데이터 불러오기
      if (fs.existsSync(this.materialCategoriesFile)) {
        const materialCategories = JSON.parse(fs.readFileSync(this.materialCategoriesFile, 'utf-8'));
        materialCategories.forEach((category: MaterialCategory) => {
          this.materialCategories.set(category.id, category);
        });
      }
      
      // 발주담당자 데이터 불러오기
      if (fs.existsSync(this.staffMembersFile)) {
        const staffMembers = JSON.parse(fs.readFileSync(this.staffMembersFile, 'utf-8'));
        staffMembers.forEach((staff: StaffMember) => {
          this.staffMembers.set(staff.id, staff);
        });
      }

      // 결재자 데이터 불러오기
      if (fs.existsSync(this.approversFile)) {
        const approvers = JSON.parse(fs.readFileSync(this.approversFile, 'utf-8'));
        approvers.forEach((approver: Approver) => {
          this.approversMap.set(approver.id, approver);
        });
      }

      // 발주서 결재 이력 데이터 불러오기
      if (fs.existsSync(this.orderApprovalsFile)) {
        const orderApprovals = JSON.parse(fs.readFileSync(this.orderApprovalsFile, 'utf-8'));
        orderApprovals.forEach((approval: OrderApproval) => {
          this.orderApprovalsMap.set(approval.id, approval);
        });
      }
      
      // 데이터가 비어있는지 확인하고, 비어있으면 초기 데이터 생성
      if (this.companies.size === 0 || this.emailSettings.size === 0) {
        console.log('데이터가 비어있어 초기 데이터를 생성합니다.');
        await this.initializeTestData();
      } else {
        console.log('데이터를 파일에서 성공적으로 불러왔습니다.');
      }
    } catch (error) {
      console.error('데이터 불러오기 오류:', error);
      // 초기 데이터 추가 (파일 불러오기 실패 시)
      await this.initializeTestData();
    }
  }
  
  // 데이터를 파일에 저장하는 메서드
  private saveData(): void {
    try {
      // 카운터 저장
      const counters = {
        userId: this.currentUserId,
        companyId: this.currentCompanyId,
        supplierId: this.currentSupplierId,
        emailSettingId: this.currentEmailSettingId,
        orderId: this.currentOrderId,
        materialCategoryId: this.currentMaterialCategoryId,
        staffMemberId: this.currentStaffMemberId,
        approverId: this.currentApproverId,
        orderApprovalId: this.currentOrderApprovalId
      };
      fs.writeFileSync(this.countersFile, JSON.stringify(counters, null, 2));
      
      // 사용자 데이터 저장
      fs.writeFileSync(this.usersFile, JSON.stringify(Array.from(this.users.values()), null, 2));
      
      // 회사 데이터 저장
      fs.writeFileSync(this.companiesFile, JSON.stringify(Array.from(this.companies.values()), null, 2));
      
      // 공급업체 데이터 저장
      fs.writeFileSync(this.suppliersFile, JSON.stringify(Array.from(this.suppliers.values()), null, 2));
      
      // 이메일 설정 데이터 저장
      fs.writeFileSync(this.emailSettingsFile, JSON.stringify(Array.from(this.emailSettings.values()), null, 2));
      
      // 발주서 데이터 저장
      fs.writeFileSync(this.ordersFile, JSON.stringify(Array.from(this.orders.values()), null, 2));
      
      // 자재 카테고리 데이터 저장
      fs.writeFileSync(this.materialCategoriesFile, JSON.stringify(Array.from(this.materialCategories.values()), null, 2));
      
      // 발주담당자 데이터 저장
      fs.writeFileSync(this.staffMembersFile, JSON.stringify(Array.from(this.staffMembers.values()), null, 2));
      
      // 결재자 데이터 저장
      fs.writeFileSync(this.approversFile, JSON.stringify(Array.from(this.approversMap.values()), null, 2));
      
      // 발주서 결재 이력 데이터 저장
      fs.writeFileSync(this.orderApprovalsFile, JSON.stringify(Array.from(this.orderApprovalsMap.values()), null, 2));
    } catch (error) {
      console.error('데이터 저장 오류:', error);
    }
  }

  private async initializeTestData() {
    console.log('초기 데이터를 생성합니다...');
    
    try {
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
      
      // 기본 발주담당자 추가
      const defaultStaffMembers: InsertStaffMember[] = [
        {
          name: "김담당",
          position: "과장",
          phone: "010-1234-5678",
          email: "kim@example.com",
          department: "자재팀"
        },
        {
          name: "이담당",
          position: "대리",
          phone: "010-2345-6789",
          email: "lee@example.com",
          department: "구매팀"
        }
      ];
      
      // 테스트 발주서 자재 목록
      const testMaterials: MaterialItem[] = [
        {
          id: uuidv4(),
          name: "전선",
          spec: "HIV 2.5SQ (백색)",
          quantity: 5,
          price: 15000,
          total: 75000
        },
        {
          id: uuidv4(),
          name: "콘센트",
          spec: "매입형 2구",
          quantity: 10,
          price: 8000,
          total: 80000
        }
      ];

      // 데이터 추가
      const company = await this.createCompany(defaultCompany);
      
      const emailSetting = await this.createEmailSetting(defaultEmailSetting);
      
      const supplier = await this.createSupplier(defaultSupplier);
      
      // 테스트 발주서
      // 기본 자재 카테고리 추가
      const defaultMaterialCategories: InsertMaterialCategory[] = [
        {
          name: "전선",
          specification: "HIV 2.5SQ (백색)",
          unit: "M"
        },
        {
          name: "콘센트",
          specification: "매입형 2구",
          unit: "개"
        },
        {
          name: "배선용 차단기",
          specification: "2P 30A",
          unit: "개"
        }
      ];
      
      // 자재 카테고리 추가
      for (const category of defaultMaterialCategories) {
        await this.createMaterialCategory(category);
      }
      
      // 발주담당자 추가
      for (const staffMember of defaultStaffMembers) {
        await this.createStaffMember(staffMember);
      }
      
      const testOrder: InsertOrder = {
        orderDate: "2023-08-15",
        siteName: "강남 센트럴 빌딩",
        manager: "홍길동",
        phone: "010-1234-5678",
        companyId: company.id,
        company: company.name,
        supplierId: supplier.id,
        email: supplier.email || "test@example.com",
        remarks: "납기일은 발주 후 3일 이내로 요청드립니다.",
        totalAmount: 155000,
        materials: testMaterials,
        pdfUrl: ""
      };

      await this.createOrder(testOrder);
      
      // 추가 저장 (안정성 확보)
      this.saveData();
      console.log('초기 데이터가 성공적으로 생성되었습니다.');
    } catch (error) {
      console.error('초기 데이터 생성 오류:', error);
    }
  }

  // 사용자 관련 메서드
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    
    // 데이터 저장
    this.saveData();
    
    return user;
  }

  // 회사 정보 관련 메서드
  async getAllCompanies(): Promise<Company[]> {
    return Array.from(this.companies.values()).sort((a, b) => 
      a.name.localeCompare(b.name)  // 이름순 정렬
    );
  }
  
  async getCompanyById(id: number): Promise<Company | undefined> {
    return this.companies.get(id);
  }
  
  async createCompany(company: InsertCompany): Promise<Company> {
    const id = this.currentCompanyId++;
    const now = new Date();
    const newCompany: Company = {
      ...company,
      id,
      isDefault: 0,
      createdAt: now
    };
    this.companies.set(id, newCompany);
    
    // 데이터 저장
    this.saveData();
    
    return newCompany;
  }
  
  async updateCompany(id: number, companyData: Partial<InsertCompany>): Promise<Company | undefined> {
    const existingCompany = this.companies.get(id);
    
    if (!existingCompany) {
      return undefined;
    }
    
    const updatedCompany: Company = {
      ...existingCompany,
      ...companyData
    };
    
    this.companies.set(id, updatedCompany);
    
    // 데이터 저장
    this.saveData();
    
    return updatedCompany;
  }
  
  async deleteCompany(id: number): Promise<boolean> {
    const company = this.companies.get(id);
    
    // 기본 회사는 삭제할 수 없음
    if (company?.isDefault === 1) {
      return false;
    }
    
    const result = this.companies.delete(id);
    
    // 데이터 저장
    if (result) {
      this.saveData();
    }
    
    return result;
  }
  
  async getDefaultCompany(): Promise<Company | undefined> {
    return Array.from(this.companies.values()).find(
      (company) => company.isDefault === 1
    );
  }
  
  async setDefaultCompany(id: number): Promise<Company | undefined> {
    const company = this.companies.get(id);
    
    if (!company) {
      return undefined;
    }
    
    // 기존 기본 회사 해제
    for (const [companyId, companyData] of this.companies.entries()) {
      if (companyData.isDefault === 1) {
        this.companies.set(companyId, { ...companyData, isDefault: 0 });
      }
    }
    
    // 새 기본 회사 설정
    const updatedCompany = { ...company, isDefault: 1 };
    this.companies.set(id, updatedCompany);
    
    // 데이터 저장
    this.saveData();
    
    return updatedCompany;
  }
  
  // 이메일 설정 관련 메서드
  async getAllEmailSettings(): Promise<EmailSetting[]> {
    return Array.from(this.emailSettings.values()).sort((a, b) => 
      a.host.localeCompare(b.host)  // 호스트명순 정렬
    );
  }
  
  async getEmailSettingById(id: number): Promise<EmailSetting | undefined> {
    return this.emailSettings.get(id);
  }
  
  async createEmailSetting(setting: InsertEmailSetting): Promise<EmailSetting> {
    const id = this.currentEmailSettingId++;
    const now = new Date();
    const newSetting: EmailSetting = {
      ...setting,
      id,
      isDefault: 0,
      createdAt: now
    };
    this.emailSettings.set(id, newSetting);
    
    // 데이터 저장
    this.saveData();
    
    return newSetting;
  }
  
  async updateEmailSetting(id: number, settingData: Partial<InsertEmailSetting>): Promise<EmailSetting | undefined> {
    const existingSetting = this.emailSettings.get(id);
    
    if (!existingSetting) {
      return undefined;
    }
    
    const updatedSetting: EmailSetting = {
      ...existingSetting,
      ...settingData
    };
    
    this.emailSettings.set(id, updatedSetting);
    
    // 데이터 저장
    this.saveData();
    
    return updatedSetting;
  }
  
  async deleteEmailSetting(id: number): Promise<boolean> {
    const setting = this.emailSettings.get(id);
    
    // 기본 이메일 설정은 삭제할 수 없음
    if (setting?.isDefault === 1) {
      return false;
    }
    
    const result = this.emailSettings.delete(id);
    
    // 데이터 저장
    if (result) {
      this.saveData();
    }
    
    return result;
  }
  
  async getDefaultEmailSetting(): Promise<EmailSetting | undefined> {
    return Array.from(this.emailSettings.values()).find(
      (setting) => setting.isDefault === 1
    );
  }
  
  async setDefaultEmailSetting(id: number): Promise<EmailSetting | undefined> {
    const setting = this.emailSettings.get(id);
    
    if (!setting) {
      return undefined;
    }
    
    // 기존 기본 설정 해제
    for (const [settingId, settingData] of this.emailSettings.entries()) {
      if (settingData.isDefault === 1) {
        this.emailSettings.set(settingId, { ...settingData, isDefault: 0 });
      }
    }
    
    // 새 기본 설정 지정
    const updatedSetting = { ...setting, isDefault: 1 };
    this.emailSettings.set(id, updatedSetting);
    
    // 데이터 저장
    this.saveData();
    
    return updatedSetting;
  }
  
  // 공급업체 관련 메서드
  async getAllSuppliers(): Promise<Supplier[]> {
    return Array.from(this.suppliers.values()).sort((a, b) => 
      a.name.localeCompare(b.name)  // 이름순 정렬
    );
  }
  
  async getSupplierById(id: number): Promise<Supplier | undefined> {
    return this.suppliers.get(id);
  }
  
  async createSupplier(supplier: InsertSupplier): Promise<Supplier> {
    const id = this.currentSupplierId++;
    const now = new Date();
    const newSupplier: Supplier = {
      ...supplier,
      id,
      createdAt: now
    };
    this.suppliers.set(id, newSupplier);
    
    // 데이터 저장
    this.saveData();
    
    return newSupplier;
  }
  
  async updateSupplier(id: number, supplierData: Partial<InsertSupplier>): Promise<Supplier | undefined> {
    const existingSupplier = this.suppliers.get(id);
    
    if (!existingSupplier) {
      return undefined;
    }
    
    const updatedSupplier: Supplier = {
      ...existingSupplier,
      ...supplierData
    };
    
    this.suppliers.set(id, updatedSupplier);
    
    // 데이터 저장
    this.saveData();
    
    return updatedSupplier;
  }
  
  async deleteSupplier(id: number): Promise<boolean> {
    const result = this.suppliers.delete(id);
    
    // 데이터 저장
    if (result) {
      this.saveData();
    }
    
    return result;
  }

  // 발주서 관련 메서드
  async getAllOrders(): Promise<Order[]> {
    return Array.from(this.orders.values()).sort((a, b) => 
      b.id - a.id  // 최신순 정렬
    );
  }

  async getOrderById(id: number): Promise<Order | undefined> {
    return this.orders.get(id);
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const id = this.currentOrderId++;
    const now = new Date();
    const order: Order = { 
      ...insertOrder, 
      id,
      createdAt: now
    };
    this.orders.set(id, order);
    
    // 데이터 저장
    this.saveData();
    
    return order;
  }

  async updateOrder(id: number, orderData: Partial<InsertOrder>): Promise<Order | undefined> {
    const existingOrder = this.orders.get(id);
    
    if (!existingOrder) {
      return undefined;
    }
    
    const updatedOrder: Order = {
      ...existingOrder,
      ...orderData,
    };
    
    this.orders.set(id, updatedOrder);
    
    // 데이터 저장
    this.saveData();
    
    return updatedOrder;
  }

  async deleteOrder(id: number): Promise<boolean> {
    const result = this.orders.delete(id);
    
    // 데이터 저장
    if (result) {
      this.saveData();
    }
    
    return result;
  }

  async updateOrderPdfUrl(id: number, pdfUrl: string): Promise<Order | undefined> {
    const existingOrder = this.orders.get(id);
    
    if (!existingOrder) {
      return undefined;
    }
    
    const updatedOrder: Order = {
      ...existingOrder,
      pdfUrl
    };
    
    this.orders.set(id, updatedOrder);
    
    // 데이터 저장
    this.saveData();
    
    return updatedOrder;
  }
  
  // 자재 카테고리 관련 메서드
  async getAllMaterialCategories(): Promise<MaterialCategory[]> {
    return Array.from(this.materialCategories.values()).sort((a, b) => 
      a.name.localeCompare(b.name)  // 이름순 정렬
    );
  }
  
  async getMaterialCategoriesPaginated(page: number, limit: number, search: string = ''): Promise<{
    items: MaterialCategory[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const allCategories = Array.from(this.materialCategories.values());
    
    // 검색어가 있으면 필터링
    const filtered = search.trim() 
      ? allCategories.filter(cat => 
          cat.name.toLowerCase().includes(search.toLowerCase()) ||
          (cat.specification && cat.specification.toLowerCase().includes(search.toLowerCase())) ||
          (cat.unit && cat.unit.toLowerCase().includes(search.toLowerCase()))
        )
      : allCategories;
    
    // 정렬
    const sorted = filtered.sort((a, b) => a.name.localeCompare(b.name));
    
    // 페이지네이션을 위한 계산
    const total = sorted.length;
    const totalPages = Math.ceil(total / limit);
    const actualPage = Math.max(1, Math.min(page, totalPages || 1)); // 유효한 페이지 번호 확보
    const start = (actualPage - 1) * limit;
    const end = Math.min(start + limit, total);
    
    // 페이지에 해당하는 항목만 추출
    const paginatedItems = sorted.slice(start, end);
    
    return {
      items: paginatedItems,
      total,
      page: actualPage,
      limit,
      totalPages: totalPages || 1
    };
  }
  
  async getMaterialCategoryById(id: number): Promise<MaterialCategory | undefined> {
    return this.materialCategories.get(id);
  }
  
  async createMaterialCategory(material: InsertMaterialCategory): Promise<MaterialCategory> {
    const id = this.currentMaterialCategoryId++;
    const now = new Date();
    const newCategory: MaterialCategory = {
      ...material,
      id,
      createdAt: now,
      updatedAt: now
    };
    this.materialCategories.set(id, newCategory);
    
    // 데이터 저장
    this.saveData();
    
    return newCategory;
  }
  
  async updateMaterialCategory(id: number, materialData: Partial<InsertMaterialCategory>): Promise<MaterialCategory | undefined> {
    const existingCategory = this.materialCategories.get(id);
    
    if (!existingCategory) {
      return undefined;
    }
    
    const now = new Date();
    const updatedCategory: MaterialCategory = {
      ...existingCategory,
      ...materialData,
      updatedAt: now
    };
    
    this.materialCategories.set(id, updatedCategory);
    
    // 데이터 저장
    this.saveData();
    
    return updatedCategory;
  }
  
  async deleteMaterialCategory(id: number): Promise<boolean> {
    const result = this.materialCategories.delete(id);
    
    // 데이터 저장
    if (result) {
      this.saveData();
    }
    
    return result;
  }
  
  async deleteAllMaterialCategories(): Promise<boolean> {
    this.materialCategories.clear();
    this.saveData();
    return true;
  }
  
  async deleteMaterialCategories(ids: number[]): Promise<{ success: number; failed: number }> {
    let success = 0;
    let failed = 0;
    
    for (const id of ids) {
      const result = this.materialCategories.delete(id);
      if (result) {
        success++;
      } else {
        failed++;
      }
    }
    
    this.saveData();
    return { success, failed };
  }
  
  // 발주담당자 관련 메서드
  async getAllStaffMembers(): Promise<StaffMember[]> {
    return Array.from(this.staffMembers.values()).sort((a, b) => 
      a.name.localeCompare(b.name)  // 이름순 정렬
    );
  }
  
  async getStaffMemberById(id: number): Promise<StaffMember | undefined> {
    return this.staffMembers.get(id);
  }
  
  async createStaffMember(staff: InsertStaffMember): Promise<StaffMember> {
    const id = this.currentStaffMemberId++;
    const now = new Date();
    const newStaffMember: StaffMember = {
      ...staff,
      id,
      createdAt: now
    };
    this.staffMembers.set(id, newStaffMember);
    
    // 데이터 저장
    this.saveData();
    
    return newStaffMember;
  }
  
  async updateStaffMember(id: number, staffData: Partial<InsertStaffMember>): Promise<StaffMember | undefined> {
    const existingStaffMember = this.staffMembers.get(id);
    
    if (!existingStaffMember) {
      return undefined;
    }
    
    const updatedStaffMember: StaffMember = {
      ...existingStaffMember,
      ...staffData
    };
    
    this.staffMembers.set(id, updatedStaffMember);
    
    // 데이터 저장
    this.saveData();
    
    return updatedStaffMember;
  }
  
  async deleteStaffMember(id: number): Promise<boolean> {
    const result = this.staffMembers.delete(id);
    if (result) {
      this.saveData();
    }
    return result;
  }

  // 결재자 관련 메서드
  async getAllApprovers(): Promise<Approver[]> {
    return Array.from(this.approversMap.values()).sort((a, b) => a.id - b.id);
  }

  async getApproverById(id: number): Promise<Approver | undefined> {
    return this.approversMap.get(id);
  }

  async getApproverByUsername(username: string): Promise<Approver | undefined> {
    return Array.from(this.approversMap.values()).find(a => a.username === username);
  }

  async createApprover(approver: InsertApprover): Promise<Approver> {
    const id = this.currentApproverId++;
    const now = new Date();
    const newApprover: Approver = { ...approver, id, createdAt: now };
    this.approversMap.set(id, newApprover);
    this.saveData();
    return newApprover;
  }

  async updateApprover(id: number, approverData: Partial<InsertApprover>): Promise<Approver | undefined> {
    const existing = this.approversMap.get(id);
    if (!existing) return undefined;
    const updated: Approver = { ...existing, ...approverData };
    this.approversMap.set(id, updated);
    this.saveData();
    return updated;
  }

  async deleteApprover(id: number): Promise<boolean> {
    const result = this.approversMap.delete(id);
    if (result) this.saveData();
    return result;
  }

  // 발주서 결재 이력 관련 메서드
  async getOrderApprovals(orderId: number): Promise<OrderApproval[]> {
    return Array.from(this.orderApprovalsMap.values())
      .filter(a => a.orderId === orderId)
      .sort((a, b) => a.step - b.step);
  }

  async createOrderApproval(approval: InsertOrderApproval): Promise<OrderApproval> {
    const id = this.currentOrderApprovalId++;
    const now = new Date();
    const newApproval: OrderApproval = {
      ...approval,
      id,
      status: approval.status || 'pending',
      comment: approval.comment ?? null,
      approverId: approval.approverId ?? null,
      approverName: approval.approverName ?? null,
      approvedAt: approval.approvedAt ?? null,
      createdAt: now
    };
    this.orderApprovalsMap.set(id, newApproval);
    this.saveData();
    return newApproval;
  }

  async updateOrderApproval(id: number, approvalData: Partial<InsertOrderApproval>): Promise<OrderApproval | undefined> {
    const existing = this.orderApprovalsMap.get(id);
    if (!existing) return undefined;
    const updated: OrderApproval = { ...existing, ...approvalData };
    this.orderApprovalsMap.set(id, updated);
    this.saveData();
    return updated;
  }

  async deleteOrderApprovals(orderId: number): Promise<boolean> {
    const toDelete = Array.from(this.orderApprovalsMap.values()).filter(a => a.orderId === orderId);
    toDelete.forEach(a => this.orderApprovalsMap.delete(a.id));
    if (toDelete.length > 0) this.saveData();
    return true;
  }
}

// DATABASE_URL 환경변수가 있으면 PostgreSQL, 없으면 파일 기반 메모리 스토리지
export const storage: IStorage = process.env.DATABASE_URL
  ? new DatabaseStorage()
  : new MemStorage();

import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";

// WebSocket 설정 (Neon DB를 사용하는 경우)
neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL 환경 변수가 설정되지 않았습니다. 데이터베이스를 설정해주세요.");
}

// 데이터베이스 연결 설정
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });

// 콘솔에 정보 출력 (디버깅용)
console.log("데이터베이스 연결 설정이 완료되었습니다.");
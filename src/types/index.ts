// 오류 유형: 필수값 누락 / 중복 / 포맷
export type ErrorType = "required" | "duplicate" | "format";

export interface ColumnRule {
  key: string;
  label: string;
  required?: boolean;
  pattern?: string; // 정규식 문자열
  formatMessage?: string; // 포맷 오류 시 안내 문구
  type?: "string" | "date";
  normalize?: "phone" | "date" | "upper"; // 추가: 자동 보정 방식
}

export interface RuleSet {
  domain: string;
  description?: string;
  table: string;
  columns: ColumnRule[];
  uniqueKeys: string[][]; // 중복 판단 컬럼 조합 (여러 개 지정 가능)
  sql: { conflictKeys: string[] };
}

export type Row = Record<string, string>;

export interface CellError {
  type: ErrorType;
  message: string;
}

export interface RowValidation {
  errors: Record<string, CellError[]>; // 컬럼 key → 오류 목록
  ok: boolean;
}

export interface ValidationSummary {
  total: number;
  valid: number;
  invalid: number;
  passRate: number; // %
  byType: Record<ErrorType, number>; // 해당 유형 오류가 있는 행 수
}

export interface ParseResult {
  rows: Row[];
  missingColumns: string[]; // 파일에서 찾지 못한 규칙 컬럼
}
// ===== 자동화 기능용 타입 =====
export type NormalizeKind = "phone" | "date" | "upper";

export interface NormalizeTarget {
  row: number; // rows 배열 인덱스
  key: string; // 컬럼 key
  value: string; // 현재 값
}

export interface NormalizeSuggestion {
  row: number;
  key: string;
  before: string;
  after: string;
  source: "rule" | "ai";
}

export interface NormalizeResponse {
  mode: "rule" | "ai+rule";
  suggestions: NormalizeSuggestion[];
  unresolved: NormalizeTarget[]; // 자동 보정 불가 → 직접 수정 필요
  warning?: string;
}

export interface SyncPayload {
  event: string;
  batchId: string;
  sentAt: string;
  domain: string;
  table: string;
  source: string;
  rowCount: number;
  columns: string[];
  rows: Row[];
}

export interface SyncResult {
  ok: boolean;
  mode: "simulation" | "live" | "error";
  httpStatus?: number;
  message: string;
  rowCount: number;
  time: string; // ISO
}

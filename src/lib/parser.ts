import * as XLSX from "xlsx";
import type { ParseResult, Row, RuleSet } from "@/types";

const pad = (n: number) => String(n).padStart(2, "0");

// 엑셀 날짜 셀(Date)은 YYYY-MM-DD 문자열로 변환
function cellToString(v: unknown): string {
  if (v instanceof Date)
    return `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`;
  return String(v ?? "");
}

async function readWorkbook(file: File) {
  const buf = await file.arrayBuffer();
  if (/\.csv$/i.test(file.name)) {
    // 한국 학교 CSV는 EUC-KR(CP949)인 경우가 많아 깨지면 재디코딩
    let text = new TextDecoder("utf-8").decode(buf);
    if (text.includes("\uFFFD")) text = new TextDecoder("euc-kr").decode(buf);
    // raw: true → 날짜/숫자 자동 변환 방지 (전화번호 앞자리 0 보존)
    return XLSX.read(text, { type: "string", raw: true });
  }
  return XLSX.read(buf, { type: "array", cellDates: true });
}

export async function parseFile(
  file: File,
  rules: RuleSet
): Promise<ParseResult> {
  const wb = await readWorkbook(file);
  const ws = wb.Sheets[wb.SheetNames[0]]; // 첫 번째 시트만 사용
  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
    defval: "",
    raw: true,
  });
  return mapRows(raw, rules);
}

// 파일 헤더(key 또는 label)를 규칙 컬럼에 매핑
export function mapRows(
  raw: Record<string, unknown>[],
  rules: RuleSet
): ParseResult {
  const headers = Object.keys(raw[0] ?? {});
  const missingColumns: string[] = [];
  const headerOf: Record<string, string | undefined> = {};

  for (const col of rules.columns) {
    const h = headers.find((x) => [col.key, col.label].includes(x.trim()));
    headerOf[col.key] = h;
    if (!h) missingColumns.push(col.label);
  }

  const rows: Row[] = raw.map((r) => {
    const row: Row = {};
    for (const col of rules.columns) {
      const h = headerOf[col.key];
      row[col.key] = h ? cellToString(r[h]) : "";
    }
    return row;
  });

  return { rows, missingColumns };
}

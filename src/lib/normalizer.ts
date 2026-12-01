/**[26.12.01]
 * 변환 결과가 규칙을 통과하지 못하면 보정하지 않습니다.
 * 예를 들어 sch03은 SCH03이 되어도 6자리가 아니므로 "보정 불가"로 남습니다.
 * 없는 숫자나 글자를 채워 넣지 않는 것이 원칙입니다.
 */

import type { ColumnRule, NormalizeKind } from "@/types";
import { isRealDate } from "@/lib/validator";

const pad = (s: string) => s.padStart(2, "0");

// 보정 방식별 변환 함수 (변환 불가 시 null)
const normalizers: Record<NormalizeKind, (v: string) => string | null> = {
  phone: (v) => {
    let d = v.replace(/\D/g, "");
    if (d.startsWith("82")) d = "0" + d.slice(2); // +82 10-1234-5678 → 010...
    if (d.length === 10 && d.startsWith("10")) d = "0" + d; // 엑셀이 앞자리 0을 지운 경우
    if (d.length !== 11 || !d.startsWith("010")) return null;
    return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
  },
  date: (v) => {
    // 2026.12.01 / 2026/12/1 / 2026년 12월 1일 / 20261201
    const m =
      v.match(/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})\D*$/) ??
      v.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (!m) return null;
    return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  },
  upper: (v) => v.replace(/\s+/g, "").toUpperCase(),
};

// 보정 후보가 컬럼 규칙을 통과하는지 검사 (규칙 보정과 AI 제안 모두 이 관문을 통과해야 함)
export function satisfiesRule(col: ColumnRule, value: string): boolean {
  if (col.pattern && !new RegExp(col.pattern).test(value)) return false;
  if (col.type === "date" && !isRealDate(value)) return false;
  return true;
}

export function normalizeByRule(col: ColumnRule, value: string): string | null {
  if (!col.normalize) return null;
  const out = normalizers[col.normalize](value.trim());
  return out && out !== value && satisfiesRule(col, out) ? out : null;
}

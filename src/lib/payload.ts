import type { Row, RuleSet, SyncPayload } from "@/types";

// 화면 미리보기(meta 없음)와 서버 실제 전송(meta 있음)이 같은 구조를 쓰도록 공용화
export function buildPayload(
  rows: Row[],
  rules: RuleSet,
  source: string,
  meta?: { batchId: string; sentAt: string }
): SyncPayload {
  const keys = rules.columns.map((c) => c.key);
  return {
    event: "data_validation.completed",
    batchId: meta?.batchId ?? "<전송 시 생성>",
    sentAt: meta?.sentAt ?? "<전송 시 생성>",
    domain: rules.domain,
    table: rules.table,
    source,
    rowCount: rows.length,
    columns: keys,
    rows: rows.map((r) =>
      Object.fromEntries(keys.map((k) => [k, (r[k] ?? "").trim()]))
    ),
  };
}

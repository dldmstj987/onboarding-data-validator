import type { Row, RuleSet } from "@/types";

// CSV: 엑셀에서 한글이 깨지지 않도록 BOM 포함 (호출 시 download에서 추가)
export function toCsv(rows: Row[], rules: RuleSet): string {
  const esc = (v: string) =>
    /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  const head = rules.columns.map((c) => c.key).join(",");
  const body = rows.map((r) =>
    rules.columns.map((c) => esc((r[c.key] ?? "").trim())).join(",")
  );
  return [head, ...body].join("\r\n");
}

const q = (v: string) =>
  `'${v.trim().replace(/\\/g, "\\\\").replace(/'/g, "''")}'`;
const id = (name: string) => `\`${name}\``;

// INSERT ... ON DUPLICATE KEY UPDATE (500행 단위로 분할)
export function toSql(rows: Row[], rules: RuleSet): string {
  const cols = rules.columns.map((c) => c.key);
  const conflict = rules.sql.conflictKeys;
  let updateCols = cols.filter((c) => !conflict.includes(c));
  if (updateCols.length === 0) updateCols = [cols[0]]; // 갱신할 컬럼이 없을 때 구문 유지용

  const header = [
    `-- 생성 시각: ${new Date().toLocaleString("ko-KR")}`,
    `-- 대상 행 수: ${rows.length}`,
    `-- 사전 조건: ${rules.table} 테이블에 UNIQUE KEY(${conflict.join(
      ", "
    )}) 필요`,
    "",
  ];

  if (rows.length === 0) return [...header, "--정상 행이 없습니다."].join("\n");

  const CHUNK = 500;
  const stmts: string[] = [];
  for (let i = 0; i < rows.length; i += CHUNK) {
    const values = rows
      .slice(i, i + CHUNK)
      .map((r) => `  (${cols.map((c) => q(r[c] ?? "")).join(", ")})`)
      .join(",\n");
    stmts.push(
      `INSERT INTO ${id(rules.table)} (${cols
        .map(id)
        .join(", ")})\nVALUES\n${values}\n` +
        `ON DUPLICATE KEY UPDATE\n  ${updateCols
          .map((c) => `${id(c)} = VALUES(${id(c)})`)
          .join(",\n  ")};`
    );
  }
  return [...header, ...stmts].join("\n");
}

export function download(
  filename: string,
  content: string,
  mime: string,
  withBom = false
) {
  const blob = new Blob([withBom ? "\uFEFF" : "", content], {
    type: `${mime};charset=utf-8`,
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

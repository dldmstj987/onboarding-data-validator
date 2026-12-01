import type {
  Row,
  RowValidation,
  RuleSet,
  ValidationSummary,
  ErrorType,
} from "@/types";

const norm = (v: unknown) => String(v ?? "").trim();

// 2025-02-30 같은 존재하지 않는 날짜 걸러내기
export function isRealDate(s: string) {
  // 수정: normalizer에서 재사용하도록 export
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function validateRows(rows: Row[], rules: RuleSet) {
  const results: RowValidation[] = rows.map(() => ({ errors: {}, ok: true }));
  const labelOf = (k: string) =>
    rules.columns.find((c) => c.key === k)?.label ?? k;

  const push = (i: number, key: string, type: ErrorType, message: string) => {
    (results[i].errors[key] ??= []).push({ type, message });
    results[i].ok = false;
  };

  // 정규식은 한 번만 컴파일
  const regexMap = new Map<string, RegExp>();
  rules.columns.forEach(
    (c) => c.pattern && regexMap.set(c.key, new RegExp(c.pattern))
  );

  // 1) 필수값 + 포맷 검사
  rows.forEach((row, i) => {
    for (const col of rules.columns) {
      const v = norm(row[col.key]);
      if (!v) {
        if (col.required)
          push(i, col.key, "required", `${col.label}은(는) 필수 입력값입니다.`);
        continue; // 빈 값은 포맷 검사 생략
      }
      const re = regexMap.get(col.key);
      if (re && !re.test(v)) {
        push(
          i,
          col.key,
          "format",
          col.formatMessage ?? `${col.label} 형식이 올바르지 않습니다.`
        );
      } else if (col.type === "date" && !isRealDate(v)) {
        push(
          i,
          col.key,
          "format",
          `${col.label}이(가) 존재하지 않는 날짜입니다.`
        );
      }
    }
  });

  // 2) 중복 검사 (uniqueKeys 조합, 값이 비어 있으면 필수값 오류로 처리되므로 제외)
  for (const keys of rules.uniqueKeys) {
    const groups = new Map<string, number[]>();
    rows.forEach((row, i) => {
      const vals = keys.map((k) => norm(row[k]));
      if (vals.some((v) => !v)) return;
      const id = vals.join("\u0001");
      groups.set(id, [...(groups.get(id) ?? []), i]);
    });
    groups.forEach((idxs) => {
      if (idxs.length < 2) return;
      idxs.forEach((i) => {
        const others = idxs
          .filter((j) => j !== i)
          .map((j) => `${j + 1}행`)
          .join(", ");
        const msg = `[${keys
          .map(labelOf)
          .join(" + ")}] 조합이 ${others}과(와) 중복됩니다.`;
        keys.forEach((k) => push(i, k, "duplicate", msg));
      });
    });
  }

  // 3) 요약 (유형별은 "해당 오류가 있는 행 수")
  const byType: Record<ErrorType, number> = {
    required: 0,
    duplicate: 0,
    format: 0,
  };
  results.forEach((r) => {
    const types = new Set(
      Object.values(r.errors)
        .flat()
        .map((e) => e.type)
    );
    types.forEach((t) => byType[t]++);
  });
  const total = rows.length;
  const valid = results.filter((r) => r.ok).length;
  const summary: ValidationSummary = {
    total,
    valid,
    invalid: total - valid,
    passRate: total ? Math.round((valid / total) * 1000) / 10 : 0,
    byType,
  };

  return { results, summary };
}

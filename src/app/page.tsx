"use client";

import { useMemo, useState } from "react";
import rulesJson from "@/config/validationRules.json";
import type { Row, RuleSet } from "@/types";
import { validateRows } from "@/lib/validator";
import { parseFile } from "@/lib/parser";
import { SAMPLE_NORMAL, SAMPLE_WITH_ERRORS } from "@/lib/sampleData";
import KpiCards from "@/components/KpiCards";
import ErrorChart from "@/components/ErrorChart";
import FileUploader from "@/components/FileUploader";
import ValidationGrid from "@/components/ValidationGrid";
import ExportPanel from "@/components/ExportPanel";
import AiNormalizePanel from "@/components/AiNormalizePanel";
import AutomationPanel from "@/components/AutomationPanel";

const rules = rulesJson as RuleSet; // 규칙 JSON만 교체하면 다른 도메인에도 적용 가능

export default function Home() {
  const [rows, setRows] = useState<Row[]>([]);
  const [source, setSource] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  // rows가 바뀔 때마다(셀 수정 포함) 즉시 재검증
  const { results, summary } = useMemo(() => validateRows(rows, rules), [rows]);
  const validRows = useMemo(
    () => rows.filter((_, i) => results[i].ok),
    [rows, results]
  );

  const handleFile = async (file: File) => {
    try {
      const parsed = await parseFile(file, rules);
      setRows(parsed.rows);
      setSource(file.name);
      setNotice(
        parsed.missingColumns.length
          ? `파일에서 찾지 못한 컬럼: ${parsed.missingColumns.join(
              ", "
            )} (빈 값으로 처리됨)`
          : parsed.rows.length === 0
          ? "데이터 행이 없습니다."
          : null
      );
    } catch {
      setNotice(
        "파일을 읽는 중 오류가 발생했습니다. 파일 형식을 확인해 주세요."
      );
    }
  };

  const handleSample = (kind: "normal" | "error") => {
    setRows(
      (kind === "normal" ? SAMPLE_NORMAL : SAMPLE_WITH_ERRORS).map((r) => ({
        ...r,
      }))
    );
    setSource(kind === "normal" ? "정상 샘플 데이터" : "오류 포함 샘플 데이터");
    setNotice(null);
  };

  const handleCellChange = (i: number, key: string, value: string) =>
    setRows((prev) =>
      prev.map((r, idx) => (idx === i ? { ...r, [key]: value } : r))
    );

  // 추가: AI 보정 결과 적용 → rows가 바뀌므로 useMemo가 즉시 재검증
  const handleApplyNormalize = (
    changes: { row: number; key: string; value: string }[]
  ) =>
    setRows((prev) =>
      prev.map((r, i) => {
        const mine = changes.filter((c) => c.row === i);
        return mine.length
          ? { ...r, ...Object.fromEntries(mine.map((c) => [c.key, c.value])) }
          : r;
      })
    );

  return (
    <main className="mx-auto max-w-7xl space-y-5 p-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">
          도입처 기초 데이터 검증기
        </h1>
        <p className="text-sm text-slate-500">
          규칙: {rules.description ?? rules.domain} · 대상 테이블: {rules.table}
          {source && ` · 현재 데이터: ${source}`}
        </p>
      </header>

      <KpiCards summary={summary} />

      <div className="grid gap-5 lg:grid-cols-2">
        <FileUploader onFile={handleFile} onSample={handleSample} />
        <ErrorChart summary={summary} />
      </div>

      {notice && (
        <p className="rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-800">
          {notice}
        </p>
      )}

      {rows.length > 0 && (
        <>
          <AiNormalizePanel
            rows={rows}
            results={results}
            rules={rules}
            onApply={handleApplyNormalize}
          />{" "}
          {/* 추가 */}
          <ValidationGrid
            rows={rows}
            results={results}
            rules={rules}
            onChange={handleCellChange}
          />
          <ExportPanel validRows={validRows} rules={rules} />
          <AutomationPanel
            validRows={validRows}
            rules={rules}
            source={source}
          />{" "}
          {/* 추가 */}
        </>
      )}
    </main>
  );
}

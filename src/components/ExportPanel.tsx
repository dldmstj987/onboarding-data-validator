"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Database, FileDown } from "lucide-react";
import type { Row, RuleSet } from "@/types";
import { download, toCsv, toSql } from "@/lib/exporter";

export default function ExportPanel({
  validRows,
  rules,
}: {
  validRows: Row[];
  rules: RuleSet;
}) {
  const [copied, setCopied] = useState(false);
  const sql = useMemo(() => toSql(validRows, rules), [validRows, rules]);
  const disabled = validRows.length === 0;

  const copy = async () => {
    await navigator.clipboard.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const btn =
    "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="font-semibold text-slate-800">결과 내보내기</h2>
      <p className="mb-3 text-xs text-slate-500">
        오류가 없는 정상 행 {validRows.length.toLocaleString()}건만 내보냅니다.
      </p>

      <div className="flex flex-wrap gap-2">
        <button
          disabled={disabled}
          onClick={() =>
            download(
              `${rules.table}_clean.csv`,
              toCsv(validRows, rules),
              "text/csv",
              true
            )
          }
          className={`${btn} bg-blue-600 text-white hover:bg-blue-700`}
        >
          <FileDown className="h-4 w-4" /> 정제 CSV 다운로드
        </button>
        <button
          disabled={disabled}
          onClick={copy}
          className={`${btn} border border-slate-300 hover:bg-slate-50`}
        >
          {copied ? (
            <Check className="h-4 w-4 text-emerald-600" />
          ) : (
            <Copy className="h-4 w-4" />
          )}{" "}
          SQL 복사
        </button>
        <button
          disabled={disabled}
          onClick={() =>
            download(`${rules.table}_upsert.sql`, sql, "text/plain")
          }
          className={`${btn} border border-slate-300 hover:bg-slate-50`}
        >
          <Database className="h-4 w-4" /> SQL 다운로드
        </button>
      </div>

      <textarea
        readOnly
        value={sql}
        className="mt-3 h-48 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs"
      />
    </div>
  );
}

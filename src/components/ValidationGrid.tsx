"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { Row, RowValidation, RuleSet } from "@/types";

const PAGE_SIZE = 50;

interface Props {
  rows: Row[];
  results: RowValidation[];
  rules: RuleSet;
  onChange: (rowIndex: number, key: string, value: string) => void;
}

export default function ValidationGrid({
  rows,
  results,
  rules,
  onChange,
}: Props) {
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const cur = Math.min(page, pageCount - 1); // 행 수가 줄어든 경우 보정
  const start = cur * PAGE_SIZE;
  const visible = rows.slice(start, start + PAGE_SIZE);

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
        <h2 className="font-semibold text-slate-800">검증 그리드</h2>
        <p className="text-xs text-slate-500">
          셀을 직접 수정하면 즉시 재검증됩니다. 붉은 셀에 마우스를 올리면 사유가
          표시됩니다.
        </p>
      </div>

      <div className="overflow-x-auto pb-24">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 text-left text-slate-600">
              <th className="w-14 px-3 py-2">행</th>
              {rules.columns.map((c) => (
                <th key={c.key} className="px-3 py-2">
                  {c.label}{" "}
                  <span className="text-xs font-normal text-slate-400">
                    ({c.key})
                  </span>
                </th>
              ))}
              <th className="w-24 px-3 py-2">상태</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row, k) => {
              const i = start + k; // 전체 기준 행 인덱스
              const res = results[i];
              const allMsgs = Object.values(res.errors)
                .flat()
                .map((e) => e.message)
                .join("\n");
              return (
                <tr key={i} className="border-t border-slate-100">
                  <td className="px-3 py-1 text-slate-400">{i + 1}</td>
                  {rules.columns.map((c) => {
                    const errs = res.errors[c.key];
                    return (
                      <td key={c.key} className="px-1 py-1">
                        <div className="group relative">
                          <input
                            value={row[c.key] ?? ""}
                            onChange={(e) => onChange(i, c.key, e.target.value)}
                            title={errs?.map((e) => e.message).join("\n")}
                            className={`w-full rounded border px-2 py-1 outline-none focus:ring-2 focus:ring-blue-300 ${
                              errs
                                ? "border-red-300 bg-red-50"
                                : "border-transparent hover:border-slate-200"
                            }`}
                          />
                          {errs && (
                            <div className="pointer-events-none absolute left-0 top-full z-20 mt-1 hidden w-64 space-y-1 rounded-md bg-slate-900 p-2 text-xs text-white shadow-lg group-focus-within:block group-hover:block">
                              {errs.map((e, n) => (
                                <p key={n}>• {e.message}</p>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                    );
                  })}
                  <td className="px-3 py-1" title={allMsgs}>
                    {res.ok ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600">
                        <CheckCircle2 className="h-4 w-4" /> 정상
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-red-600">
                        <AlertCircle className="h-4 w-4" /> 오류
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pageCount > 1 && (
        <div className="flex items-center justify-center gap-3 border-t border-slate-200 py-3 text-sm">
          <button
            disabled={cur === 0}
            onClick={() => setPage(cur - 1)}
            className="rounded border p-1 disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span>
            {cur + 1} / {pageCount}
          </span>
          <button
            disabled={cur >= pageCount - 1}
            onClick={() => setPage(cur + 1)}
            className="rounded border p-1 disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

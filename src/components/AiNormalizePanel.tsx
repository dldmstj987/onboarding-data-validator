"use client";

import { useState } from "react";
import { Check, Sparkles, X } from "lucide-react";
import type {
  NormalizeResponse,
  NormalizeTarget,
  Row,
  RowValidation,
  RuleSet,
} from "@/types";

interface Props {
  rows: Row[];
  results: RowValidation[];
  rules: RuleSet;
  onApply: (changes: { row: number; key: string; value: string }[]) => void;
}

const cellId = (s: { row: number; key: string }) => `${s.row}:${s.key}`;

export default function AiNormalizePanel({
  rows,
  results,
  rules,
  onApply,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<NormalizeResponse | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const labelOf = (key: string) =>
    rules.columns.find((c) => c.key === key)?.label ?? key;

  // 포맷 오류가 있는 셀만 보정 대상
  const targets: NormalizeTarget[] = results.flatMap((r, i) =>
    Object.entries(r.errors)
      .filter(([, errs]) => errs.some((e) => e.type === "format"))
      .map(([key]) => ({ row: i, key, value: rows[i][key] ?? "" }))
  );

  const run = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai-normalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cells: targets }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "보정 요청에 실패했습니다.");
      setData(json);
      setChecked(new Set((json as NormalizeResponse).suggestions.map(cellId)));
    } catch (e) {
      setData(null);
      setError(e instanceof Error ? e.message : "보정 요청에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const toggle = (id: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const apply = () => {
    if (!data) return;
    // 미리보기 이후 사용자가 직접 고친 셀은 건드리지 않음
    const changes = data.suggestions
      .filter(
        (s) => checked.has(cellId(s)) && rows[s.row]?.[s.key] === s.before
      )
      .map((s) => ({ row: s.row, key: s.key, value: s.after }));
    onApply(changes); // 적용되면 rows가 바뀌어 즉시 재검증됨
    setData(null);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold text-slate-800">AI 일괄 보정</h2>
          <p className="text-xs text-slate-500">
            포맷 오류 셀 {targets.length}건을 표준 포맷으로 변환합니다. 적용
            전에 보정 전/후를 확인하세요.
          </p>
        </div>
        <button
          disabled={loading || targets.length === 0}
          onClick={run}
          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Sparkles className="h-4 w-4" />{" "}
          {loading ? "보정 중..." : "AI 일괄 보정"}
        </button>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {data && (
        <div className="mt-4 space-y-3">
          <p className="text-xs text-slate-500">
            방식: {data.mode === "ai+rule" ? "규칙 + AI" : "규칙 기반"}
            {data.warning && (
              <span className="ml-2 text-amber-700">{data.warning}</span>
            )}
          </p>

          {data.suggestions.length === 0 ? (
            <p className="text-sm text-slate-600">
              자동으로 보정할 수 있는 항목이 없습니다.
            </p>
          ) : (
            <div className="max-h-72 overflow-auto rounded-lg border border-slate-200">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-slate-50 text-left text-slate-600">
                  <tr>
                    <th className="w-10 px-3 py-2" />
                    <th className="px-3 py-2">행</th>
                    <th className="px-3 py-2">컬럼</th>
                    <th className="px-3 py-2">보정 전</th>
                    <th className="px-3 py-2">보정 후</th>
                    <th className="px-3 py-2">방식</th>
                  </tr>
                </thead>
                <tbody>
                  {data.suggestions.map((s) => (
                    <tr key={cellId(s)} className="border-t border-slate-100">
                      <td className="px-3 py-1.5">
                        <input
                          type="checkbox"
                          checked={checked.has(cellId(s))}
                          onChange={() => toggle(cellId(s))}
                        />
                      </td>
                      <td className="px-3 py-1.5 text-slate-500">
                        {s.row + 1}
                      </td>
                      <td className="px-3 py-1.5">{labelOf(s.key)}</td>
                      <td className="px-3 py-1.5 text-red-600 line-through">
                        {s.before}
                      </td>
                      <td className="px-3 py-1.5 font-medium text-emerald-700">
                        {s.after}
                      </td>
                      <td className="px-3 py-1.5 text-xs text-slate-500">
                        {s.source === "ai" ? "AI" : "규칙"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {data.unresolved.length > 0 && (
            <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
              <p className="mb-1 font-medium">
                자동 보정 불가 {data.unresolved.length}건 (직접 수정 필요)
              </p>
              <ul className="space-y-0.5">
                {data.unresolved.slice(0, 10).map((u) => (
                  <li key={cellId(u)}>
                    {u.row + 1}행 · {labelOf(u.key)}: {u.value}
                  </li>
                ))}
                {data.unresolved.length > 10 && (
                  <li>… 외 {data.unresolved.length - 10}건</li>
                )}
              </ul>
            </div>
          )}

          <div className="flex gap-2">
            <button
              disabled={checked.size === 0}
              onClick={apply}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-40"
            >
              <Check className="h-4 w-4" /> 선택 {checked.size}건 적용
            </button>
            <button
              onClick={() => setData(null)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50"
            >
              <X className="h-4 w-4" /> 취소
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

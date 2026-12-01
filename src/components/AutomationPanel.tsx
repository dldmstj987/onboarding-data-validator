"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Send, XCircle } from "lucide-react";
import type { Row, RuleSet, SyncResult } from "@/types";
import { buildPayload } from "@/lib/payload";

const MODE_LABEL = {
  simulation: "시뮬레이션",
  live: "실전송",
  error: "요청 오류",
} as const;

export default function AutomationPanel({
  validRows,
  rules,
  source,
}: {
  validRows: Row[];
  rules: RuleSet;
  source: string;
}) {
  const [logs, setLogs] = useState<SyncResult[]>([]);
  const [sending, setSending] = useState(false);

  // 미리보기: 앞 3행만 표시 (batchId, sentAt은 전송 시 서버에서 생성)
  const previewJson = useMemo(() => {
    const p = buildPayload(validRows, rules, source);
    const shown = { ...p, rows: p.rows.slice(0, 3) };
    const extra =
      p.rows.length > 3 ? { "…": `외 ${p.rows.length - 3}행 생략` } : {};
    return JSON.stringify({ ...shown, ...extra }, null, 2);
  }, [validRows, rules, source]);

  const send = async () => {
    setSending(true);
    try {
      const res = await fetch("/api/sync-automation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: validRows, source }),
      });
      const data: SyncResult = await res.json();
      setLogs((prev) => [data, ...prev].slice(0, 20));
    } catch {
      setLogs((prev) => [
        {
          ok: false,
          mode: "error",
          message: "서버에 연결하지 못했습니다.",
          rowCount: validRows.length,
          time: new Date().toISOString(),
        },
        ...prev,
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold text-slate-800">
            자동화 파이프라인 전송
          </h2>
          <p className="text-xs text-slate-500">
            정상 행 {validRows.length.toLocaleString()}건을 JSON으로 전송합니다.
            서버에 WEBHOOK_URL이 없으면 시뮬레이션 모드로 동작합니다.
          </p>
        </div>
        <button
          disabled={sending || validRows.length === 0}
          onClick={send}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send className="h-4 w-4" />{" "}
          {sending ? "전송 중..." : "자동화 파이프라인 전송"}
        </button>
      </div>

      <p className="mt-4 text-xs font-medium text-slate-600">
        요청 페이로드 미리보기 (POST, application/json)
      </p>
      <pre className="mt-1 max-h-64 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
        {previewJson}
      </pre>

      <p className="mt-4 text-xs font-medium text-slate-600">전송 결과 로그</p>
      {logs.length === 0 ? (
        <p className="mt-1 text-sm text-slate-400">
          아직 전송 기록이 없습니다.
        </p>
      ) : (
        <ul className="mt-1 space-y-1.5">
          {logs.map((l, i) => (
            <li
              key={i}
              className={`flex items-start gap-2 rounded-lg p-2 text-sm ${
                l.ok ? "bg-emerald-50" : "bg-red-50"
              }`}
            >
              {l.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              )}
              <div>
                <p className="text-xs text-slate-500">
                  {new Date(l.time).toLocaleTimeString("ko-KR")} ·{" "}
                  {MODE_LABEL[l.mode]} · {l.ok ? "성공" : "실패"}
                  {l.httpStatus ? ` · HTTP ${l.httpStatus}` : ""} · {l.rowCount}
                  행
                </p>
                <p className="break-all text-slate-800">{l.message}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

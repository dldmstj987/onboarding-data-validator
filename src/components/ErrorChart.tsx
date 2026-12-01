"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ValidationSummary } from "@/types";

export default function ErrorChart({
  summary,
}: {
  summary: ValidationSummary;
}) {
  const data = [
    { name: "필수값 누락", value: summary.byType.required, color: "#f59e0b" },
    { name: "중복 데이터", value: summary.byType.duplicate, color: "#8b5cf6" },
    { name: "포맷 오류", value: summary.byType.format, color: "#ef4444" },
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="mb-1 font-semibold text-slate-800">오류 유형별 현황</h2>
      <p className="mb-3 text-xs text-slate-500">
        해당 유형 오류가 있는 행 수 기준 (한 행에 여러 유형이 있으면 각각 집계)
      </p>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <Tooltip formatter={(v) => [`${v}행`, "오류"]} />
            <Bar dataKey="value" radius={[6, 6, 0, 0]}>
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

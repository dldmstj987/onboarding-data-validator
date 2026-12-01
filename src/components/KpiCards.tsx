import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  Percent,
} from "lucide-react";
import type { ValidationSummary } from "@/types";

export default function KpiCards({ summary }: { summary: ValidationSummary }) {
  const cards = [
    {
      label: "전체 행 수",
      value: summary.total.toLocaleString(),
      icon: FileSpreadsheet,
      color: "text-slate-700 bg-slate-100",
    },
    {
      label: "정상 건수",
      value: summary.valid.toLocaleString(),
      icon: CheckCircle2,
      color: "text-emerald-700 bg-emerald-100",
    },
    {
      label: "오류 건수",
      value: summary.invalid.toLocaleString(),
      icon: AlertTriangle,
      color: "text-red-700 bg-red-100",
    },
    {
      label: "통과율",
      value: `${summary.passRate}%`,
      icon: Percent,
      color: "text-blue-700 bg-blue-100",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, color }) => (
        <div
          key={label}
          className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className={`rounded-lg p-3 ${color}`}>
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-2xl font-bold text-slate-900">{value}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

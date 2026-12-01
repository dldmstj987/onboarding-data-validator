"use client";

import { useRef, useState } from "react";
import { Download, FlaskConical, ShieldCheck, UploadCloud } from "lucide-react";

interface Props {
  onFile: (file: File) => void;
  onSample: (kind: "normal" | "error") => void;
}

export default function FileUploader({ onFile, onSample }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const pick = (file?: File) => {
    if (!file) return;
    if (!/\.(xlsx|csv)$/i.test(file.name)) {
      alert(".xlsx 또는 .csv 파일만 업로드할 수 있습니다.");
      return;
    }
    onFile(file);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pick(e.dataTransfer.files[0]);
        }}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed p-8 text-center transition ${
          dragging
            ? "border-blue-500 bg-blue-50"
            : "border-slate-300 hover:bg-slate-50"
        }`}
      >
        <UploadCloud className="h-8 w-8 text-slate-400" />
        <p className="text-sm font-medium text-slate-700">
          파일을 끌어다 놓거나 클릭해서 선택하세요
        </p>
        <p className="text-xs text-slate-500">.xlsx, .csv 지원</p>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.csv"
          className="hidden"
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          onClick={() => onSample("normal")}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100"
        >
          <ShieldCheck className="h-4 w-4" /> 정상 샘플 데이터
        </button>
        <button
          onClick={() => onSample("error")}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
        >
          <FlaskConical className="h-4 w-4" /> 오류 포함 샘플 데이터
        </button>
      </div>

      <div className="mt-2">
        <a
          href="/samples/validator_test_data.xlsx"
          download
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-4 w-4" /> 테스트 엑셀 다운로드
        </a>
      </div>
    </div>
  );
}

import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import rulesJson from "@/config/validationRules.json";
import type { Row, RuleSet, SyncResult } from "@/types";
import { validateRows } from "@/lib/validator";
import { buildPayload } from "@/lib/payload";

const rules = rulesJson as RuleSet;
const MAX_ROWS = 5000;

const result = (r: Omit<SyncResult, "time">, status = 200) =>
  NextResponse.json(
    { ...r, time: new Date().toISOString() } satisfies SyncResult,
    { status }
  );

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const rows: Row[] = Array.isArray(body?.rows) ? body.rows : [];
  const source =
    typeof body?.source === "string" ? body.source.slice(0, 200) : "";

  if (rows.length > MAX_ROWS) {
    return result(
      {
        ok: false,
        mode: "error",
        message: `한 번에 ${MAX_ROWS}행까지 전송할 수 있습니다.`,
        rowCount: 0,
      },
      413
    );
  }

  // 클라이언트 값을 신뢰하지 않고 서버에서 다시 검증 → 정상 행만 전송
  const { results } = validateRows(rows, rules);
  const validRows = rows.filter((_, i) => results[i].ok);
  if (validRows.length === 0) {
    return result(
      {
        ok: false,
        mode: "error",
        message: "전송할 정상 행이 없습니다.",
        rowCount: 0,
      },
      400
    );
  }

  const payload = buildPayload(validRows, rules, source, {
    batchId: randomUUID(), // 수신 측 중복 방지용
    sentAt: new Date().toISOString(),
  });

  // 웹훅 URL은 서버 환경변수로만 받음 (클라이언트 입력 불가)
  const url = process.env.WEBHOOK_URL;
  if (!url) {
    return result({
      ok: true,
      mode: "simulation",
      httpStatus: 200,
      message: `시뮬레이션: WEBHOOK_URL이 없어 실제 전송 없이 ${validRows.length}행 페이로드만 생성했습니다. (batchId ${payload.batchId})`,
      rowCount: validRows.length,
    });
  }

  try {
    const secret = process.env.WEBHOOK_SECRET;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(secret ? { "x-webhook-secret": secret } : {}),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    });
    const text = (await res.text()).slice(0, 300);
    return result(
      {
        ok: res.ok,
        mode: "live",
        httpStatus: res.status,
        message: res.ok
          ? `전송 성공: ${validRows.length}행 (batchId ${payload.batchId})`
          : `전송 실패: HTTP ${res.status} ${text}`,
        rowCount: validRows.length,
      },
      res.ok ? 200 : 502
    );
  } catch (e) {
    return result(
      {
        ok: false,
        mode: "live",
        message: `전송 실패: ${
          e instanceof Error ? e.message : "알 수 없는 오류"
        }`,
        rowCount: validRows.length,
      },
      502
    );
  }
}

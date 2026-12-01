도입처 기초 데이터 검증기 (Onboarding Data Validator)

신규 도입처(학교·기관·거래처)에서 받은 엑셀/CSV 기초 데이터를 업로드하면 자동으로 검증하고, AI 일괄 보정을 거쳐 정제 CSV, MySQL INSERT/UPDATE SQL, 웹훅 전송까지 처리하는 웹앱입니다.

배포 주소: https://onboarding-data-validator.vercel.app/
샘플 데이터: 화면의 정상 샘플 데이터, 오류 포함 샘플 데이터 버튼, 또는 테스트 엑셀 다운로드로 받은 파일을 업로드해 바로 체험할 수 있습니다.
왜 만들었나

도입처마다 엑셀 양식이 달라 전화번호, 날짜, 기관코드 표기가 통일되지 않고, 눈으로 확인하면 누락과 중복을 놓치기 쉽습니다. 검증되지 않은 데이터가 그대로 DB에 들어가면 나중에 바로잡는 비용이 커지므로, 업로드 즉시 검증·보정하고 DB 반영용 결과물까지 만들어 주는 도구로 설계했습니다.

주요 기능
기능 설명
요약 대시보드 전체 행 수, 정상·오류 건수, 통과율 KPI 카드와 오류 유형별(필수값 누락·중복·포맷 오류) 차트
업로드 .xlsx, .csv 드래그 앤 드롭·파일 선택, 샘플 데이터 원클릭 로드, 테스트 엑셀 다운로드
규칙 기반 검증 필수값, 중복(행 번호 안내), 포맷(연락처·등록일·기관코드) 검사
검증 그리드 오류 셀을 붉게 표시하고 마우스 오버 시 사유 안내, 셀을 직접 수정하면 즉시 재검증
AI 일괄 보정 포맷 오류를 표준 포맷으로 변환, 보정 전/후를 미리 비교한 뒤 선택 적용
내보내기 정상 행만 정제 CSV 다운로드, INSERT ... ON DUPLICATE KEY UPDATE SQL 생성·복사·다운로드
자동화 파이프라인 전송 정상 행을 JSON으로 Google Sheets·n8n·Make 웹훅에 전송, 페이로드 미리보기와 결과 로그 제공
검증 규칙
구분 대상 규칙
필수값 org_code, user_name, phone, reg_date 공백이면 오류
중복 org_code + user_name + phone 조합 같은 조합이 여러 행이면 오류 (겹치는 행 번호 표시)
포맷 phone 010-XXXX-XXXX
포맷 reg_date YYYY-MM-DD (존재하지 않는 날짜도 오류)
포맷 org_code 영문 대문자+숫자 6자리 (예: SCH001)
규칙은 JSON으로 분리되어 있습니다

모든 규칙은 src/config/validationRules.json에서 정의합니다. 검증·파싱·보정·내보내기 코드에는 컬럼명이 들어 있지 않아서, 이 파일의 컬럼, 정규식, 중복 키, SQL 충돌 키를 바꾸면 상품·발주·송장 같은 다른 도메인에도 같은 화면과 엔진을 그대로 쓸 수 있습니다.

json
{
"key": "phone",
"label": "연락처",
"required": true,
"pattern": "^010-\\d{4}-\\d{4}$",
"formatMessage": "010-XXXX-XXXX 형식이어야 합니다.",
"normalize": "phone"
}
업로드 파일의 헤더는 key(영문)와 label(한글) 모두 인식합니다.
normalize는 phone, date, upper 중 하나로, AI 일괄 보정에서 쓰는 변환 방식을 지정합니다.
AI 일괄 보정

포맷 오류 셀만 대상으로 아래 순서로 처리합니다.

규칙 보정: 전화번호(하이픈 누락·공백·+82·앞자리 0 누락), 날짜(2026.12.01, 20261201, 2026/12/1), 기관코드(소문자·공백)를 JSON의 normalize 방식으로 먼저 변환합니다.
AI 보정: 규칙으로 풀지 못한 셀만 Claude API에 요청합니다. (ANTHROPIC_API_KEY가 있을 때만)
재검증: AI가 제안한 값도 컬럼 규칙을 통과해야 후보로 인정합니다.
미리보기 후 적용: 보정 전/후를 확인하고 선택한 항목만 적용하면 즉시 재검증됩니다.

API 키가 없으면 규칙 기반 보정만 동작합니다. AI에는 오류 셀의 값만 전달하며 이름 등 다른 컬럼은 보내지 않습니다.

자동화 파이프라인 전송

POST /api/sync-automation은 서버에서 행을 다시 검증한 뒤 정상 행만 웹훅 URL로 전송합니다.

json
{
"event": "data_validation.completed",
"batchId": "…",
"sentAt": "2026-12-01T14:00:00.000Z",
"domain": "school_members",
"table": "school_members",
"source": "validator_test_data.xlsx",
"rowCount": 16,
"columns": ["org_code", "user_name", "phone", "reg_date"],
"rows": [ { "org_code": "SCH001", "user_name": "김민준", "phone": "010-1234-5678", "reg_date": "2026-12-01" } ]
}
WEBHOOK_URL이 없으면 시뮬레이션 모드로 동작해 실제 전송 없이 페이로드 미리보기와 결과 로그만 보여 줍니다.
웹훅 주소는 서버 환경변수로만 받습니다. (클라이언트 입력 불가)
batchId로 수신 측(n8n·Make 등)에서 중복 수신을 걸러낼 수 있습니다.
MySQL SQL 내보내기 예시
sql
INSERT INTO `school_members` (`org_code`, `user_name`, `phone`, `reg_date`)
VALUES
('SCH001', '김민준', '010-1234-5678', '2026-12-01')
ON DUPLICATE KEY UPDATE
`reg_date` = VALUES(`reg_date`);

사전 조건: 대상 테이블에 UNIQUE KEY (org_code, user_name, phone)이 있어야 합니다. 500행 단위로 분할해서 생성합니다.

기술 스택
Next.js (App Router), TypeScript, Tailwind CSS
SheetJS(xlsx): 엑셀·CSV 파싱 (EUC-KR CSV 대응)
Recharts: 오류 유형 차트
lucide-react: 아이콘
Vercel 배포
폴더 구조
src/
├─ app/
│ ├─ page.tsx
│ └─ api/
│ ├─ ai-normalize/route.ts
│ └─ sync-automation/route.ts
├─ components/ KpiCards · ErrorChart · FileUploader · ValidationGrid
│ ExportPanel · AiNormalizePanel · AutomationPanel
├─ lib/ validator · parser · normalizer · exporter · payload · sampleData
├─ config/ validationRules.json
└─ types/ index.ts
public/samples/ validator_test_data.xlsx
실행 방법

Node.js 20 이상이 필요합니다.

bash
npm install
npm run dev

http://localhost:3000 에서 확인할 수 있습니다.

환경변수 (선택)

프로젝트 루트에 .env.local을 만들어 필요한 값만 넣습니다. 없어도 앱은 동작합니다.

ANTHROPIC_API_KEY= # 없으면 규칙 기반 보정만 수행
ANTHROPIC_MODEL= # 기본값 claude-sonnet-5-5
WEBHOOK_URL= # 없으면 시뮬레이션 모드
WEBHOOK_SECRET= # 있으면 x-webhook-secret 헤더로 전송
테스트 데이터

public/samples/validator_test_data.xlsx(28행)로 모든 기능을 확인할 수 있습니다. 가상의 데이터입니다.

행 내용
1~8 정상 (1행은 28행과 중복)
9~17 포맷 오류, AI 일괄 보정으로 해결 가능
18~21 포맷 오류, 보정 불가
22~25 필수값 누락
26~28 중복

업로드 직후 정상 7건, AI 일괄 보정 적용 후 정상 16건(통과율 25% → 57.1%)이 나옵니다.

한계와 향후 계획
API 라우트에 인증과 호출 제한이 없습니다. 공개 배포 환경에서는 ANTHROPIC_API_KEY를 설정하지 않은 상태로 운영합니다.
파일은 브라우저에서 처리되며 서버에 저장하지 않습니다. 대용량 파일은 처리가 느려질 수 있어 Web Worker 적용을 고려하고 있습니다.
개선 아이디어: DB에 이미 있는 데이터와의 중복 검사, 오류 행 리포트 CSV, Google Sheets 수신용 Apps Script 예시

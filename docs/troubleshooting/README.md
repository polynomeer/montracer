# 문제 해결 기록 (Problem-Solving Records)

구현·운영 중에 만난 **비자명한 문제**와 그 해결을 기록한다. 커밋 메시지는 "무엇을 고쳤나"를 남기고, 이 기록은 "왜 생겼고, 어떻게 찾았고, 무엇이 재발을 막나"를 남긴다. 같은 함정을 다시 밟지 않고, 설계 가정이 틀렸을 때 ADR을 다시 열 근거로 쓴다.

## 언제 쓰나

다음 중 하나라도 해당하면 **수정 PR에 함께** 쓴다.

- 데이터 유실·중복·오염, tenant 경계, PII, ACK 의미에 닿는 버그(계약 위반 가능성)
- 원인을 찾는 데 30분 이상 걸렸거나, 증상과 원인이 떨어져 있었던 문제
- 테스트·CI·로컬 환경에서 다시 날 수 있는 함정(flaky, 포트 충돌, 자원 부족)
- 리뷰(spec-reviewer 포함)가 찾은 P0·P1 결함
- 작업 절차의 실수(잘못된 커밋 혼입 등)로 생긴 문제

오타, lint 지적, 바로 보이는 단순 버그는 커밋 메시지로 충분하다.

## 작성 규칙

- 파일명은 `PS-NNNN-kebab-case.md`이고, [template.md](template.md)를 복사해 쓴다.
- 고객 데이터, secret, 실제 payload는 넣지 않는다. 재현에는 fixture와 합성 값만 쓴다.
- **재발 방지**에는 시험(파일:함수), 경보, 검사 스크립트처럼 실제로 막는 장치를 적는다. "주의한다"는 재발 방지가 아니다.
- 설계 결정이 바뀌었으면 해당 ADR을 개정하고 서로 링크한다.

## 목록

| ID | 제목 | 영역 | 영향 | 수정 커밋 | 관련 |
|---|---|---|---|---|---|
| [PS-0001](PS-0001-offset-reuse-silent-loss.md) | Kafka offset 재사용 시 ClickHouse insert dedup이 새 데이터를 조용히 버림 | pipeline | 데이터 유실 (P0) | `0b3307a` | ADR 0021 |
| [PS-0002](PS-0002-maxbytes-400-vs-413.md) | 본문 한도 초과가 413이 아니라 400으로 분류됨 | ingress | client의 데이터 폐기 | `13ef63f` | ADR 0017, 0020 |
| [PS-0003](PS-0003-ops-metrics-double-count-and-stall.md) | crash 뒤 운영 지표 이중 계수, 정체를 감지하지 못하는 경보 | 운영 지표 | 경보 오탐·미탐 | `ab8d6da`, `bcb653c` | ADR 0023, RB01 |
| [PS-0004](PS-0004-local-stack-ports-memory.md) | 로컬 stack의 port 충돌·다른 프로젝트 Kafka 오접속·OOM kill | 로컬 환경 | 개발 중단, 오접속 위험 | `23d8364`, `5176e30`, `52825a7` | ADR 0020 |
| [PS-0005](PS-0005-integration-test-shared-state.md) | 공유 topic·tenant별 watermark 때문에 통합 테스트가 불안정함 | 테스트 | flaky CI | `5da123c`, `adbd02a` | ADR 0026 |
| [PS-0006](PS-0006-wip-leaked-into-commit.md) | 다른 작업의 미커밋 변경이 커밋에 섞임 | 작업 절차 | 문서 오기 | `8041941` | — |
| [PS-0007](PS-0007-hidden-text-widens-mobile-page.md) | 표 안의 screen reader용 숨김 글이 375px 화면을 가로로 늘림 | web | 사용성 (P2) | #45 | ADR 0048 |
| [PS-0008](PS-0008-debounced-input-reverted.md) | debounce로 URL에 반영한 뒤 입력 중이던 글자가 되돌려짐 | web | 사용성·flaky 시험 (P2) | #45 | ADR 0043·0045·0047 |
| [PS-0009](PS-0009-service-detail-failure-as-empty.md) | S02 서비스 상세가 조회 실패를 "받은 metric 없음"·빈 표로 보임 | web | 상태 표현(계약 6) | `049c1d2`, `5af9d82` | ADR 0042, 0048 |
| [PS-0010](PS-0010-backfill-empty-under-force-rls.md) | migration backfill이 FORCE RLS 표에서 오류 없이 0행을 옮김(superuser 시험에서는 정상) | controldb | 가용성 — 기존 monitor 미평가 (P1) | #48 | ADR 0016, 0051 |
| [PS-0011](PS-0011-fixed-fixture-time-expired.md) | 고정 날짜 fixture가 보존 기간(7일)을 지나 통합 시험이 저장 즉시 만료(0행) | CI·시험 | 개발 생산성 (P2) | #50 | D04 §04, ADR 0018 |
| [PS-0012](PS-0012-debounce-stale-filter-reverts.md) | 조건 입력 debounce가 기다리는 사이 바꾼 다른 조건(심각도 등)을 되돌림 | web | 사용성·flaky 시험 (P2) | #53 | PS-0008, ADR 0043·0045·0047 |
| [PS-0013](PS-0013-dashboard-layout-unbounded-validation.md) | dashboard 검증이 배치 수 상한 없이 겹침을 O(n²)로 세어 큰 본문 하나로 메모리를 쓸 수 있었음 | control-api | 가용성 (P1, 리뷰) | ADR 0057 PR | ADR 0057, D02 §14·§15 |
| [PS-0014](PS-0014-ui-fixtures-diverged-from-api.md) | 화면 시험 fixture가 실제 API 응답과 달라도 시험이 통과함(원천 연결 때 83개 실패) | web·API | 정확성·개발 생산성 (P2) | #58 | ADR 0059 |
| [PS-0015](PS-0015-clickhouse-grant-check-constant-folding.md) | 권한 검사 query(`count() … WHERE 0 AND col`)가 상수 접기로 열 권한을 보지 않아 좁은 계정을 권한 과다로 거부. Map 원소 접근은 열 GRANT로 안 됨(부분 열 최적화를 끔) | CI·servicemap | 가용성 (P2) | #63 | ADR 0062 |
| [PS-0016](PS-0016-ui-return-to-and-keyboard-role-change.md) | 로그인 화면 "하던 화면으로" 링크가 `/\evil`·tab으로 다른 사이트로 갈 수 있었고, 키보드 화살표 한 번에 멤버 역할(Tenant Admin 부여 포함)이 바뀌었다 | web | 피싱·권한 오부여 (P1, 배포 전) | #70 | ADR 0068 |
| [PS-0017](PS-0017-closed-tenant-keys-and-token-prefix.md) | 정지·폐쇄된 조직의 ingest·api key가 계속 인증됨(session만 막힘), 초대 token 접두어가 ingest key(`mti_`)와 같음 | controldb·authz·control-api | tenant 경계 (P1, 배포 전) | #71 | ADR 0069 |
| [PS-0018](PS-0018-clickhouse-type-and-error-text-assumptions.md) | 집계 SQL이 결과 타입(`toUInt32 * 7` → UInt64)과 group 상한 오류 문구(설정 이름 없음)를 추정 — 심각도 히스토그램 scan 실패, 값 많은 facet을 예산 초과로 안내. 단위 fixture도 지어낸 문구 | telemetrystore | 표시 의미 (P1, 배포 전) | 집계 백엔드 PR | ADR 0074 |
| [PS-0019](PS-0019-deployment-screen-state-gaps.md) | S02 배포 화면: 실패·로딩이 "0개"로 보임, 첫 page 실패의 다시 시도가 동작 안 함, 보존 밖 안내가 닿지 않는 코드, 90일 넘은 배포의 전후 보기가 계측 문제로 안내, 표시선 클릭 없음 | web | 표시 의미 (P1, 배포 전) | 배포 화면 PR | ADR 0076 |
| [PS-0020](PS-0020-repeated-window-evaluation-values.md) | monitor 평가 값 시계열: 같은 window의 반복을 monitor 단위로 버려 늦게 나타난 group이 경보를 낸 값이 빠짐, 버린 평가가 "평가 없음" 공백으로 보임 | alert-worker·control-api | 표시 의미 (P1, 병합 전) | ADR 0077 백엔드 PR | ADR 0077, 0050 |

리뷰가 찾아 같은 PR에서 고친 결함(`4ceb222` metric 상충 값 계수, `91a8b69`·`cbeb2e8` 제어 DB 권한 최소화, `c18814f` CI 정규식 오탐)은 해당 ADR과 커밋 메시지에 기록되어 있다.

# 시스템 아키텍처 (구현 기준)

이 문서는 **지금 코드에 구현된** 시스템의 구조를 한 장으로 보여 준다. 목표 설계와 범위의 권위는 [D02](../specs/D02-system-data-api.md)이고, 각 결정의 이유는 ADR에 있다. 여기서는 둘을 잇는 지도와 실제 경계·실패 동작을 정리한다.

- 기준: 2026-10-14 (ADR 0058까지 반영), M0 1차 구현 범위
- 갱신 규칙: 구성 요소, 데이터 흐름, 저장소·계정, 신뢰 경계, 실패 동작이 바뀌는 PR은 이 문서를 같은 PR에서 고친다 ([문서화 규칙](../README.md#문서화-규칙)).

## 1. 구성 요소와 데이터 흐름

```mermaid
flowchart LR
  subgraph Client["고객 환경"]
    SDK["OTel SDK / Collector"]
    APIc["API client"]
  end

  subgraph Ingress["cmd/ingress"]
    I1["인증(API key)"] --> I2["decode·한도<br/>(ADR 0017)"] --> I3["속성 검증·tenant 주입"] --> I4["PII 제거<br/>(ADR 0019)"] --> I5["quota·cardinality<br/>(ADR 0024·0029·0030)"] --> I6["record 단위 envelope<br/>(ADR 0020)"]
  end

  subgraph Kafka["Kafka (RF3, min.insync 2)"]
    T["telemetry.{traces,logs,metrics}.raw.v1"]
  end

  subgraph Worker["cmd/worker"]
    W1["ingest 역할<br/>정규화·dedup·sink (ADR 0021)"]
    W2["rollup 역할 — cluster에 1개<br/>metric 1분·1시간 window (ADR 0025·0026·0028)"]
    W3["servicemap 역할 — cluster에 1개<br/>span 쌍 → 서비스 edge 1분 (ADR 0062)"]
  end

  subgraph CH["ClickHouse"]
    R["spans_local · logs_local · metric_points<br/>trace_lookup · ingest_quarantine"]
    M1["metric_1m · metric_1h"]
    E1["service_edges_1m"]
  end

  subgraph PG["PostgreSQL (RLS)"]
    K["tenants · memberships · api_keys<br/>audit_events · outbox · services<br/>metric_series · metric_label_values<br/>monitors · monitor_revisions · idempotency_keys<br/>deployments<br/>monitor_schedule · monitor_evaluations · alert_instances<br/>notification_policies · notification_deliveries<br/>dashboards"]
  end

  subgraph Query["cmd/query-api"]
    Q1["GET /api/v1/traces/{id}<br/>(ADR 0022)"]
    Q2["POST /api/v1/query/metrics<br/>(ADR 0027)<br/>GET /api/v1/metrics·/metrics/labels<br/>(ADR 0046)"]
    Q3["POST /api/v1/query·/query/logs<br/>(ADR 0037)"]
    Q4["POST /api/v1/service-map/query<br/>(ADR 0062)"]
  end

  subgraph Control["cmd/control-api"]
    C1["GET /api/v1/audit-events<br/>(ADR 0034)"]
    C2["/api/v1/monitors · /monitors/validate · /monitors/{id}/groups·timeline<br/>(ADR 0049, dry-run 0052, 상태 0054)"]
    C3["/api/v1/notification-policies · test · rotate-secret<br/>(ADR 0053, 0055)"]
    C4["/api/v1/dashboards<br/>(ADR 0057)"]
    C5["/api/v1/deployments<br/>(ADR 0076)"]
  end

  subgraph Alert["cmd/alert-worker"]
    A1["할 일 찾기(schedule만) → slot lease<br/>→ 평가(ADR 0050) → 상태·기록·outbox·알림<br/>(ADR 0051·0053)"]
    A2["알림 전송 루프: lease → secret 풀기<br/>→ HMAC 서명 webhook(SSRF 검사)<br/>재알림·시험·교체 겹침 서명 (ADR 0053, 0055)"]
  end
  Hook["고객 webhook receiver (HTTPS)"]

  Admin["cmd/montracer-admin<br/>break-glass (ADR 0033)"] -. "key 조회·폐기 + 감사" .-> K
  APIc --> C1
  APIc --> C2
  APIc --> C3
  C3 -- "policy·암호화 secret·감사·outbox" --> K
  C4 -- "정의·revision·감사·outbox<br/>(한 트랜잭션)" --> K
  C5 -- "배포 행·감사·outbox<br/>(한 트랜잭션)" --> K
  C1 -. "key 조회, 감사 읽기" .-> K
  C2 -- "정의·revision·감사·outbox·평가 일정<br/>(한 트랜잭션)" --> K
  C2 -. "validate dry-run: 요청자 principal, 1분 bucket 24시간" .-> M1
  A1 -- "lease·상태·평가 기록·alert.state_changed outbox<br/>(tenant 트랜잭션)" --> K
  A1 -- "tenant system principal(읽기)" --> M1
  A2 -. "보낼 알림·policy(tenant 트랜잭션)" .-> K
  A2 -- "서명 webhook, at-least-once" --> Hook
  Probe["cmd/platform-probe<br/>(ADR 0031)"] -- "probe tenant, 1분" --> I1 & Q1
  SDK -- "OTLP/HTTP·gRPC" --> I1
  I1 -. "key 조회" .-> K
  I5 -. "series·label 등록" .-> K
  I6 -. "ACK 뒤 서비스 catalog 등록 (ADR 0038)" .-> K
  I6 -- "acks=all 후 ACK (ADR 0002)" --> T
  T --> W1 --> R
  R --> W2 --> M1
  R -- "span 짝 컬럼만" --> W3 --> E1
  APIc --> Q1 & Q2 & Q3
  Q1 & Q2 & Q3 -. "key 조회" .-> K
  Q1 --> R
  Q3 --> R
  Q2 --> M1
  APIc --> Q4
  Q4 --> E1
  Q4 -. "catalog 이름·권한 범위" .-> K
```

| 구성 요소 | 책임 | 쓰기 소유 데이터 | 구현 | 상세 |
|---|---|---|---|---|
| ingress | OTLP/HTTP·OTLP/gRPC 수신(같은 처리 core, ADR 0036), 서비스 catalog 등록(ADR 0038), 인증부터 Kafka append, ACK까지. tenant quota와 metric cardinality 한도 | Kafka 수집 topic, metric series·label 값 등록부(제어 DB) | `cmd/ingress` → `internal/ingest`, `internal/telemetry/{otlp,redact,envelope}`, `internal/quota` | [README](../../cmd/ingress/README.md) |
| worker (ingest) | Kafka 소비, 정규화(resource 속성 4개를 열로 승격, ADR 0075), (tenant, event_id) dedup, ClickHouse 동기 insert, offset commit. 원본 표 열이 없으면 기동 거부 | 신호 원본, `ingest_quarantine`, consumer offset | `cmd/worker` → `internal/pipeline` | [README](../../cmd/worker/README.md) |
| worker (rollup) | 원본 metric을 1분·1시간 window로 각각 원본에서 재계산 | `metric_1m`(90일), `metric_1h`(395일) | `internal/rollup`, `internal/metricagg` | ADR 0025·0026·0028 |
| worker (servicemap) | span 쌍(client→server, fallback server, producer→consumer)을 1분 window의 서비스 edge로 집계. 짝 없는 상대는 DB·queue·peer·등록 domain으로 묶음. window마다 같은 revision으로 통째로 교체 | `service_edges_1m`(30일) | `internal/servicemap`(watermark는 `rollup.Planner`) | ADR 0062 |
| query-api | trace 단건 조회, metric 조회, log·trace 검색(query planner, ADR 0037·0043; service.name·environment 범위는 catalog로, ADR 0039), 서비스 목록·단건(catalog, ADR 0038·0042), service map(edge 합계 + catalog 이름·권한 거르기, ADR 0062), trace·log 집계(총 수·facet·히스토그램 — 요약·dedup 한 번 + 조건부 집계, 속성 facet만 따로, tenant slot 하나·순차, ADR 0074) | 없음 | `cmd/query-api` → `internal/query` → `internal/queryplan`·`internal/telemetrystore` | [README](../../cmd/query-api/README.md) |
| control-api | 관리 API. 배포 이벤트 기록·조회(`deployments`, ADR 0076). 사람 로그인(OIDC + PKCE, 서버 저장 browser session, 조직 전환, ADR 0064), MFA step-up(IdP 재인증, 15분, ADR 0066), 멤버·초대(역할 변경·제거·한 번 쓰는 7일 초대 링크·초대 수락 로그인, ADR 0067), API key 발급·목록·폐기(원문 1회, 수명 1–365일, 교체 겹침 ≤24h, ADR 0069). 감사 조회(범주 권한, 서명 cursor, 운영자 신원 비공개), monitor 정의(validate·CRUD, Idempotency-Key, If-Match, ADR 0049), validate의 24시간 dry-run(요청자 권한으로 `metric_1m`을 다시 평가, ClickHouse query 계정은 선택, ADR 0052), notification policy(쓰기 Tenant Admin, 서명 secret 1회 표시·암호화 저장, ADR 0053), policy 시험 전송·secret 교체(겹침 최대 24시간, ADR 0055; Idempotency-Key 필수, ADR 0060), monitor 상태·group·timeline 조회(ADR 0054), dashboard 정의 CRUD(24열 배치·최대 50 위젯·변수, If-Match, ADR 0057). 서비스 상태(`GET /api/v1/service-health`, ADR 0073): monitor 정의에서 서비스 연결을 도출해 `monitors`·`alert_instances`·`monitor_schedule`을 한 트랜잭션(5초 상한, monitor 1,000·group 묶음 20,000에서 자르고 partial 표시)으로 읽어 합친다 | user_sessions(token hash, 만료·폐기). memberships·member_invitations(token hash, 7일·한 번). monitors·monitor_revisions·idempotency_keys(정의·revision 이력·감사·outbox 한 트랜잭션)·`deployments`. 정의 변경은 같은 트랜잭션에서 평가 일정을 바꾸고 경보 상태를 끝낸다(ADR 0051) | `cmd/control-api` → `internal/controlapi` → `internal/controldb`, `internal/apicursor`, `internal/alerting`·`internal/telemetrystore`(dry-run) | [README](../../cmd/control-api/README.md) |
| alert-worker | 알림 전송 루프(webhook, HMAC, SSRF 검사, backoff 24시간, ADR 0053; 재알림 30분×3·시험 전송·교체 겹침 서명·화면 deep link, ADR 0055). monitor 주기 평가: 할 일 찾기(schedule만 tenant 가로 조회), slot lease·한 번 평가, tenant별 읽기 전용 system principal로 metric 조회, 상태 머신(ADR 0050), 전이 outbox 평가 기록에 평가마다 대표 값·요청 수(또는 값이 없던 사유)를 남기고, 열이 없으면 기동을 거부한다(ADR 0077). | monitor_schedule(lease·last_slot)·monitor_evaluations(7일)·alert_instances, outbox `alert.state_changed`, notification_deliveries(상태·시도, 30일) | `cmd/alert-worker` → `internal/alertworker` → `internal/alerting`·`internal/controldb`·`internal/telemetrystore` | [README](../../cmd/alert-worker/README.md), ADR 0051 |
| montracer-admin | 운영자 break-glass: tenant key 조회·즉시 폐기, 모든 시도를 대상 tenant 감사에 | `api_keys.revoked_at`, 감사·outbox(제어 DB) | `cmd/montracer-admin` → `internal/controldb` | [README](../../cmd/montracer-admin/README.md) |
| platform-probe | probe tenant로 공개 경로를 1분마다 블랙박스 검사(수집 ACK, 60초 trace 조회, redaction, 격리) | 없음 | `cmd/platform-probe` → `internal/probe` | [README](../../cmd/platform-probe/README.md) |
| migrate | PG·ClickHouse schema, Kafka topic 생성과 설정 검증 | schema, topic | `cmd/migrate`, `migrations/` | [README](../../cmd/migrate/README.md) |
| 공통 | 인증·RBAC, 오류 envelope, HTTP 경계, 서명 cursor, 운영 지표 | — | `internal/{authz,apierr,httpapi,apicursor,opsmetrics,controldb}` | [internal](../../internal/README.md) |
| web 디자인 토큰 | light/dark 색상·타이포·치수 토큰과 생성 CSS. 대비 기준은 단위 시험으로 강제 | 없음 | `packages/design-tokens` | [README](../../packages/design-tokens/README.md), ADR 0040 |
| web | React SPA. 정보 구조 메뉴·상단바·조사 context 줄·라우트·테마(ADR 0041). Services 목록, S02 서비스 상세(RED·endpoint 표·의존성 — service map을 이 서비스로 좁혀, ADR 0042·0062), S04 Trace Explorer(ADR 0043), S05 Trace 상세(ADR 0044), S08 Logs(ADR 0045, S04·S08 건수·facet·분포는 집계 경로 ADR 0074)·Metrics(ADR 0047), S01 Overview(ADR 0048)는 query-api를, S09 Monitors(목록·상세·6단계 편집·24시간 미리보기, ADR 0054)와 Notifications(알림 policy·시험 전송·secret 교체, ADR 0056)·Dashboards(보기·편집, 위젯 조회는 query-api, ADR 0058)·Team(멤버·초대·step-up 안내, ADR 0068)·Access(API key 발급·폐기, ADR 0070), 서비스 판정(S01·S02·S03 → `GET /api/v1/service-health`, ADR 0073)과 설정 > Audit(감사 이벤트 조회 `GET /api/v1/audit-events`, ADR 0072)은 control-api를 호출하고 나머지 화면은 placeholder. 로컬에서는 Vite dev proxy가 seed key를 서버 쪽에서 붙인다 | 없음(테마 선택만 브라우저 저장소) | `apps/web` | [README](../../apps/web/README.md), ADR 0041·0042·0043·0044·0045·0047·0048·0054·0056·0058·0061 |
| 개발 IdP (로컬·CI 전용) | `make dev`의 OIDC IdP(loopback 127.0.0.1:18090, PKCE, 개발 사용자 고르기). 로그인 흐름: 화면 `/login` → control-api `/api/v1/auth/login` → IdP → web dev server의 `/api/v1/auth/callback`(dev proxy가 그 이동만 cross-site로 받음) → control-api가 session cookie → 화면 | 없음(서명 key는 기동마다 새로) | `scripts/dev/devidp` | ADR 0065 |

**API 계약:** query-api·control-api의 `/api/v1`은 `api/openapi/montracer.yaml`(OpenAPI 3.1)이 원천이다. 등록 route·handler 응답·화면 fixture가 원천과 다르면 시험이 실패하고, 화면 응답 타입은 원천에서 생성한다(`packages/query-schema`, 신선도 시험, ADR 0061). base 대비 호환을 깨는 변경은 CI가 막는다(ADR 0059).

아직 없는 서비스(diagnostics-broker, G1 가동 점검의 synthetic-runner — ADR 0071 등)와 alert-worker의 재알림·시험 전송(단계 C2)와 control-api의 나머지 API(key·멤버·정책·삭제 job)는 [cmd/README](../../cmd/README.md)에서 단계별로 관리한다.

## 2. 신뢰 경계와 tenant 격리

tenant는 **인증 principal에서만** 얻는다(CLAUDE.md 계약 1). 저장소마다 앱 코드의 predicate 위에 DB가 강제하는 두 번째 방어선을 둔다.

| 경계 | 1차 방어 (앱) | 2차 방어 (DB가 강제) | 결정 |
|---|---|---|---|
| API key 인증 | `authz.Principal`, key = 저장 scope ∩ 발급자의 현재 role | key 조회 전용 RLS 정책(한 행) | ADR 0015, 0016 |
| 사람 로그인·browser session | OIDC(PKCE·state·nonce·ID token 검증), session tenant = 로그인 때 고른 membership, 역할은 요청마다 membership, 변경 요청은 CSRF HMAC·Origin, cookie `__Host-`·HttpOnly·Secure·SameSite=Lax | session 조회 전용 RLS 정책(정확한 hash 한 행), 사용자 membership 조회 정책(그 사용자 행만), token 원문 미저장(SHA-256), 열 단위 UPDATE 권한. 민감 action(멤버·key·삭제)은 15분 안의 step-up(CSRF로 시작한 IdP 재인증: 같은 session·같은 사용자·시작 뒤 최근 auth_time·MFA 증거 acr/amr)이 있어야 한다. 멤버 변경은 조직 범위 트랜잭션에서만, 초대 수락만 정확한 token hash 한 행 조회 정책(tenant는 저장 행에서), 마지막 관리자 잠금 | ADR 0064, 0066, 0067 |
| 제어 DB | `controldb.WithTenant`가 트랜잭션마다 `app.tenant_id`를 binding | `ENABLE`+`FORCE RLS`, `montracer_rw` 최소 권한, superuser·BYPASSRLS·owner 계정이면 기동을 거부 | ADR 0016 |
| ClickHouse 조회 | tenant·시간·expires_at mandatory predicate | `SQL_montracer_tenant` row policy(설정이 없으면 0행), query 계정은 읽기 전용 | ADR 0018 |
| ClickHouse 쓰기 | envelope header의 tenant(ingress가 principal에서 넣음) | ingest 계정은 원본을 읽을 수 없음(읽을 수 있으면 worker 기동을 거부) | ADR 0018, 0021 |
| 알림 보낼 것 찾기 | 전송·결과는 대상 tenant의 `WithTenant` 트랜잭션 | `app.delivery_scan`일 때 `notification_deliveries` SELECT만 여는 RLS 정책. 그 표에는 id·종류·시각·시도 수·결과 code만 있다. 본문은 `notification_delivery_bodies`(tenant 정책만), URL·secret은 암호문 | ADR 0053 |
| 알림 목적지(SSRF) | 저장 때 URL 검사(HTTPS·공개 host), URL은 host만 보임 | 보낼 때 dialer가 실제 연결 주소를 검사(사설·metadata·예약 차단, DNS rebinding 대응), redirect·proxy 금지 | ADR 0053 |
| 알림 서명 secret·URL | secret은 생성·교체 응답에서 1회 표시. URL은 host만 보임. 로그·감사에 없음(감사에는 key id만) | AES-256-GCM 암호문(AAD = 용도·tenant·policy·key id), 이전 secret도 암호문(겹침 최대 24시간). secret 열은 교체 API만 바꾼다, 쓰이는 policy 삭제 409 | ADR 0053, 0055 |
| alert-worker 할 일 찾기 | 평가·저장은 대상 tenant의 `WithTenant` 트랜잭션, ClickHouse는 tenant별 system principal(읽기 전용 action만) | `app.monitor_scan`일 때 `monitor_schedule` SELECT만 여는 RLS 정책(id·주기·active·revision·slot·lease만, 다른 표는 안 보임) | ADR 0051 |
| rollup | tenant별 watermark | rollup 계정에 전 tenant 읽기 정책을 명시적으로 부여 | ADR 0026 |
| service map edge | 저장: 행마다 원본 span의 tenant. 조회: query 계정 row policy + environment 제한 key의 source 서비스 predicate, catalog가 못 보는 서비스에 닿는 edge 제거 | servicemap 계정은 span 짝 컬럼만 읽음(payload·log·metric을 읽을 수 있으면 기동 거부), 전 tenant 정책 명시 | ADR 0062 |
| 오류 응답 | 경계에서 한 번 변환. SQL·stack·다른 tenant의 존재를 노출하지 않음 | — | ADR 0014, 0022(존재를 숨기는 404) |

## 3. 내구성과 중복 의미

- **ACK 경계:** ingress는 정제된 record가 `acks=all`로 Kafka에 append된 뒤에만 2xx를 돌려준다. ACK는 "검색 가능"을 뜻하지 않는다(ADR 0002, 0020).
- **at-least-once:** worker는 ClickHouse에 durable insert한 뒤 offset을 commit한다. 재처리는 같은 insert token으로 하고, ClickHouse의 insert dedup window가 중복 batch를 버린다. token에는 행 내용 해시를 넣는다([PS-0001](../troubleshooting/PS-0001-offset-reuse-silent-loss.md)).
- **record dedup:** (tenant, event_id) 단위로 한다. 먼저 받은 값을 유지하고, 같은 ms에 받은 값은 Kafka offset 순서로 판정한다. metric의 상충 값은 quarantine한다(ADR 0021).
- **실패 격리:** 드라이버가 결정적으로 거부한 행만 `sink_rejected`로 quarantine하고, partition은 멈추지 않는다. quarantine에는 원문 없이 위치와 해시만 남긴다(계약 3).

## 4. 시간·집계 의미 (metric)

- window 배정은 관측 시각 기준이다. reset 판정과 cumulative 기준점, NaN 처리는 ADR 0025를 따른다.
- rollup watermark는 tenant별로 (관측 − 2분)이며, 입력이 없는 tenant에는 idle 60초를 적용한다. 10분 재계산 구간 안에서 바뀐 window만 단조 revision으로 다시 쓴다(ADR 0026).
- `metric_1h`는 `metric_1m`을 다시 합치지 않고 원본에서 같은 함수로 계산한다. 두 해상도의 의미가 정의상 같다(ADR 0028).
- 조회 해상도는 자동으로 고른다. `step_seconds`가 3600의 배수이고 `metric_1h`가 조회 시작을 덮으면 `metric_1h`를, 아니면 `metric_1m`을 읽는다. 누락 판정과 watermark는 읽은 해상도 기준이다(ADR 0028).
- 조회 API는 모든 step에 대해 값 또는 `null`+사유를 돌려주고, completeness와 missing 구간도 함께 준다. histogram은 bucket 원소별로 합한 뒤 percentile을 구한다(ADR 0027, 계약 5·6).

## 5. 실패 동작 요약

| 상황 | 동작 | 관측·대응 |
|---|---|---|
| Kafka append 실패·지연 | ingress 503(retryable), ACK 없음 | `montracer_ingress_*`, RB01 |
| 로그인 IdP 장애 | 새 로그인만 실패(`/login?error=unavailable`). 기존 session·API key는 영향 없음 | `montracer_auth_logins_total{outcome="unavailable"}`, RB05 |
| 화면의 session 확인 실패(5xx·연결) | 조직 화면을 그리지 않고 "확인하지 못했습니다·다시 시도"(URL 조직과 session 조직을 맞춰 보지 못하면 데이터를 보이지 않음) | 화면 안내, control-api 지표 |
| tenant 한도 초과 | rate 초과 429+Retry-After, burst 초과 413, instance 과부하 503 | RB01 "tenant quota 조정" |
| metric cardinality 초과 | 신규 series·label 값만 거절(기존 series는 계속 수용), point 단위 partial success. 등록부 장애 시 503 | ADR 0029, 0030 |
| 공개 경로 이상 | probe의 check별 2회 연속 실패 시 page. 앞 단계 실패로 평가 못한 검사는 `blocked` | `MontracerSyntheticProbeFailing`, RB01 |
| 본문 한도 초과 | 413 (batch를 나누라는 신호) | [PS-0002](../troubleshooting/PS-0002-maxbytes-400-vs-413.md) |
| ClickHouse insert 실패 | offset 보류, 같은 token으로 60초까지 재시도한 뒤 종료하고 재시작 시 재처리 | `MontracerPipelineStalled`, RB01 |
| 특정 행 결정적 거부 | 그 행만 quarantine, 나머지 저장 | quarantine 사유별 계수 |
| 서비스 catalog 등록 실패·queue 초과 | 수집은 계속, catalog 갱신만 늦거나 빠짐(다시 보내면 등록). tenant 상한 초과 서비스는 등록 안 함 | `MontracerServiceCatalogStale`, RB01 (ADR 0038) |
| 제어 DB 장애 중 log 검색 | `service.name` filter·environment 제한 key 검색은 catalog 조회 실패로 503. 그 밖의 log 검색은 영향 없음. catalog에 없는 서비스는 제한 key에 보이지 않음(fail closed) | `montracer_query_catalog_resolve_duration_seconds{outcome="error"}` (ADR 0039) |
| monitor 평가 중 조회 실패 | 평가 결과 EVALUATION_ERROR(`query_failed`)로 기록, 열린 경보 유지·새 발화 없음(이전 값으로 대체하지 않음) | `MontracerAlertEvaluationErrorsHigh`, RB01 (ADR 0050·0051) |
| alert-worker 제어 DB 실패·crash | 그 slot은 lease(1분) 만료 뒤 다른 worker가 가져감. 늦은 결과는 버림(`lease_lost`). 밀린 slot은 따라잡지 않음 | `MontracerAlertWorkerFailing`, RB01 (ADR 0051) |
| 새 alert-worker가 migration보다 먼저 배포됨 | 기동 거부(열 확인, ADR 0077). 옛 worker가 계속 평가한다. 새 control-api가 먼저면 monitor groups·timeline만 실패한다 | RB01 `MontracerAlertWorkerNotRunning` |
| validate dry-run을 못 함(저장소 없음·실패·10초 초과·예산·동시 4개 초과) | validate는 200, `dry_run: null` + 이유 경고(`dry_run_unavailable·failed·too_large·forbidden·busy`). "발화 없음"으로 보이지 않음. ClickHouse가 기동 때 닿지 않아도 control-api는 뜨고 dry-run 때 다시 연결(30초 간격) | `montracer_control_monitor_dry_run_total{outcome}`, 로그 `monitor dry-run failed` (ADR 0052) |
| 경보 알림 전송 실패 | 2xx 아니면 30초~1시간 backoff로 24시간 재시도 뒤 포기(DLQ). 사설 주소·secret 불가는 바로 포기. 꺼진 policy는 취소. 같은 event_id로 at-least-once. 시험 전송은 한 번만 시도하고 운영 경보에 세지 않는다(ADR 0055) | `MontracerNotificationDeliveryFailed`·`Backlog`·`WorkerFailing`, RB04 (ADR 0053) |
| 지표 listener 실패 | 기동 시에는 실패, 이후에는 로그만 남김(고객 경로 유지) | ADR 0023 |
| 권한이 과다한 DB 계정 | 기동 거부 | ADR 0016, 0021 |

## 6. 운영 지표

binary마다 별도 listener(`:9464`)로 `/metrics`를 노출한다. tenant·ID label은 금지한다. 경보 규칙과 promtool 시험은 `deploy/prometheus/rules/`에 있고, 경보마다 [RB01](../runbooks/RB01-kafka-backlog-and-store-failure.md)의 해당 절을 가리킨다(ADR 0023).

## 7. 결정 지도 (구성 요소 → ADR)

| 영역 | ADR |
|---|---|
| 기술 스택·버전 | 0001 OTel 우선 · 0003 ClickHouse 통합 저장소 · 0013 버전·이미지 고정 |
| 수집 | 0002 ACK 경계 · 0017 OTLP 한도 · 0019 PII · 0020 ingress·envelope·Kafka · 0024 quota · 0029 cardinality quota · 0030 label 값 상한 |
| 처리 | 0021 worker·dedup·sink · 0025 metric window 의미 · 0026 rollup job · 0028 1시간 rollup·해상도 선택 · 0062 service map edge rollup |
| 저장·접근 | 0016 제어 DB · 0018 ClickHouse 계정·row policy · 0064 사람 로그인·browser session |
| API | 0014 오류 처리 · 0015 key·role · 0022 trace 조회 · 0027 metric 조회(0028 해상도 선택) · 0037 query planner·log 검색 · 0043 trace 검색 · 0046 metric 사전 · 0049 monitor 정의 · 0050 monitor 평가 의미 · 0051 alert-worker 실행 · 0052 monitor dry-run · 0077 monitor 평가 값 · 0053 알림 policy·webhook · 0055 재알림·시험 전송·secret 교체·deep link · 0057 dashboard 정의 · 0059 OpenAPI 원천과 계약 시험 · 0060 API 동작을 D02에 맞춤 · 0062 service map 조회 · 0074 trace·log 집계 · 0075 resource 속성 열 · 0076 배포 이벤트 |
| 운영 | 0023 운영 지표·경보 · 0031 플랫폼 synthetic probe |
| UI | 0070 Access 화면 · 0068 Team 화면·초대 수락 · 0065 화면 로그인·조직 URL · 0040 디자인 토큰 · 0041 web app shell · 0042 서비스 상세 RED · 0043 Trace Explorer · 0044 Trace 상세 · 0045 Logs · 0047 Metrics · 0048 Overview · 0054 Monitors(S09) · 0056 Notifications(알림 policy) · 0058 Dashboards(S10) · 0063 Service Map(S03) |
| 검증 | [실험 0001](../experiments/0001-clickhouse-layout.md) ClickHouse layout |

## 8. 아직 구현하지 않은 것 (설계는 D02에 있음)

OTLP/gRPC, tail sampling(ADR 005 후보), metric backfill·window lease, query planner(`POST /query`), log·trace 검색, control-api의 key·멤버·정책 API, 경보 escalation(F11)·Slack/이메일(알림 policy 화면 ADR 0056, 평가 ADR 0051, dry-run ADR 0052, webhook ADR 0053, S09 화면 ADR 0054, 재알림·시험·교체 ADR 0055까지), 삭제 원장(ADR 008 후보), session 인증. 상태는 [작업계획서](../plan/work-plan.md)와 [requirements-registry](../plan/requirements-registry.md)에서 추적한다.

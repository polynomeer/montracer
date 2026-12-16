# ADR 0077: monitor 평가 값 — dry-run 값 시계열과 평가 기록의 값·요청 수

- 상태: 승인 (결정 위임 — polynomeer, 2026-10-05 "빅테크 사례 기준으로 결정하고 근거를 기록". 2026-12-16 "merge하고 다음 단계 진행해줘" — [design-rollout](../plan/design-rollout.md) D3 다섯째 항목)
- Owner: Backend lead (E05), 화면은 E04
- 날짜: 2026-12-16 (제안·결정)
- 관련: F06 · D02 §17(평가와 상태, "데이터 없음, 쿼리 실패, 실제 0을 혼동하지 않는다", "최소 100 요청"), §11 · D05 §02(상태색·선 모양), §03(차트 상태·표 대안), §09("24시간 dry-run은 후보 firing 구간과 데이터 coverage", "timeline은 evaluation·state transition·…") · 계약 4·5·6 · ADR 0050(평가 의미), 0051(평가 기록·보존 7일), 0052(dry-run), 0054(S09 화면), 0073(상태 시작 시각)

## 배경

S09 시안은 두 곳에 값을 보인다.

- **편집 미리보기:** 지난 24시간의 값 그래프와 임계선. 임계값을 고르는 근거다.
- **상세 timeline:** 평가마다의 값과 요청 수

지금은 둘 다 없다.

- dry-run은 시점마다 값을 계산하지만 group별 최대값·마지막 값만 남긴다(ADR 0052 §2).
  - `max_value`는 방향을 보지 않는다. 조건이 `lt`(예: 요청량이 줄면 경보)면 최대값은 임계값을 고르는 데 쓸모가 없다.
- 평가 기록(`monitor_evaluations`)은 상태·group 수·경보 수만 있고 값이 없다(ADR 0051 §6). 값은 상태가 바뀐 순간(전이)과 group의 마지막 값에만 있다.
- 요청 수(error_ratio의 분모)는 평가기 안에서만 쓰고 버린다. "요청 부족"이 몇 건이어서인지 알 수 없다.

정할 것:

1. dry-run 값 시계열의 모양과 줄이는 법
2. 평가 기록에 무엇을 남기나
3. 과거 값과 지금 임계선을 겹쳐도 되는 조건

## 결정

### 1. dry-run: group마다 값 시계열 (`groups[].series`)

**담는 group:** 응답의 group 순서(발화 시간이 긴 순)로 앞 10개다. 나머지는 `series: null`이다. 화면은 "값 그래프는 앞 10개 group만"이라고 알린다.

**칸:** 24시간을 최대 288칸(5분)으로 나눈다. 평가 간격이 5분이면 칸 하나에 시점 하나라 줄이지 않는다.

```
series: {
  step_seconds,                  // 칸 간격
  points: [ { end,               // 칸의 마지막 평가 시점(window 끝)
              value|null, requests|null,
              evaluations, missing, reason|null, partial } ]
}
```

- **`value`는 칸에서 가장 나쁜 값이다.** `gt`·`gte`면 최대, `lt`·`lte`면 최소다. 같으면 앞 시점이다.
  - 평균내지 않는다. 평균은 잠깐 넘은 값을 임계선 아래로 감추고, percentile 평균은 계약 5가 금지한다.
  - 각 시점 값은 주기 평가와 같은 `Compute`가 만든 window 값이다(ADR 0052 §1).
- **`requests`는 그 값을 만든 시점의 요청 수다**(error_ratio만, 아니면 null). 칸의 합이 아니다. window가 겹쳐 합은 중복이기 때문이다.
- **값이 없는 시점을 감추지 않는다.**
  - `missing`은 칸 안에서 값이 없던 시점 수다. 값이 있어도 0이 아닐 수 있다.
  - 칸 전체에 값이 없으면 `value: null`이고 `reason`이 있다(마지막 시점의 사유). 요청 부족이면 `requests`에 그 시점의 요청 수를 준다.
  - 그 시점에 group이 아직 없었으면 값 없음(`no_data`)이다.
  - monitor 수준 오류(group 상한 초과) 시점도 값 없음이고 사유가 오류다.
- warm-up 시점은 담지 않는다.

**방향을 본 대표값:** group에 `worst_value`를 더한다. 화면의 "최대값" 열은 "가장 나쁜 값"으로 바꾼다. `max_value`는 호환을 위해 남긴다.

**비용:** 값은 이미 계산하고 있어 조회·합치기 횟수는 그대로다. 응답은 최대 10 × 288칸이다(점 하나 약 120 byte, 약 350 KB 상한). 압축 전 크기이고 구현 PR에서 실측한다.

### 2. 평가 기록: 평가마다 가장 나쁜 값 하나

`monitor_evaluations`에 열을 더한다(모두 NULL 허용).

| 열 | 뜻 |
|---|---|
| `value_groups` | 값으로 판정한 group 수. **NULL이면 이 열이 생기기 전 기록이다** |
| `worst_value` | 조건 방향으로 가장 나쁜 값. 값 있는 group이 없으면 NULL |
| `worst_group_hash` | 그 값의 group(같으면 group key 순서로 앞) |
| `worst_requests` | 그 group의 요청 수(error_ratio만) |
| `worst_partial` | 일부 window만으로 계산한 값인지 |

- **group마다 남기지 않는다.** group 100개·1분 주기면 monitor 하나가 7일에 약 100만 행이다. 제어 DB가 시계열 저장소가 된다(D02 §03).
  - group별 과거 값은 같은 metric 조회(S08)로 본다.
- 값은 **그때 판정에 쓴 값**이다. 나중에 다시 계산하지 않는다. 늦게 온 데이터로 값이 달라지면 "왜 경보가 났나"에 답할 수 없다.
- `alert_instances`에 `last_requests`를 더한다. group 표의 "마지막 값" 옆에 요청 수를 보인다.
- 보존·정리는 그대로다(7일, ADR 0051 §6).
- **API:** `MonitorEvaluation`에 `revision`, `value_groups`, `worst`(null 또는 `{value, requests, group_hash, labels, partial}`)를, `MonitorGroup`에 `last_requests`를 더한다.
  - `labels`는 지금 `alert_instances`에서 찾는다. 없으면(revision이 바뀌어 상태를 새로 시작한 group) null이다. 화면은 "지금은 없는 group"이라고 한다.
  - 권한은 지금과 같다(상태 조회 권한).

### 3. 화면

**편집 미리보기(마지막 단계):**

- 고른 group(기본은 첫째)의 값 선과 임계선을 그린다. 임계선은 점선과 글자("임계값 2%")로 표시한다(색에만 기대지 않는다, D05 §02).
- 위반 쪽을 옅게 칠한다. 발화 구간은 기존 막대가 보인다. 값이 임계선을 넘었다고 곧 발화는 아니다(`for_seconds`) — 그래프 아래에 적는다.
- `value: null` 칸은 선을 끊는다. `missing > 0`인 칸은 속이 빈 표식으로 구별한다.
- 축은 임계값을 포함한다. 값이 임계값에서 멀어도 선이 잘리지 않게 한다.
- 표 대안을 둔다(시각·값·요청 수·값 없던 시점).
- "지난 24시간을 지금 정의로 다시 평가한 값이며 예측이 아니다"를 유지한다(D05 §09).

**상세 timeline:**

- 평가 띠 위에 평가마다의 가장 나쁜 값을 그린다.
- **지금 revision의 평가만 값과 임계선을 그린다.** 정의가 바뀌면 임계값·metric·단위가 다를 수 있다. 지난 revision 구간은 값을 그리지 않고 "이전 정의로 평가"라고 표시한다.
- `value_groups: null`(옛 기록)은 "값 기록 전"이다. 값 없음(`value_groups: 0`)·평가 오류와 가른다(계약 6).
- 응답은 최근 2,000개다(기존 상한). 잘리면 기존 안내를 그대로 보인다.

**group 표:** "마지막 값" 옆에 요청 수를 보인다. 요청 부족이면 "요청 부족(37건, 최소 100)"이다.

### 4. migration과 rollout

- PostgreSQL 열 추가만 한다(expand-only, NULL 허용).
- **순서: migration → alert-worker·control-api.** 새 alert-worker가 먼저 뜨면 평가 트랜잭션이 열 없음으로 실패해 경보 평가가 멈춘다.
  - 이때 상태·알림은 잘못 바뀌지 않는다(트랜잭션 전체가 되돌아간다). lease가 끝나면 다시 시도한다.
  - 기존 경보 `MontracerAlertWorkerFailing`이 잡는다. RB01의 그 절에 이 순서를 적는다.
- 옛 alert-worker는 새 열을 쓰지 않는다(NULL = 값 기록 전).
- flag는 두지 않는다. 필드 추가뿐이고 평가 판정은 바뀌지 않는다.

## 명세 반영 (계약 7)

D02 원본(docx) §11·§17 개정 후보: 평가 기록의 값·요청 수, dry-run 값 시계열. 원본 개정은 문서 책임자의 일이고, 그때까지 이 ADR과 OpenAPI가 기준이다.

## 외부 사례 근거 (2026-12-16 확인)

| 사례 | 확인한 동작 | 이 결정에 쓴 부분 |
|---|---|---|
| Datadog monitor 설정 ([docs](https://docs.datadoghq.com/monitors/configuration/)) | 편집 화면 그래프의 "Evaluated Data"는 지금 query·임계값으로 평가했을 값을 보이고, 임계값을 바꾸면 기준선 표시가 움직인다. "Source Data"는 임계값을 적용하지 않은 원본이다 | §1 원본이 아니라 평가기가 만든 값을 그린다, §3 임계선을 함께 |
| Datadog monitor 상태 ([docs](https://docs.datadoghq.com/monitors/status/status_page/)) | 상태 화면에서 Evaluated Data·Source Data·Transitions 그래프를 골라 어느 group이 경보를 냈는지 본다 | §2 평가 값과 그 group을 기록, §3 상세 timeline의 값 |
| Grafana 경보 상태 이력 ([docs](https://grafana.com/docs/grafana/latest/alerting/monitor-status/view-alert-state-history/)) | 상태 변화마다 변화를 일으킨 query 값과 label을 보인다. 이력 저장소는 Loki를 따로 설정한다 | §2 판정에 쓴 값을 남긴다. 모든 group의 시계열은 제어 DB에 두지 않는다 |
| Grafana Max data points ([docs](https://grafana.com/docs/grafana/latest/panels-visualizations/query-transform-data/)) | 점이 많으면 평균·최대 등의 함수로 줄인다 | §1 줄이기. 평균이 아니라 조건 방향의 가장 나쁜 값을 쓴다 |

이 문서들은 preview가 다루는 기간과 상태 화면 기간을 말하지 않는다. 24시간과 7일은 우리 명세(D05 §09, ADR 0051)를 따른다.

## 후보

| 후보 | 이점 | 비용·위험 |
|---|---|---|
| A (채택) dry-run에 값 시계열, 평가 기록에 가장 나쁜 값 하나 | 추가 조회 없음, 기록이 작음(행 수 그대로), 판정에 쓴 값이 남음 | group별 과거 값은 기록에 없음(S08로 본다) |
| B 화면이 metric 조회 API로 같은 그래프를 그림 | 백엔드 변경 없음 | 평가기와 값이 다를 수 있다(겹치는 window, 최소 요청, 결측 규칙, partial). "그래프는 넘었는데 왜 발화가 없나"가 된다 |
| C 평가마다 group 전부의 값을 제어 DB에 | group별 이력 | monitor당 약 100만 행/7일, 제어 DB 부하 |
| D 과거 값을 요청 때 다시 계산(dry-run 재사용) | 기록 변경 없음 | 늦은 데이터로 당시 판정과 다른 값, 지난 정의를 되살려야 함, 요청마다 무거움 |
| E 칸 평균 | 매끈한 선 | 짧은 위반을 감춤, percentile 평균(계약 5 위반) |

## 결과

- 이점: 임계값을 값의 모양을 보고 고른다. 지난 평가가 왜 그 상태였는지 값과 요청 수로 확인한다.
- 비용: 평가 행에 열 5개, 응답 크기 증가
- 영향 받는 계약:
  - migration(PostgreSQL): `monitor_evaluations` 열 5개, `alert_instances.last_requests`
  - OpenAPI: `MonitorDryRunGroup`(`series`·`worst_value`), `MonitorEvaluation`(`revision`·`value_groups`·`worst`), `MonitorGroup`(`last_requests`)
- 필요한 시험:
  - **dry-run 시계열:**
    - `gt`는 최대, `lt`는 최소를 고른다. 5분에 한 시점만 넘은 값이 칸에 남는다
    - 칸의 요청 수는 그 값의 시점 것이다
    - 값과 결측이 섞인 칸의 `missing`, 값이 전혀 없는 칸의 사유, 늦게 나타난 group, group 상한 오류 시점
    - 5분 주기는 줄이지 않음, 30초 주기, 칸 경계, warm-up 제외
    - 앞 10개 group만, 칸 288개 상한, 응답 크기 실측
    - 시계열을 넣어도 발화 구간·coverage가 그대로(기존 시험)
  - **평가 기록:**
    - 방향별 가장 나쁜 group, 같은 값의 순서
    - 값 있는 group 없음(0)·평가 오류·옛 기록(NULL) 구별
    - 요청 수와 partial, 한 트랜잭션
  - **API:** revision별 값, 없어진 group의 labels null, 권한 그대로, 다른 tenant(`tests/isolation` 기존 시험에 값 확인 추가)
  - **화면:** 지난 revision 값 숨김, 옛 기록 안내, 결측에서 선 끊김, 임계선이 축 안, 표 대안, 낭독기 설명
  - **rollout:** 열 없는 스키마에서 평가 트랜잭션이 통째로 되돌아가 상태·알림이 바뀌지 않음

## 구현 순서

1. 이 ADR(이 PR). ADR 0051·0052 변경 이력과 design-rollout D3 행을 같이 고친다.
2. 백엔드: migration, 평가기(`internal/alerting`)·alert-worker·controldb, control-api 응답, OpenAPI, 시험, RB01, 아키텍처·README
3. 화면: 편집 미리보기 그래프, 상세 timeline 값, group 요청 수, ADR 0054 변경 이력

## Rollback

- control-api를 되돌리면 새 필드가 사라지고 화면은 그래프 자리를 그리지 않는다(필드가 없을 때의 화면도 시험한다).
- alert-worker를 되돌리면 새 행의 값이 NULL이 된다("값 기록 전").
- 열은 남겨도 해가 없다. migration Down은 값을 지우고 새 alert-worker의 평가를 멈추므로 운영에서 쓰지 않는다.

## 재검토 조건

- group별 과거 값을 timeline에서 보려는 요구가 생기면: 평가 값을 ClickHouse에 쓰는 별도 표
- 7일 timeline에서 2,000개 상한 때문에 그래프가 자주 잘리면: 서버에서 칸으로 줄인 값(§1과 같은 방식)
- dry-run 응답이 1 MB를 넘거나 validate p95가 2초를 넘으면: 담는 group 수를 줄이거나 group을 골라 다시 요청

## 증거

- 설계 검토(spec-reviewer): 이 PR에서 받는다.

## 변경 이력

- 2026-12-16 제안·결정

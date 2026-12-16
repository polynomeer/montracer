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

### 1. 값 시계열의 공통 모양

dry-run(§2)과 상세 timeline(§3)이 같은 모양을 쓴다.

```
{ bucket_seconds,
  points: [ { start, end, value|null, requests|null, partial,
              evaluations, missing, errors, reason|null } ] }
```

- **`value`는 칸에서 가장 나쁜 값이다.** `gt`·`gte`면 최대, `lt`·`lte`면 최소다. 같으면 앞 시점이다.
  - 평균내지 않는다. 평균은 잠깐 넘은 값을 임계선 아래로 감추고, percentile 평균은 계약 5가 금지한다.
  - 화면은 "칸마다 가장 나쁜 값"이라고 적는다(제목·표 머리·낭독 설명). 적지 않으면 실제보다 계속 나쁜 것으로 읽힌다.
- **`requests`·`partial`은 그 값을 만든 시점의 것이다.** 칸의 합이 아니다. window가 겹쳐 합은 중복이다. `requests`는 error_ratio만이다.
- **값이 없는 시점을 감추지 않는다**(계약 6). 늘 `evaluations = 값이 있던 시점 + missing + errors`다.
  - `missing`: 평가했지만 값이 없음(요청 부족·요청 없음·group 사라짐·결측·병합 불가)
  - `errors`: 평가하지 못함(group 상한 초과, 조회 실패)
  - 값이 전혀 없는 칸은 `value: null`, `partial: false`다. `reason`은 **오류가 하나라도 있으면 오류 사유**, 아니면 아래 대표 규칙의 사유다. 요청 부족이면 `requests`에 요청 수를 준다.
- **값이 없을 때의 대표 규칙:** 사유 우선순위 → 요청 수 많은 순 → group key 순 → 앞 시점이다.
  - 우선순위: 데이터 이상(`bounds_mismatch`·`unit_conflict`·`type_conflict`·`missing_baseline`·`not_applicable`) → 요청 부족 → 요청 없음 → group 사라짐 → `no_data`. 평가기의 기존 순서(`reasonOrder`)를 잇는다.

### 2. dry-run: group마다 값 시계열 (`groups[].series`)

- **칸:** 24시간을 최대 288칸(5분)으로 나눈다. 30초·1분 주기는 1분 간격 1,440시점이라 5개씩 묶인다. 5분 주기는 시점 하나가 칸 하나다. warm-up 시점은 담지 않는다.
- **담는 group:** 응답 순서로 앞 10개다. 나머지는 `series: null`이고 화면이 알린다.
- **group 순서를 고친다**(ADR 0052 §2): 발화 시간이 긴 순 → **조건 방향으로 나쁜 값 순(값 없는 group은 뒤)** → key 순
  - 지금은 발화 시간이 같으면 key 순이다. 임계값이 너무 높아 아무도 발화하지 않으면 전부 동점이라 알파벳 순이 된다. 임계값을 낮춰야 하는 사람이 임계값에 가장 가까운 group을 보지 못한다.
- **group에 결과가 없는 시점을 채운다.** 평가기는 처음 나타나기 전의 group에는 결과를 주지 않고, group 상한 초과 시점에는 이미 본 group에만 준다.
  - monitor 수준 오류 시점은 모든 group에 `errors`다(나중에 나타난 group 포함).
  - 그 밖에 나타나기 전 시점은 `missing`(`no_data`)이다.
- **group이 0개면**(24시간 내내 상한 초과 등) 그래프 대신 monitor 수준 coverage의 이유를 보인다.
- **`worst_value`를 더한다.** 화면의 "최대값" 열은 "가장 나쁜 값"이 된다. `max_value`는 남긴다.
- **비용:**
  - 저장소 조회는 그대로다.
  - 담을 group은 평가가 끝나야 정해진다. 모든 group의 칸을 들고 있으면 series가 많을 때 실행당 수백 MB가 될 수 있다. 그래서 **10개를 고른 뒤 그 group의 series만 다시 합친다.**
  - 합치기는 최악(group이 10개 이하)일 때 두 배다. 상한 1천만 회의 실측이 약 1초이므로(ADR 0052) 10초 제한 안이다. 지금 되는 정의가 `dry_run_too_large`로 바뀌지 않게, 받아들이는 상한은 첫 통과에만 건다.
  - 응답은 최대 약 510 KB가 늘 수 있다(10 × 288점, 자리수가 긴 비율 값으로 실측). control-api는 응답을 압축하지 않는다. 구현 PR에서 실측한다.

### 3. 평가 기록: 평가마다 대표 하나, timeline의 값 시계열

`monitor_evaluations`에 열을 더한다(모두 NULL 허용).

| 열 | 뜻 |
|---|---|
| `value_groups` | 값으로 판정한 group 수. **NULL은 "값을 기록하지 않는 worker가 쓴 행"이다** |
| `worst_value` | 조건 방향으로 가장 나쁜 값. 값 있는 group이 없으면 NULL |
| `rep_group_hash` | 대표 group. 값이 있으면 그 값의 group(같으면 key 순), 없으면 §1 대표 규칙 |
| `rep_requests` | 대표 group의 요청 수(error_ratio만) |
| `worst_partial` | 일부 window만으로 계산한 값인지 |
| `no_value_reason` | 값 있는 group이 없을 때 대표의 사유 |
| `repeated` | 모든 group이 이미 판정한 window를 다시 평가했는지 |

- 요청 부족은 평가 자체로는 정상 실행이라 지금 기록의 `status`는 `evaluated`, `reason`은 NULL이다. 이 열들이 없으면 요청 부족·요청 0건·group 사라짐이 모두 같은 "값 없음"이 된다.
- 결측·오류·정의 오류(`invalid_spec`) 평가는 `value_groups = 0`을 쓴다. NULL과 섞지 않는다.
- **group마다 남기지 않는다.** group 100개·1분 주기면 monitor 하나가 7일에 약 100만 행이다. 제어 DB가 시계열 저장소가 된다(D02 §03). group별 과거 값은 metric 조회(S08)로 본다.
- 값은 **그 평가에서 계산한 값**이다. 나중에 다시 계산하지 않는다.
  - 30초 주기는 같은 1분 window를 두 번 평가한다. 이미 판정한 group은 두 번째 값으로 상태를 바꾸지 않는다(ADR 0050). 늦은 데이터로 값이 달라질 수 있어 그 값은 시계열에 쓰지 않는다.
  - **반복은 group마다 다르다.** 늦은 데이터로 두 번째 평가에 처음 나타난 group은 새로 판정되고 경보도 낼 수 있다. 그래서 새로 판정한 group이 있으면 그중에서 대표를 고르고, 모두 반복일 때만 `repeated`다.

**timeline API(`MonitorTimeline.values`):** 기간 전체를 최대 300칸으로 줄인 값 시계열이다. 평가 목록(`evaluations`)은 바꾸지 않는다.

- 목록은 최근 2,000개에서 잘린다. 30초 주기면 24시간(2,880개)도 다 담지 못한다. 그래서 그래프를 목록에서 만들지 않는다. 기간 최대 7일이면 최대 20,160행을 가벼운 열만 읽어 서버에서 줄인다.
- 목록·단건의 `last_evaluation`과 같은 schema를 쓰는 `MonitorEvaluation`은 그대로 둔다. 거기 값을 더하면 목록 조회까지 새 열에 의존한다.
- 점에 `group_hash`·`labels`를 더한다. labels는 지금 `alert_instances`에서 찾고, 없으면 null이다.
- **칸은 revision 경계를 넘지 않는다.** 점마다 `revision`이 있고, `revisions`에 정의 구간을 준다.

  ```
  revisions: [ { revision, from, to, operator, threshold, comparable } ]
  ```

  - `comparable`은 **값의 정의**(kind·metric·aggregation·filter·group_by·window·최소 요청·나쁜 방향)가 지금과 같은지다. `monitor_revisions`의 저장된 정의로 판단한다.
  - 같으면 값을 잇고 임계선만 그 구간의 것으로 그린다. 이름이나 알림만 바꿔도 revision이 오르므로, revision이 다르다는 이유만으로 그래프를 비우지 않는다.
  - 다르면 값을 그리지 않고 "이전 정의로 평가"라고 한다. 단위나 대상이 다를 수 있다.
- 새로 판정하지 않은 평가도 감추지 않는다. 점마다 `repeated`(다시 평가한 수)·`unrecorded`(값을 기록하지 않는 worker의 평가 수)를 따로 센다. 그것뿐인 칸은 값이 null이고 `reason`이 `repeated_window`·`not_recorded`다(화면: "새 데이터 없음"·"값 기록 전"). 점이 없는 칸만 "평가가 없었다"이다.

**group 표:** `alert_instances.last_requests`를 더한다. `MonitorGroup.last_requests`로 주고 "마지막 값" 옆에 보인다(예: "요청 부족 · 37건, 최소 100").

- 값을 비우는 모든 경로(`invalid_spec` 포함)는 요청 수도 비운다. 평가 오류 옆에 지난 요청 수가 남지 않게 한다.
- claim의 조회에는 넣지 않는다. 평가에 쓰지 않는 값이고, 넣으면 열이 없을 때 claim부터 실패한다.

**호환:** 새 OpenAPI 필드는 모두 필수가 아니다(`state_since` 선례, ADR 0073). 없음 = 옛 서버, null = 담지 않았거나 값이 없음이다. 옛 서버면 화면은 그래프를 그리지 않고 "최대값" 열을 쓴다. 권한은 지금과 같다(상태 조회 권한).

### 4. 화면

**편집 미리보기(마지막 단계):**

- 고른 group(기본은 첫째)의 값 선과 임계선을 그린다. 임계선은 점선과 글자("임계값 2%")로 표시한다(색에만 기대지 않는다, D05 §02).
- 위반 쪽을 옅게 칠한다. 값이 임계선을 넘었다고 곧 발화는 아니다(`for_seconds`) — 그래프 아래에 적는다. 발화 구간은 기존 막대가 보인다.
- 값이 없는 칸은 선을 끊고 사유를 보인다. `missing`·`errors`가 있는 칸은 속이 빈 표식으로 구별한다.
- 축은 임계값을 포함한다.
- 표 대안을 둔다(시각·가장 나쁜 값·요청 수·값 없던 시점·오류 시점).
- "지난 24시간을 지금 정의로 다시 평가한 값이며 예측이 아니다"를 유지한다(D05 §09).

**상세 timeline:** 평가 띠 위에 §3의 값 시계열을 같은 부품으로 그린다. 임계선은 구간별이다. 점을 고르면 그 group을 보인다.

### 5. migration과 rollout

- PostgreSQL 열 추가만 한다(expand-only, NULL 허용). 표 단위 GRANT와 RLS가 그대로 적용된다.
- **순서: migration → alert-worker·control-api.**
- **새 alert-worker는 기동할 때 열을 확인하고 없으면 뜨지 않는다**(ADR 0075의 worker와 같은 방식).
  - 확인이 없으면 평가 트랜잭션이 열 없음으로 되돌아간다. 상태와 알림이 잘못 바뀌지는 않지만 **평가가 멈춘다.** 밀린 slot은 따라잡지 않으므로(ADR 0051 §2) 그 사이의 짧은 위반은 알려지지 않는다.
  - rolling 배포에서는 실패하는 새 worker가 lease를 잡아 정상인 옛 worker까지 막는다. 기동 거부면 옛 worker가 계속 평가한다.
- 새 control-api가 먼저 뜨면 group 상태·timeline 조회가 실패한다. 목록·단건·저장은 영향이 없다(그 조회를 바꾸지 않는다).
- RB01의 `MontracerAlertWorkerFailing`·`NotRunning` 절에 순서를 적는다.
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
| A (채택) dry-run에 값 시계열, 평가 기록에 대표 값 하나, timeline은 서버에서 줄인 시계열 | 추가 조회 없음, 기록이 작음(행 수 그대로), 판정에 쓴 값이 남음 | group별 과거 값은 기록에 없음(S08로 본다) |
| B 화면이 metric 조회 API로 같은 그래프를 그림 | 백엔드 변경 없음 | 평가기와 값이 다를 수 있다(겹치는 window, 최소 요청, 결측 규칙, partial). "그래프는 넘었는데 왜 발화가 없나"가 된다 |
| C 평가마다 group 전부의 값을 제어 DB에 | group별 이력 | monitor당 약 100만 행/7일, 제어 DB 부하 |
| D 과거 값을 요청 때 다시 계산(dry-run 재사용) | 기록 변경 없음 | 늦은 데이터로 당시 판정과 다른 값, 지난 정의를 되살려야 함, 요청마다 무거움 |
| F 평가 목록(`evaluations`)에 값 필드를 더해 화면이 그림 | API가 작다 | 2,000개에서 잘림(30초 주기는 24시간도 못 담음), 목록·단건 조회까지 새 열에 의존 |
| E 칸 평균 | 매끈한 선 | 짧은 위반을 감춤, percentile 평균(계약 5 위반) |

## 결과

- 이점: 임계값을 값의 모양을 보고 고른다. 지난 평가가 왜 그 상태였는지 값과 요청 수로 확인한다.
- 비용: 평가 행에 열 7개, dry-run 합치기 최대 두 배, 응답 크기 증가, timeline이 기간 전체의 평가 행(최대 20,160)을 읽음
- 영향 받는 계약:
  - migration(PostgreSQL): `monitor_evaluations` 열 7개, `alert_instances.last_requests`
  - OpenAPI(모두 선택 필드): `MonitorDryRunGroup`(`series`·`worst_value`), `MonitorTimeline`(`values`), `MonitorGroup`(`last_requests`)
  - dry-run group 순서(ADR 0052 §2)
- 필요한 시험:
  - **값 시계열(순수 함수):**
    - `gt`는 최대, `lt`는 최소. 5분에 한 시점만 넘은 값이 칸에 남는다
    - 요청 수·partial은 그 값의 시점 것
    - `evaluations = 값 + missing + errors`가 모든 칸에서 성립
    - 오류와 결측이 섞인 칸의 사유는 오류, 대표 사유의 우선순위
  - **dry-run:**
    - 늦게 나타난 group의 앞 시점(결측·상한 오류), warm-up에만 있던 group, group 0개
    - 발화가 없을 때의 순서(임계값에 가까운 group이 앞), 값 없는 group은 뒤
    - 5분·1분·30초 주기, 288칸·10개 상한, 합치기 예산 경계에서 지금 되는 정의가 그대로 됨
    - 발화 구간·coverage가 그대로(기존 시험), 메모리·응답 크기 실측
  - **평가 기록:**
    - 방향별 대표, 같은 값의 순서, 요청 부족만 있는 평가의 사유·요청 수
    - 결측·오류·`invalid_spec`은 0, 옛 worker 행은 NULL
    - `invalid_spec`에서 `last_requests`가 비워짐
  - **timeline:**
    - 반복 평가의 값은 쓰지 않음, 반복 중 늦게 나타난 group의 값은 남음, 30초 주기에 거짓 공백 없음, 300칸 상한, 30초 주기 24시간이 잘리지 않음
    - revision: 이름만 바꾼 경우 이어짐, 임계값만 바꾼 경우 구간별 임계선, 값 정의가 바뀐 경우 `comparable: false`
    - 값 기록 전 구간, 목록·단건 응답이 그대로
  - **격리(`tests/isolation`):** monitor groups·timeline의 tenant 경계. 지금은 없어 새로 만든다
  - **화면:** 옛 서버(필드 없음), 값 기록 전·이전 정의·값 없음·오류 구별, 선 끊김, 임계선이 축 안, 표 대안, 낭독 설명
  - **rollout:** 열이 없으면 새 alert-worker가 기동을 거부, 평가 트랜잭션이 통째로 되돌아감

## 구현 순서

1. 이 ADR(이 PR). ADR 0051·0052 변경 이력과 design-rollout D3 행을 같이 고친다.
2. 백엔드: migration, 평가기(`internal/alerting`)·alert-worker(기동 확인)·controldb, control-api 응답, OpenAPI, 시험, RB01, 아키텍처, `cmd/alert-worker`·`cmd/control-api` README
3. 화면: 편집 미리보기 그래프, 상세 timeline 값, group 요청 수, ADR 0054 변경 이력, 기능 상태 등록부 F06 확인

## Rollback

- control-api를 되돌리면 새 필드가 사라지고 화면은 그래프 자리를 그리지 않는다(필드가 없을 때의 화면도 시험한다).
- alert-worker를 되돌리면 새 행의 값이 NULL이 된다(화면은 "값 기록 전"이라고 한다).
- 열은 남겨도 해가 없다. migration Down은 값을 지우고 새 alert-worker의 평가를 멈추므로 운영에서 쓰지 않는다.

## 재검토 조건

- group별 과거 값을 timeline에서 보려는 요구가 생기면: 평가 값을 ClickHouse에 쓰는 별도 표
- timeline p95가 1초를 넘으면(7일·30초 주기 20,160행): SQL에서 칸으로 줄이기
- dry-run 응답이 1 MB를 넘거나 validate p95가 2초를 넘으면: 담는 group 수를 줄이거나 group을 골라 다시 요청

## 증거

- 설계 검토(spec-reviewer, 2026-12-16): P0 없음.
  - P1 3건 반영:
    - 요청 부족으로 값이 없는 평가에 사유·요청 수가 남지 않음 → 대표 규칙과 `no_value_reason`
    - 결과가 없는 시점이 있고 결측과 오류가 섞임 → `missing`·`errors` 분리, 합이 맞는 규칙, 채우기 규칙
    - 발화가 없으면 앞 10개가 알파벳 순 → 나쁜 값 순
  - P2 12건 반영: 반복 window, `MonitorEvaluation` 공용 schema, 선택 필드, 기동 확인과 평가 정지의 영향, 응답 크기·메모리, 30초 주기 잘림, revision 비교, `partial`·`bucket_seconds` 뜻, `invalid_spec`의 요청 수, 칸의 뜻 표시, 격리 시험·README.

## 변경 이력

- 2026-12-16 제안·결정
- 2026-12-16 (백엔드 구현):
  - `start`·`end`는 칸의 첫·마지막 평가 시점이다(dry-run은 window 끝, timeline은 slot). 평가가 없던 칸은 점이 없고, 앞 점의 `end`와 다음 점의 `start`가 `bucket_seconds`보다 멀면 그 사이에 평가가 없었다.
  - `comparable`은 **나쁜 방향**도 본다(`gt`→`lt`면 false). 기록된 값이 반대쪽 끝의 값이라 이어 그리면 안 된다.
  - 칸은 1분 이상이다(30초 주기는 같은 1분 window를 두 번 평가한다).
  - migration에 CHECK를 붙이지 않았다. 붙이면 표를 잠근 채 기존 행을 모두 검사한다. `lock_timeout` 5초, 표 순서는 평가 완료와 같다.
  - timeline은 정의 구간을 최근 50개까지 담고, 넘으면 `truncated: true`다. revision 경계에서 나뉜 칸 때문에 점은 300개보다 조금 많을 수 있다.
  - 응답 크기 실측: 값 시계열 10 × 288점 512 KB(무작위 자리수의 비율, 요청 수 포함). 점 하나 약 178 byte라 처음 추정(136 byte)보다 크다.
  - 시간 실측(로컬, 다시 합치기 포함): 합치기 829만 회(24시간 window, series 4개) 0.53초, bucket 20만 개(series 139개) 0.40초. 10초 상한 안이다.
  - 코드 검토(spec-reviewer): P0 없음. P1 2건([PS-0020](../troubleshooting/PS-0020-repeated-window-evaluation-values.md))과 P2 3건을 반영했다. 그래서 `unrecorded` 구간 목록 대신 점의 수와 사유로 바꾸고 `repeated` 열을 더했다.
  - DB 통합·격리 시험은 로컬에서 돌리지 못했다. CI가 확인한다.

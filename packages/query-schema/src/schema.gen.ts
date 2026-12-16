// 생성 파일 — 직접 고치지 않는다. 원천: api/openapi/montracer.yaml (ADR 0059·0061)
// 다시 만들기: pnpm --filter @montracer/query-schema run generate
/* eslint-disable */
export interface paths {
    "/api/v1/traces/{trace_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * trace 단건 조회 (D02 §13, ADR 0022)
         * @description 명시적 시간 경계(최대 7일)가 필요하다. 보이는 span이 없으면 404다 — 다른 tenant·권한 밖 trace와 없는 trace를 구별하지 않는다.
         *     environment 제한 key는 범위 밖 span을 보지 못하고, 그 자식은 `missing_parent`로 보인다.
         */
        get: operations["getTrace"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/query": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * 공통 검색 (D02 §19, ADR 0037·0043·0060)
         * @description `signal`은 `logs`·`traces`·`metrics`를 실행한다. `errors`는 아직 없어 422다.
         *     `metrics`는 metric 전용 확장(`expression`·`step_seconds`) 본문이고 `/query/metrics`와 같은 query·같은 결과다(D02 §19·§20).
         *     결과 행은 `projection`의 field만 담는다. 누적 10,000행을 넘으면 `meta.warnings`에 `interactive_row_limit_reached`가 붙고 멈춘다.
         */
        post: operations["search"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/query/logs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * log 검색 (D02 §13, §19, ADR 0037·0039)
         * @description 경로가 `signal=logs`를 정한다. 본문의 `signal`은 생략하거나 `logs`여야 한다. 정렬은 `time desc`만이다.
         */
        post: operations["searchLogs"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/query/traces": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * trace 검색 (D02 §13, §19, ADR 0043)
         * @description 경로가 `signal=traces`를 정한다. 정렬은 `start_time desc`만이다.
         */
        post: operations["searchTraces"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/query/logs/aggregate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * logs 건수·facet·히스토그램 집계 (ADR 0074)
         * @description 검색과 같은 range·filter로 dedup 뒤 log를 센다. facet은 `service`(소유 `service_id`·`service.name`)·`severity`(소유 `severity_number`)·`attributes.<key>`(요청당 2개)다. 속성 facet은 값이 10만 개를 넘거나 예산·시간을 넘으면 그 facet만 `values`가 null이고 `reason`이 있다. flag `MONTRACER_QUERY_AGGREGATE_ENABLED=false`면 404.
         */
        post: operations["aggregateLogs"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/query/traces/aggregate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * traces 건수·facet·히스토그램 집계 (ADR 0074)
         * @description 검색과 같은 range·filter로 저장된 trace(요약을 거친 표본, `meta.sampled=true`)를 센다. 요청 수·오류율이 아니다(계약 5). facet은 `root_service_id`·`has_error`이고, 그 facet이 소유한 요약 조건만 빼고 센다(`excludes_own_filter`). flag `MONTRACER_QUERY_AGGREGATE_ENABLED=false`면 404.
         */
        post: operations["aggregateTraces"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/query/metrics": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * metric 조회 (D02 §13, ADR 0027·0028)
         * @description 비샘플링 metric rollup에서 계산한다. 값이 없는 step은 `v: null`과 `reason`이다 — 0으로 채우지 않는다(계약 6).
         *     histogram percentile은 bucket을 병합해 계산한다(평균하지 않는다, 계약 5). 범위는 최대 7일이다.
         */
        post: operations["queryMetrics"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/metrics": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** metric 사전 (ADR 0046) */
        get: operations["listMetrics"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/metrics/labels": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** metric label key (ADR 0046) */
        get: operations["listMetricLabels"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/services": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * 서비스 목록 (D02 §08, §13, ADR 0038)
         * @description 이름 정규형·environment·service_id 순서다. environment 제한 key는 허용 environment의 서비스만 본다.
         */
        get: operations["listServices"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/services/{service_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** 서비스 하나 (ADR 0042) */
        get: operations["getService"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/service-map/query": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * service map (D02 §08, §13, ADR 0062)
         * @description span 쌍의 1분 집계(`service_edges_1m`)를 범위만큼 합친 서비스 간 호출이다. 범위는 최대 7일이고 시작은 분 경계로 내린다.
         *     span은 표본일 수 있어 `meta.sampled`는 true이고, 수는 표본 수다. latency는 bucket을 병합한 분위수다(계약 5).
         *     `confidence=estimated`(이름으로만 추정한 서비스)는 `requests`·`errors`·`latency`가 null이다.
         *     볼 수 없는 서비스에 닿는 edge는 결과에 없다. 결과는 500 node·2,000 edge까지이고 나머지 수는 `omitted_count`다.
         *     `meta.warnings`: `cross_environment_edges_hidden`(environment가 다른 서비스 사이 edge를 숨김),
         *     `edge_rows_truncated`(저장소 읽기 상한), `latency_bounds_mismatch`(경계가 다른 window를 합치지 않아 latency 없음),
         *     `range_after_watermark`(범위 끝이 아직 계산하지 않은 window를 포함 — 그 구간의 수는 0이 아니라 미계산이다).
         */
        post: operations["queryServiceMap"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/audit-events": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * 감사 이벤트 조회 (D02 §14, ADR 0034)
         * @description (occurred_at, id) 내림차순. 구간은 최대 366일이다. 범주는 principal 권한으로 제한한다(ADR 0015 §4) — 볼 수 없는 범주를 요청하면 403이다.
         *     첫 page 시각을 snapshot으로 고정해 뒤 page에 새 행이 끼지 않는다. 플랫폼 운영자 행은 actor_id가 `montracer-operator`이고 승인자 ID를 지운다.
         */
        get: operations["listAuditEvents"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/monitors/validate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * monitor 정의 검증과 24시간 dry-run (D02 §20, ADR 0049, ADR 0052)
         * @description 저장하지 않으므로 Idempotency-Key가 필요 없다. monitors.write(tenant 전체)가 필요하다.
         *     dry-run을 하지 못하면 `dry_run`은 null이고 `data.warnings`에 이유(dry_run_unavailable·dry_run_forbidden·dry_run_failed·dry_run_too_large·dry_run_busy)가 있다 — 그래도 200이다.
         *     형식 오류는 400, 문법은 맞지만 아직 지원하지 않는 의미뿐이면 422, 본문 64 KiB 초과는 413이다.
         */
        post: operations["validateMonitor"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/monitors": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * monitor 목록 (이름순, D02 §14, ADR 0049, ADR 0054)
         * @description monitors.read. 항목마다 지금 상태 요약(`status`)을 싣는다. 상태를 볼 권한(tenant 전체 monitors.read + telemetry.read)이 없으면
         *     `status`가 null이고 `meta.warnings`에 `status_forbidden`이 있다 — 정의 목록은 그대로 200이다.
         */
        get: operations["listMonitors"];
        put?: never;
        /**
         * monitor 생성 (D02 §14, §20, ADR 0049)
         * @description monitors.write(tenant 전체). 같은 Idempotency-Key·같은 본문의 재시도는 처음 응답(201)을 그대로 돌려주고 `Idempotent-Replayed: true`를 붙인다. 다른 본문은 409다.
         *     notification_policy_id가 같은 tenant의 살아 있는 policy가 아니면 400(field `notification_policy_id`)이다. 쓰기 응답의 `status`는 null이다.
         */
        post: operations["createMonitor"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/monitors/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description monitor id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        /**
         * monitor 단건 (D02 §14, ADR 0049, ADR 0054)
         * @description monitors.read. 없는·다른 tenant·삭제된 monitor는 같은 404다. 상태 권한이 없으면 `status` null + `status_forbidden` 경고.
         */
        get: operations["getMonitor"];
        /**
         * monitor 수정 (If-Match 필수, D02 §20, ADR 0049)
         * @description monitors.write(tenant 전체). If-Match가 없으면 428, 현재 revision과 다르면 412다. 본문은 생성과 같은 MonitorSpec 전체다. 응답의 `status`는 null이다.
         */
        put: operations["updateMonitor"];
        post?: never;
        /**
         * monitor 삭제 (tombstone, D02 §20, ADR 0049)
         * @description monitors.write(tenant 전체). If-Match는 선택이다 — 있으면 현재 revision이어야 한다(아니면 412).
         */
        delete: operations["deleteMonitor"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/monitors/{id}/groups": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description monitor id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        /**
         * monitor group별 지금 상태 (S09, ADR 0054)
         * @description 나쁜 상태 먼저. cursor가 없고 상한에서 잘리면 `meta.truncated`가 true다. tenant 전체 monitors.read + telemetry.read가 필요하다.
         */
        get: operations["listMonitorGroups"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/service-health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * 서비스별 monitor 상태 (S01·S02·S03, ADR 0073)
         * @description monitor 정의에서 서비스 연결을 도출한다(group label ∪ filter의 고정 eq에 service.name). 서비스마다 걸린 것의 가장 나쁜 상태다.
         *     걸린 monitor가 없는 서비스는 응답에 없다(화면은 "판정 없음"). monitor 1,000개·group 묶음 20,000개에서 자르고 `meta.warnings`에
         *     `monitors_truncated`·`groups_truncated`를 넣는다 — 잘렸으면 응답에 없는 서비스는 "확인할 수 없음"이다.
         *     tenant 전체 monitors.read + telemetry.read가 필요하다(environment 제한 key는 403). flag로 끄면 404다.
         */
        get: operations["getServiceHealth"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/monitors/{id}/timeline": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description monitor id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        /**
         * monitor 평가·전이·알림 timeline (S09, ADR 0054)
         * @description 기본은 지난 24시간, 최대 7일(평가 기록 보존). 종류마다 가장 최근 2,000개를 시간순으로 돌려주고 잘리면 `*_truncated`가 true다.
         */
        get: operations["getMonitorTimeline"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notification-policies": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * notification policy 목록 (이름순, ADR 0053)
         * @description monitors.read(monitor에 붙일 policy 고르기). URL은 scheme·host만 보인다.
         */
        get: operations["listNotificationPolicies"];
        put?: never;
        /**
         * notification policy 생성 (ADR 0053)
         * @description policies.write(tenant 전체). 서버가 만든 서명 secret을 201 응답의 `signing_secret`으로 한 번만 준다.
         *     같은 Idempotency-Key의 재생 응답에는 secret이 없고 `meta.warnings`에 `signing_secret_not_replayed`가 있다. 다른 본문은 409다.
         */
        post: operations["createNotificationPolicy"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notification-policies/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description policy id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        /**
         * notification policy 단건 (ADR 0053)
         * @description monitors.read. 없는·다른 tenant·삭제된 policy는 같은 404다. secret은 없다.
         */
        get: operations["getNotificationPolicy"];
        /**
         * notification policy 수정 (If-Match 필수, ADR 0053, ADR 0056)
         * @description policies.write(tenant 전체). If-Match가 없으면 428, 다르면 412. secret은 바뀌지 않는다.
         *     `webhook`(또는 `"webhook": null`)·`enabled`를 빼면 저장된 값을 그대로 둔다.
         */
        put: operations["updateNotificationPolicy"];
        post?: never;
        /**
         * notification policy 삭제 (tombstone, ADR 0053)
         * @description policies.write(tenant 전체). 이 policy를 쓰는 monitor가 있으면 409다. 보내지 않은 알림은 취소된다. If-Match는 선택이다.
         */
        delete: operations["deleteNotificationPolicy"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notification-policies/{id}/rotate-secret": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description policy id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * 서명 secret 교체 (Idempotency-Key·If-Match 필수, D02 §20, ADR 0055·0060)
         * @description policies.write(tenant 전체). 새 secret은 이 응답에서만 볼 수 있다.
         *     같은 Idempotency-Key 재요청은 다시 바꾸지 않고 저장된 응답을 돌려준다 — secret 없이 `meta.warnings`에 `signing_secret_not_replayed`.
         *     다른 key로 같은 If-Match를 다시 보내면 412다. 이전 secret은 `previous_secret_expires_in_seconds`(기본·최대 86400, 0이면 바로 폐기)
         *     동안 함께 서명한다. 본문은 비워도 된다.
         */
        post: operations["rotateNotificationPolicySecret"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notification-policies/{id}/test": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description policy id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * 시험 알림 전송 요청 (D05 §09, ADR 0055)
         * @description policies.write(tenant 전체). 시험 알림을 쌓고 202를 돌려준다. 보내기는 alert-worker가 한다. 결과는 Location(GET …/tests/{test_id})에서 본다.
         *     진행 중인 시험이 있으면 그것을 돌려주고 `meta.warnings`에 `test_in_progress`가 있다. 꺼진 policy에도 보낸다. policy마다 1시간 20번을 넘으면 429다.
         *     같은 Idempotency-Key 재요청은 새로 쌓지 않고 저장된 응답을 그대로 돌려준다(D02 §20, ADR 0060).
         */
        post: operations["sendNotificationPolicyTest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notification-policies/{id}/tests/{test_id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description policy id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
                /** @description 시험 전송 id (소문자 UUID) */
                test_id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        /**
         * 시험 전송 결과 (ADR 0055)
         * @description policies.write(tenant 전체, 받는 곳의 응답 code가 담겨 있다). 다른 policy·다른 tenant·경보 알림 id는 같은 404다.
         */
        get: operations["getNotificationPolicyTest"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/deployments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * 배포 이벤트 조회 (ADR 0076)
         * @description telemetry.read. (occurred_at, id) 내림차순. 범위는 최대 395일, 생략하면 최근 7일이다. environment 제한 key는 허용 environment 행만 보고, 허용 밖을 명시하면 403이다.
         *     빈 결과는 "기록된 배포 없음"이다. 배포가 없었다는 뜻이 아니다.
         */
        get: operations["listDeployments"];
        put?: never;
        /**
         * 배포 이벤트 기록 (D02 §14, D03 §12, ADR 0076)
         * @description deployments.write(API key scope 또는 Operator 이상, ingest key 거절). environment 제한 key는 자기 environment만 쓴다.
         *     같은 Idempotency-Key·같은 본문은 처음 응답 + `Idempotent-Replayed: true`, 다른 본문은 409다. key가 달라도 같은 값(서비스 키·환경·version·commit·시각)이면 200과 기존 행이다.
         *     새 행은 tenant마다 분당 60건이다(429). 설명·메시지 같은 자유 텍스트는 받지 않는다(모르는 필드 400). 기록한 사람은 응답에 없다(감사에만).
         */
        post: operations["recordDeployment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/dashboards": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * dashboard 목록 (제목순, 요약만, ADR 0057)
         * @description dashboards.read(Viewer 이상). 항목에는 spec이 없다(제목·위젯 수·revision).
         */
        get: operations["listDashboards"];
        put?: never;
        /**
         * dashboard 생성 (D02 §14, ADR 0057)
         * @description dashboards.write(Developer 이상). 같은 Idempotency-Key·같은 본문은 처음 응답(201) + `Idempotent-Replayed: true`, 다른 본문은 409다.
         *     형식 오류 400, 아직 지원하지 않는 의미(histogram 위젯·team 변수·or 등 filter)뿐이면 422, 본문 256 KiB 초과 413. 최대 50 위젯.
         */
        post: operations["createDashboard"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/dashboards/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description dashboard id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        /**
         * dashboard 단건 (정규형 spec, ADR 0057)
         * @description dashboards.read. 없는·다른 tenant·삭제된 dashboard는 같은 404다.
         */
        get: operations["getDashboard"];
        /**
         * dashboard 수정 (If-Match 필수, D02 §14, ADR 0057)
         * @description dashboards.write. If-Match가 없으면 428, 현재 revision과 다르면 412다. 본문은 DashboardSpec 전체다.
         */
        put: operations["updateDashboard"];
        post?: never;
        /**
         * dashboard 삭제 (tombstone, ADR 0057)
         * @description dashboards.write. If-Match는 선택이다 — 있으면 현재 revision이어야 한다(아니면 412).
         */
        delete: operations["deleteDashboard"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * OIDC 로그인 시작 (D04 §02)
         * @description IdP authorization URL로 302한다(Authorization Code + PKCE S256, state·nonce). state·nonce·verifier는 서버 key로 봉인한
         *     `__Host-mt_login` cookie(10분)에 둔다. IdP를 쓸 수 없으면 `/login?error=unavailable`로 303한다.
         */
        get: operations["authLogin"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/callback": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * OIDC callback
         * @description state를 봉인 cookie와 비교하고, code를 verifier와 함께 바꾸고, ID token(서명·issuer·audience·만료·nonce)을 검증한다.
         *     membership이 있으면 session cookie(`__Host-mt_session`, Secure·HttpOnly·SameSite=Lax)를 쓰고 return_to로 303한다.
         *     실패는 `/login?error=state_mismatch|idp_error|token_invalid|no_membership|unavailable`로 303한다(IdP 문구는 옮기지 않는다).
         *     가입(JIT)으로 membership을 만들지 않는다.
         */
        get: operations["authCallback"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/session": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * 지금 session (사용자·조직·역할·CSRF token)
         * @description session cookie로만 부른다. 변경 요청은 `X-CSRF-Token`에 `csrf_token`을 실어야 한다.
         */
        get: operations["getSession"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/step-up": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * MFA step-up 시작 (ADR 0066)
         * @description 지금 session 사용자에게 IdP 재인증(prompt=login, max_age=0, 설정 시 acr_values)을 요구하는 authorization URL을 돌려준다.
         *     화면은 그 URL로 이동한다. POST라 CSRF token·Origin이 맞아야 한다(다른 사이트가 재인증을 시키지 못하게).
         *     callback은 같은 session cookie·같은 사용자·재인증 시작 뒤 5분 안의 auth_time·MFA 증거(설정한 acr 목록 중 하나, 없으면
         *     amr의 MFA)일 때만 step-up을 기록하고 return_to로 303한다. 실패는 `/login?error=step_up_rejected&return_to=…`
         *     (제어 DB 장애는 `error=unavailable`)이고 session은 그대로다. step-up은 15분 유효하다(ADR 0015 §2).
         *     민감 작업(멤버·key·삭제)의 403에 `details.step_up_required: true`가 오면 이 경로로 시작한다.
         */
        post: operations["authStepUp"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/logout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** 로그아웃 (session 폐기, cookie 삭제) */
        post: operations["logout"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/session/tenant": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * 다른 membership 조직으로 바꾸기
         * @description 새 session(새 token)을 만들고 이전 session은 폐기한다. member가 아닌 조직은 403이다.
         */
        post: operations["switchSessionTenant"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/members": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * 멤버 목록 (user_id 순, ADR 0067)
         * @description members.read(Tenant Admin·Security Auditor). step-up은 필요 없다.
         */
        get: operations["listMembers"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/members/{user_id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description 멤버의 user_id(`oidc:<issuer hash>:<sub>`, URL 인코딩) */
                user_id: string;
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * 멤버 빼기 (ADR 0067)
         * @description members.manage(step-up 필요). 그 사용자의 이 조직 session과 그가 만든 대기 중 초대를 함께 끝낸다.
         *     그 사용자가 발급한 API key는 무효가 된다(ADR 0015 §1). 조직의 마지막 Tenant Admin은 뺄 수 없다(409).
         *     If-Match가 있으면 지금 revision이어야 한다(412).
         */
        delete: operations["removeMember"];
        options?: never;
        head?: never;
        /**
         * 멤버 역할 바꾸기 (ADR 0067)
         * @description members.manage — Tenant Admin이고 15분 안에 MFA step-up을 했어야 한다(없으면 403 `details.step_up_required: true`, ADR 0066).
         *     API key로는 할 수 없다. 조직의 마지막 Tenant Admin은 내릴 수 없다(409). 같은 역할이면 바뀌지 않는다.
         *     If-Match(목록의 `revision`)가 없으면 428, 다르면 412다. 다음 요청부터 그 사용자의 session·API key에 반영된다.
         *     Tenant Admin에서 내려가면 그가 만든 대기 중 초대가 함께 폐기된다.
         */
        patch: operations["updateMember"];
        trace?: never;
    };
    "/api/v1/invitations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * 대기 중 초대 목록 (만든 순, 최대 50, ADR 0067)
         * @description members.read. 수락·폐기·만료된 초대와 token은 보이지 않는다. 한 쪽뿐이라 `next_cursor`는 항상 null이다.
         */
        get: operations["listInvitations"];
        put?: never;
        /**
         * 초대 링크 만들기 (ADR 0067)
         * @description members.manage(step-up 필요). 7일 동안 한 번 쓸 수 있는 링크를 201 응답의 `invitation_url`로 한 번만 준다(token은 URL fragment).
         *     tenant_admin으로는 초대하지 않는다 — 가입 뒤 관리자가 역할을 올린다. 대기 중 초대는 조직마다 50개까지다(넘으면 409).
         *     같은 Idempotency-Key의 재생 응답에는 링크가 없고 `meta.warnings`에 `invitation_url_not_replayed`가 있다.
         */
        post: operations["createInvitation"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/invitations/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * 초대 폐기 (ADR 0067)
         * @description members.manage(step-up 필요). 없거나 이미 수락·폐기·만료된 초대는 404다.
         */
        delete: operations["revokeInvitation"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/invitation": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * 초대 수락 시작 (ADR 0067)
         * @description 초대 페이지(`/invite#…`)가 fragment의 token을 본문으로 보낸다(URL·서버 로그에 token이 남지 않게). 초대를 쓸 수 있으면
         *     IdP 로그인 URL과 들어갈 조직·역할을 돌려주고(화면이 확인을 받은 뒤 이동), 로그인 state(봉인 cookie)에 token hash를 둔다. callback은 IdP 사용자로 초대를 수락하고
         *     그 조직의 session을 만든다(이미 멤버면 역할은 그대로). 실패는 `/login?error=invitation_invalid`다.
         *     로그인 전이라 session이 없다 — JSON 본문만 받고 Origin이 화면 origin이어야 한다(아니면 403).
         */
        post: operations["authStartInvitation"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/keys": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * API key 목록 (최신순, 최대 1,000, ADR 0069)
         * @description keys.read(Tenant Admin). 원문·hash는 없다. 폐기·만료된 key도 보인다. 한 쪽뿐이라 `next_cursor`는 항상 null이다.
         */
        get: operations["listKeys"];
        put?: never;
        /**
         * API key 발급 (ADR 0069)
         * @description keys.manage — Tenant Admin이고 15분 안에 MFA step-up을 했어야 한다(없으면 403 `details.step_up_required: true`). API key로는 할 수 없다.
         *     원문 token을 201 응답의 `token`으로 한 번만 준다. 같은 Idempotency-Key의 재생 응답에는 token이 없고 `meta.warnings`에 `token_not_replayed`가 있다.
         *     - ingest: scope는 ingest.*, environment 1개 이상(D04 §02). OTLP 수집에만 쓴다.
         *     - api: 조회·관리 API용. scope는 발급자가 가진 권한 안이어야 하고(아니면 403), 쓸 때마다 발급자의 현재 역할과 교집합이다(ADR 0015 §1).
         *       멤버·key 관리와 삭제(step-up action)는 줄 수 없다.
         *     수명은 1–365일이다(만료 없는 key는 없다). 살아 있는 key는 조직마다 100개까지다(넘으면 409).
         */
        post: operations["createKey"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/keys/{key_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * API key 폐기 (ADR 0069)
         * @description keys.manage(step-up 필요). `grace_seconds`(기본 0, 최대 86,400) 뒤부터 무효다 — 교체 때 새 key를 배포하는 동안
         *     두 key를 최대 24시간 겹친다(D04 §02). 이미 그 시각 전에 폐기된 key는 그대로 둔다(멱등). 없거나 다른 조직의 key는 404다.
         *     인증은 요청마다 저장소를 보므로 폐기 시각이 지나면 바로 막힌다.
         */
        delete: operations["revokeKey"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        ErrorBody: {
            error: components["schemas"]["Error"];
        };
        /**
         * @description 오류 envelope (D02 §12, §19). SQL·stack·다른 tenant 존재는 담지 않는다.
         *     status와 code: 400·413 INVALID_ARGUMENT, 401 UNAUTHENTICATED, 403 FORBIDDEN, 404 NOT_FOUND, 409 CONFLICT, 410 EXPIRED,
         *     412 REVISION_MISMATCH, 428 INVALID_ARGUMENT(field `If-Match`), 422 INVALID_ARGUMENT·QUERY_BUDGET_EXCEEDED, 429 RATE_LIMITED, 500 INTERNAL, 503 UNAVAILABLE,
         *     504 QUERY_TIMEOUT (계약 시험이 강제한다).
         */
        Error: {
            /** @enum {string} */
            code: "INVALID_ARGUMENT" | "UNAUTHENTICATED" | "FORBIDDEN" | "NOT_FOUND" | "EXPIRED" | "CONFLICT" | "REVISION_MISMATCH" | "RATE_LIMITED" | "UNAVAILABLE" | "QUERY_TIMEOUT" | "QUERY_BUDGET_EXCEEDED" | "INTERNAL";
            message: string;
            request_id: string;
            retryable: boolean;
            /** @description code별 부가 정보. INVALID_ARGUMENT는 `field_violations`, 예산 초과는 한도 값(`max_range_seconds` 등). */
            details?: {
                field_violations?: {
                    field: string;
                    reason: string;
                }[];
            } & {
                [key: string]: unknown;
            };
        };
        /** @description 조회 응답 meta (D02 §19). 계산하지 않는 값은 null이다 — 0이나 정상값으로 채우지 않는다. */
        QueryMeta: {
            request_id: string;
            schema_version: number;
            partial: boolean;
            failed_shards: string[];
            /** Format: date-time */
            watermark: string | null;
            sampled: boolean | null;
            coverage: number | null;
            resolution_seconds: number | null;
            scan_bytes: number | null;
            warnings: string[];
        };
        /** @description 관리 API 응답 meta(조회·쓰기 공통). `warnings`는 처리는 됐지만 알릴 점이고, 없으면 빈 배열이다. */
        ControlMeta: {
            request_id: string;
            schema_version: number;
            warnings: string[];
        };
        /** @description 다음 page cursor. 더 없으면 null. */
        NextCursor: string | null;
        /** @description 소문자 hex 32자 */
        TraceID: string;
        /** @description 소문자 hex 16자 */
        SpanID: string;
        /** @description OTel 속성(타입 보존, key는 속성 이름). JSON에 없는 NaN·±Inf는 문자열 "NaN"·"+Inf"·"-Inf"다. */
        AttributeMap: {
            [key: string]: unknown;
        };
        Trace: {
            trace_id: components["schemas"]["TraceID"];
            spans: components["schemas"]["TraceSpan"][];
            span_count: number;
            /** @description 관측 범위 안의 구조가 완결됐는지. source의 모든 span 수집을 증명하지 않는다 (D02 §22). */
            complete: boolean;
            reasons: ("missing_root" | "missing_parent" | "span_limit_reached" | "payload_undecodable")[];
            /** Format: date-time */
            last_updated_at: string;
        };
        TraceSpan: {
            trace_id: components["schemas"]["TraceID"];
            span_id: components["schemas"]["SpanID"];
            /** @description root면 null */
            parent_span_id: components["schemas"]["SpanID"] | null;
            /** Format: uuid */
            service_id: string;
            service_name: string;
            /** @description resource에 없으면 null */
            environment: string | null;
            name: string;
            kind: string;
            status_code: string;
            status_message: string;
            /** Format: date-time */
            start_time: string;
            /** Format: date-time */
            end_time: string;
            duration_ns: number;
            attributes: components["schemas"]["AttributeMap"];
            resource_attributes: components["schemas"]["AttributeMap"];
            events: {
                name: string;
                /** Format: date-time */
                time: string;
                attributes: components["schemas"]["AttributeMap"];
            }[];
            links: {
                trace_id: components["schemas"]["TraceID"];
                span_id: components["schemas"]["SpanID"];
                attributes: components["schemas"]["AttributeMap"];
            }[];
        };
        /** @description [from, to), RFC3339 UTC */
        TimeRange: {
            /** Format: date-time */
            from: string;
            /** Format: date-time */
            to: string;
        };
        /**
         * @description filter AST (D02 §15). `and`·`or`는 `args`, 나머지는 `field`·`value`를 쓴다. 깊이 4·조건 20·`in` 값 100 이하.
         *     field·연산자는 signal별 catalog가 정한다(log: service_id, service.name, severity_number, trace_id, span_id, body, attributes.<key>).
         */
        FilterNode: {
            /** @enum {string} */
            op: "and" | "or" | "eq" | "neq" | "in" | "exists" | "gt" | "gte" | "lt" | "lte" | "contains";
            args?: components["schemas"]["FilterNode"][];
            field?: string;
            value?: unknown;
        };
        /** @description 배포 이벤트 입력(D03 §12). 자유 텍스트 필드는 없다. 길이 상한은 byte 기준이고(`maxLength`보다 먼저 닿을 수 있다), 제어·서식 문자는 거절한다. */
        DeploymentInput: {
            service: {
                name: string;
                namespace?: string;
            };
            environment: string;
            version: string;
            commit?: string;
            /**
             * Format: date-time
             * @description 생략하면 수신 시각. 수신 시각 − 30일 ~ + 5분.
             */
            timestamp?: string;
        };
        /** @description 배포 이벤트. 기록한 사람은 없다(감사에만, ADR 0076). */
        Deployment: {
            /** Format: uuid */
            id: string;
            /** @description 빈 값이면 namespace 없음 */
            service_namespace: string;
            service_name: string;
            environment: string;
            version: string;
            /** @description git sha(소문자 hex). 없으면 null */
            commit: string | null;
            /** Format: date-time */
            occurred_at: string;
            /** Format: date-time */
            recorded_at: string;
            /** @enum {string} */
            source: "api";
        };
        /** @description 집계 요청 (ADR 0074 §1). `range`·`filter`는 검색과 같다(생략하면 최근 15분). projection·order·limit·cursor는 없다. */
        AggregateRequest: {
            /**
             * @description 경로와 같아야 한다(생략 가능).
             * @enum {string}
             */
            signal?: "logs" | "traces";
            range?: components["schemas"]["TimeRange"];
            filter?: components["schemas"]["FilterNode"];
            facets?: {
                /** @description traces: `root_service_id`, `has_error`, `root_service_version`. logs: `service`, `severity`, `service.version`, `k8s.pod`, `attributes.<key>`. 따로 세는 facet(`attributes.<key>`·`k8s.pod`)은 요청당 2개(ADR 0074·0075). */
                field: string;
                /** @description 생략하면 10 */
                top_n?: number;
            }[];
            /** @description true면 시간 히스토그램 */
            histogram?: boolean;
            allow_partial?: boolean;
        };
        AggregateData: {
            /** @description 저장된 trace(표본)·log 수. 요청 수가 아니다. */
            total: number;
            histogram: components["schemas"]["AggregateHistogram"] | null;
            facets: components["schemas"]["AggregateFacet"][];
        };
        /** @description 서버가 고른 간격(≈60칸). 첫·끝 칸은 범위로 잘린다. 전체 filter로 센다. */
        AggregateHistogram: {
            step_seconds: number;
            buckets: components["schemas"]["AggregateBucket"][];
        };
        /** @description 칸 하나. `count`가 null이면 `reason`(future — 수신 snapshot 이후)이다. 0은 "저장된 행 없음"이지 수집 공백·보존 만료를 구별하지 않는다. `incomplete`면 수집 지연으로 더 들어올 수 있다. */
        AggregateBucket: {
            /** Format: date-time */
            start: string;
            /** Format: date-time */
            end: string;
            count: number | null;
            /** @description traces만. 표본의 오류 trace 수 — 비율로 쓰지 않는다. */
            error_count?: number;
            /** @description logs만. 심각도 묶음별 수. */
            by_severity?: {
                unspecified?: number;
                trace?: number;
                debug?: number;
                info?: number;
                warn?: number;
                error?: number;
                fatal?: number;
            };
            incomplete: boolean;
            reason: "future" | null;
        };
        /** @description facet 하나. `values`가 null이면 `reason`이 있다(근사 값으로 바꾸지 않는다). 합 Σvalues + other_count + missing_count는 이 facet의 filter로 센 전체다. */
        AggregateFacet: {
            field: string;
            values: {
                value: string;
                count: number;
                /** @description 같은 문자열의 다른 대상을 가르는 맥락(ADR 0075). 버전 facet은 `service_id`, pod facet은 `k8s.namespace.name`. 맥락 값이 없으면 key를 생략한다(값 없음). */
                context?: {
                    [key: string]: string;
                };
            }[] | null;
            other_count: number | null;
            missing_count: number | null;
            reason: ("too_many_values" | "budget_exceeded" | "timeout") | null;
            /** @description 이 facet이 소유한 조건을 빼고 셌다 — 합이 total과 다르다. */
            excludes_own_filter: boolean;
        };
        /** @description QuerySpec (D02 §19). `range`를 생략하면 최근 15분이다(다음 page도 첫 page 시각 기준). */
        SearchRequest: {
            /**
             * @description `metrics`는 MetricSearchRequest 본문이다(`POST /query`만).
             * @enum {string}
             */
            signal?: "logs" | "traces" | "errors";
            range?: components["schemas"]["TimeRange"];
            filter?: components["schemas"]["FilterNode"];
            /** @description 결과 field 부분집합. 생략하면 전부. */
            projection?: string[];
            order?: {
                /** @enum {string} */
                field: "time" | "start_time";
                /** @enum {string} */
                direction?: "desc";
            }[];
            limit?: number;
            cursor?: string;
            allow_partial?: boolean;
        };
        /** @description log 결과 행. `projection`의 field만 담는다. 없는 trace·span ID는 null이다. */
        LogRow: {
            /** Format: date-time */
            time?: string;
            event_id?: string;
            /** Format: uuid */
            service_id?: string;
            severity_number?: number;
            trace_id?: components["schemas"]["TraceID"] | null;
            span_id?: components["schemas"]["SpanID"] | null;
            body?: string;
            attributes?: {
                [key: string]: string;
            };
            /** @description 승격한 resource 속성(ADR 0075). 없는 값은 null이다(속성이 없음·문자열 아님·255 byte 초과·redaction 표시). */
            resource_attributes?: {
                "service.version": string | null;
                "service.instance.id": string | null;
                "k8s.namespace.name": string | null;
                "k8s.pod.name": string | null;
            };
        };
        /** @description log·trace 검색 결과 (D02 §19 공통 성공 응답). 행은 `signal=logs`면 LogRow, `traces`면 TraceRow의 field다. */
        SearchResponse: {
            data: components["schemas"]["SearchRow"][];
            next_cursor: components["schemas"]["NextCursor"];
            meta: components["schemas"]["QueryMeta"];
        };
        /** @description 공통 검색의 metrics 본문 — MetricQueryRequest에 signal=metrics를 더한 것이다. */
        MetricSearchRequest: {
            /** @constant */
            signal: "metrics";
            range: components["schemas"]["TimeRange"];
            /** @description 0이나 생략이면 범위로 정한다 */
            step_seconds?: number;
            expression: components["schemas"]["MetricExpression"];
        };
        /** @description 공통 검색(`POST /query`)의 행. signal에 따라 LogRow 또는 TraceRow의 field만 담는다(`projection` 부분집합). */
        SearchRow: {
            /** Format: date-time */
            time?: string;
            event_id?: string;
            /** Format: uuid */
            service_id?: string;
            severity_number?: number;
            trace_id?: components["schemas"]["TraceID"] | null;
            span_id?: components["schemas"]["SpanID"] | null;
            body?: string;
            attributes?: {
                [key: string]: string;
            };
            /** Format: date-time */
            start_time?: string;
            duration_ms?: number;
            span_count?: number;
            has_error?: boolean;
            complete?: boolean;
            reasons?: ("missing_root" | "missing_parent" | "span_limit_reached")[];
            root_service?: string | null;
            /** Format: uuid */
            root_service_id?: string | null;
            root_name?: string | null;
            /** Format: date-time */
            last_updated_at?: string;
        };
        /** @description trace 검색 결과 행(trace 요약). `projection`의 field만 담는다. */
        TraceRow: {
            trace_id?: components["schemas"]["TraceID"];
            /** Format: date-time */
            start_time?: string;
            duration_ms?: number;
            span_count?: number;
            has_error?: boolean;
            complete?: boolean;
            reasons?: ("missing_root" | "missing_parent" | "span_limit_reached")[];
            /** @description 서비스 catalog에 없으면 null */
            root_service?: string | null;
            /** Format: uuid */
            root_service_id?: string | null;
            /** @description root span이 없으면 null */
            root_name?: string | null;
            /** @description root span의 service.version(ADR 0075). root가 없거나 버전이 없으면 null */
            root_service_version?: string | null;
            /** Format: date-time */
            last_updated_at?: string;
        };
        MetricQueryRequest: {
            range: components["schemas"]["TimeRange"];
            /** @description 0이나 생략이면 범위로 정한다 */
            step_seconds?: number;
            expression: components["schemas"]["MetricExpression"];
        };
        /**
         * @description metric 연산. counter는 rate·increase·sum, gauge는 avg·min·max, histogram은 percentile·count·hist_sum (ADR 0025·0042)
         * @enum {string}
         */
        MetricAggregation: "rate" | "increase" | "sum" | "avg" | "min" | "max" | "count" | "hist_sum" | "p50" | "p90" | "p95" | "p99";
        /** @description `filter`는 label 조건이다. 지금은 `and`와 `eq`만 실행한다(나머지는 422). */
        MetricExpression: {
            metric: string;
            aggregation: components["schemas"]["MetricAggregation"];
            filter?: components["schemas"]["FilterNode"];
            group_by?: string[];
        };
        MetricQueryResponse: {
            data: {
                series: components["schemas"]["MetricSeries"][];
                /**
                 * @description 계산에 쓴 rollup 해상도
                 * @enum {integer}
                 */
                source_window_seconds: 60 | 3600;
                range: components["schemas"]["TimeRange"];
            };
            meta: components["schemas"]["QueryMeta"];
        };
        MetricSeries: {
            labels: {
                [key: string]: string;
            };
            /** @description 단위가 섞였거나 모르면 null */
            unit: string | null;
            points: {
                /** Format: date-time */
                t: string;
                /** @description 값이 없으면 null(이유는 reason) */
                v: number | null;
                /** @enum {string} */
                reason?: "no_data" | "missing_baseline" | "not_applicable" | "bounds_mismatch" | "unit_conflict" | "type_conflict" | "pending";
                partial: boolean;
            }[];
            /** @description 값이 있는 step / 전체 step */
            completeness: number;
            missing: components["schemas"]["TimeRange"][];
            flags: string[];
        };
        MetricItem: {
            name: string;
            /** @description 같은 이름에 유형·단위가 다른 변형이 있다 */
            conflict: boolean;
            variants: {
                type: string;
                temporality: string;
                monotonic: boolean;
                unit: string;
                series: number;
                /** Format: date-time */
                last_seen: string;
                /** @description 이 유형에 쓸 수 있는 연산(rollup 조회가 지원하지 않는 유형이면 빈 배열) */
                aggregations: components["schemas"]["MetricAggregation"][];
            }[];
        };
        MetricLabelItem: {
            key: string;
            sources: string[];
            series: number;
        };
        /** @description 서비스 catalog 항목 (D02 §08). 모르는 값·사용자가 정하지 않은 값은 null이다. */
        Service: {
            /** Format: uuid */
            service_id: string;
            name: string;
            namespace: string;
            environment: string;
            language: string | null;
            /**
             * @description inactive는 24시간, archived는 30일 넘게 보지 못했다
             * @enum {string}
             */
            status: "active" | "inactive" | "archived";
            /** Format: date-time */
            first_seen: string;
            /** Format: date-time */
            last_seen: string;
            owner_team: string | null;
            repository_url: string | null;
            runbook_url: string | null;
            tier: string | null;
            tags: string[];
        };
        ServiceMapRequest: {
            range: components["schemas"]["TimeRange"];
            /** @description 이 environment의 서비스에서 나가는 edge만 */
            environment?: string;
            /** @description 이 서비스들에 닿는 edge만(source 또는 destination) */
            service_ids?: components["schemas"]["LowercaseUUID"][];
        };
        ServiceMapResponse: {
            data: {
                nodes: components["schemas"]["MapNode"][];
                edges: components["schemas"]["MapEdge"][];
                /** @description 상한(500 node·2,000 edge)을 넘어 뺀 수 */
                omitted_count: {
                    nodes: number;
                    edges: number;
                };
                range: components["schemas"]["TimeRange"];
            };
            meta: components["schemas"]["QueryMeta"];
        };
        /**
         * @description `service`는 catalog 서비스(`node_id` = service_id)다. 나머지는 계측되지 않은 상대이고 environment마다 다른 node다
         *     (`node_id` = `db:<system>[/<namespace>]@<env>`, `queue:<system>@<env>`, `host:<등록 domain>|ip|internal@<env>`, `peer:<이름>@<env>`).
         *     외부 host는 전체 이름·IP를 담지 않는다. catalog와 맞지 않는 내부 host 이름은 `host:internal` 하나로 접는다.
         */
        MapNode: {
            node_id: string;
            /** @enum {string} */
            kind: "service" | "database" | "queue" | "external";
            name: string;
            /** Format: uuid */
            service_id: string | null;
            namespace: string | null;
            environment: string;
        };
        /** @description bucket 병합 분위수(ms). 경계 안 선형 보간이고, 마지막 경계를 넘으면 그 경계다. */
        MapLatency: {
            p50_ms: number | null;
            p95_ms: number | null;
            p99_ms: number | null;
        };
        MapEdge: {
            /** @description source node_id */
            source: string;
            /** @description destination node_id */
            destination: string;
            /** @enum {string} */
            connection: "rpc" | "messaging";
            /**
             * @description observed는 span 짝·client span 속성으로 본 호출, estimated는 이름(peer.service·내부 host)만 맞춘 서비스
             * @enum {string}
             */
            confidence: "observed" | "estimated";
            /** @description 표본 호출 수. estimated는 null */
            requests: number | null;
            errors: number | null;
            /** @description rpc는 client가 본 시간, messaging은 consumer 처리 시간(짝이 없으면 publish 시간). 관측이 없거나 estimated면 null */
            latency: components["schemas"]["MapLatency"] | null;
            /** @description messaging의 큐 대기(consumer 시작 − producer 끝). 그 밖은 null */
            queue_wait: components["schemas"]["MapLatency"] | null;
            /** Format: date-time */
            last_seen: string;
        };
        SessionResponse: {
            data: {
                /** @description oidc:<issuer hash>:<sub> (ADR 0064) */
                user_id: string;
                /** @description ID token의 name claim. 없으면 null */
                display_name: string | null;
                /** Format: uuid */
                tenant_id: string;
                /** @description 조직 표시 이름(URL /o/{org}에 쓰는 소문자). 없으면 null — 화면은 tenant_id를 쓴다. 서버는 늘 보낸다(v1 additive라 required가 아님) */
                tenant_name?: string | null;
                role: components["schemas"]["Role"];
                memberships: {
                    /** Format: uuid */
                    tenant_id: string;
                    tenant_name?: string | null;
                    role: components["schemas"]["Role"];
                }[];
                csrf_token: string;
                /**
                 * Format: date-time
                 * @description 활동이 없으면 이때 끝난다(30분
                 */
                idle_expires_at: string;
                /**
                 * Format: date-time
                 * @description 활동과 무관하게 이때 끝난다(12시간)
                 */
                expires_at: string;
                /**
                 * Format: date-time
                 * @description MFA step-up이 끝나는 시각(15분). 없거나 지났으면 null — 민감 작업 전 /auth/step-up (ADR 0066)
                 */
                step_up_expires_at?: string | null;
            };
            meta: components["schemas"]["ControlMeta"];
        };
        /**
         * @description 조직 역할 (D04 §01)
         * @enum {string}
         */
        Role: "viewer" | "developer" | "operator" | "tenant_admin" | "security_auditor";
        /** @description 소문자 UUID */
        LowercaseUUID: string;
        /** @description label key → 값 */
        LabelMap: {
            [key: string]: string;
        };
        /** @description group 상태 → group 수 */
        StateCountMap: {
            [key: string]: number;
        };
        /** @description 임의 JSON 객체 */
        JSONObject: {
            [key: string]: components["schemas"]["JSONValue"];
        };
        /** @description 임의 JSON 값 (객체 key는 모두 허용) */
        JSONValue: {
            [key: string]: components["schemas"]["JSONValue"];
        };
        /** @description 감사 이벤트 (ADR 0034). details는 작성 시 PII·secret을 넣지 않은 저장값 그대로다. */
        AuditEvent: {
            id: string;
            /** Format: date-time */
            occurred_at: string;
            /** @enum {string} */
            category: "operations" | "security";
            action: string;
            /** @enum {string} */
            actor_kind: "user" | "api_key" | "ingest_key" | "system" | "operator";
            /** @description operator 행은 `montracer-operator` */
            actor_id: string;
            resource_type: string;
            resource_id: string;
            request_id: string | null;
            details: components["schemas"]["JSONObject"];
        };
        /** @description 정규형 label 조건 AST (and / eq만, 깊이 4, leaf 20). 빈 field·value·args는 생략된다. */
        LabelFilter: {
            /** @enum {string} */
            op: "and" | "eq";
            field?: string;
            value?: string;
            args?: components["schemas"]["LabelFilter"][];
        };
        /** @description 요청의 label 조건 AST. and는 args만, eq는 field와 value. 다른 op(or·not·in 등)는 422다. */
        LabelFilterInput: {
            op: string;
            field?: string;
            value?: string | null;
            args?: components["schemas"]["LabelFilterInput"][] | null;
        };
        /**
         * @description MonitorSpec 요청 (D02 §14, ADR 0049). 모르는 field는 400이다. 정규형(MonitorSpec)을 그대로 다시 보낼 수 있다.
         *     종류별 규칙(error_ratio의 threshold 0~1·aggregation 금지·minimum_requests, window·for·after_seconds의 evaluation 배수)은 서버가 검증한다.
         */
        MonitorSpecInput: {
            /** @description 앞뒤 공백을 뺀 1..200자 */
            name: string;
            /** @description 기본 true */
            enabled?: boolean | null;
            query: {
                /** @enum {string} */
                kind: "metric" | "error_ratio";
                /** @description metric은 필수(1..256 byte). error_ratio는 생략 또는 http.server.request.duration */
                metric?: string | null;
                /**
                 * @description metric만 (필수). error_ratio는 null이거나 생략
                 * @enum {string|null}
                 */
                aggregation?: "rate" | "increase" | "sum" | "avg" | "min" | "max" | "count" | "hist_sum" | "p50" | "p90" | "p95" | "p99" | null;
                filter?: components["schemas"]["LabelFilterInput"] | null;
                group_by?: string[] | null;
            };
            window_seconds: number;
            /** @enum {integer} */
            evaluation_seconds: 30 | 60 | 300;
            condition: {
                /** @enum {string} */
                operator: "gt" | "gte" | "lt" | "lte";
                threshold: number;
            };
            /** @description error_ratio만 (기본 100) */
            minimum_requests?: number | null;
            for_seconds: number;
            /**
             * @description D02 §17로 2 고정. 다른 값은 422
             * @enum {integer|null}
             */
            recovery_evaluations?: 2 | null;
            /** @description 결측 정책 (필수, 결측을 OK로 보는 선택지는 없다). 문자열 "no_data" / "alert_after_<초>s" 또는 객체 */
            no_data: string | {
                /** @enum {string} */
                action: "no_data" | "alert";
                /** @description alert만 (필수, window_seconds..86400) */
                after_seconds?: number | null;
            };
            notification_policy_id?: components["schemas"]["LowercaseUUID"] | null;
        };
        /** @description 정규형 MonitorSpec. 기본값을 모두 채운 명시적 JSON이다 (ADR 0049). */
        MonitorSpec: {
            name: string;
            enabled: boolean;
            query: {
                /** @enum {string} */
                kind: "metric" | "error_ratio";
                metric: string;
                /**
                 * @description error_ratio는 null
                 * @enum {string|null}
                 */
                aggregation: "rate" | "increase" | "sum" | "avg" | "min" | "max" | "count" | "hist_sum" | "p50" | "p90" | "p95" | "p99" | null;
                filter: components["schemas"]["LabelFilter"] | null;
                group_by: string[];
            };
            window_seconds: number;
            /** @enum {integer} */
            evaluation_seconds: 30 | 60 | 300;
            condition: {
                /** @enum {string} */
                operator: "gt" | "gte" | "lt" | "lte";
                threshold: number;
            };
            /** @description error_ratio만, 그 밖은 null */
            minimum_requests: number | null;
            for_seconds: number;
            recovery_evaluations: number;
            no_data: {
                /** @enum {string} */
                action: "no_data" | "alert";
                /** @description alert만, 그 밖은 null */
                after_seconds: number | null;
            };
            notification_policy_id: components["schemas"]["LowercaseUUID"] | null;
        };
        Monitor: {
            id: components["schemas"]["LowercaseUUID"];
            name: string;
            enabled: boolean;
            revision: number;
            spec: components["schemas"]["MonitorSpec"];
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            updated_at: string;
            created_by: string;
            updated_by: string;
            /** @description 지금 상태 요약 (목록·단건만). 쓰기 응답과 상태 권한이 없을 때(status_forbidden)는 null */
            status: components["schemas"]["MonitorStatus"] | null;
        };
        /** @description 상태 요약. 평가된 적 없음·꺼짐·결측·오류를 OK와 구분한다 (계약 6). stale은 평가가 멈췄다는 뜻이다. */
        MonitorStatus: {
            /** @enum {string} */
            state: "ALERT" | "EVALUATION_ERROR" | "NO_DATA" | "RECOVERING" | "PENDING" | "OK" | "NOT_EVALUATED" | "DISABLED";
            groups_by_state: components["schemas"]["StateCountMap"];
            last_evaluation: components["schemas"]["MonitorEvaluation"] | null;
            stale: boolean;
            /**
             * Format: date-time
             * @description 요약 상태와 같은 group 중 가장 이른 상태 시작 시각(ADR 0073). 하나라도 모르거나 요약이 group에서 오지 않았으면(평가 전·꺼짐·group 없는 결측·실패) null
             */
            state_since?: string | null;
        };
        MonitorEvaluation: {
            /** Format: date-time */
            slot: string;
            /** @enum {string} */
            status: "evaluated" | "no_data" | "error";
            reason: string | null;
            /** Format: date-time */
            window_start: string | null;
            /** Format: date-time */
            window_end: string | null;
            groups: number;
            alerting: number;
            duration_ms: number;
        };
        MonitorGroup: {
            group_hash: string;
            labels: components["schemas"]["LabelMap"];
            /** @enum {string} */
            state: "OK" | "PENDING" | "ALERT" | "RECOVERING" | "NO_DATA" | "EVALUATION_ERROR";
            episode_id: string | null;
            episode_reason: string | null;
            /** Format: date-time */
            violation_since: string | null;
            /** Format: date-time */
            nodata_since: string | null;
            /** Format: date-time */
            last_window_end: string | null;
            last_value: number | null;
            last_reason: string | null;
            /** Format: date-time */
            updated_at: string;
            /**
             * Format: date-time
             * @description 이 상태가 된 시각(ADR 0073). 열을 더하기 전의 행은 null(모름). 옛 서버는 보내지 않는다
             */
            state_since?: string | null;
            /** @description 마지막 평가의 요청 수(error_ratio만, ADR 0077). 요청 부족이면 그 요청 수다. 그 밖과 열을 더하기 전의 행은 null. 옛 서버는 보내지 않는다 */
            last_requests?: number | null;
        };
        /** @description 서비스 하나의 합친 monitor 상태 (ADR 0073) */
        ServiceHealth: {
            /** @description null이면 이름으로만 맞춘 기여(같은 이름의 모든 namespace에 걸린다). 빈 문자열은 namespace 속성이 없던 요청의 group */
            service_namespace: string | null;
            service_name: string;
            /** @description null이면 전체 환경 monitor만 걸린 행. 빈 문자열은 환경 속성이 없던 요청의 group(환경 미지정) */
            environment: string | null;
            /** @description ALERT·EVALUATION_ERROR·NO_DATA·RECOVERING·PENDING·OK·NOT_EVALUATED (모르는 값은 가장 나쁘게 본다) */
            state: string;
            /** @description 걸린 monitor 중 하나라도 평가가 멈췄다. 멈춘 정상은 정상으로 보이지 않는다 */
            stale: boolean;
            /** Format: date-time */
            state_since: string | null;
            monitor_count: number;
            name_only: boolean;
            includes_all_environment_monitors: boolean;
            /** @description monitor·group을 상한에서 잘라 일부만 반영했다. 정상·진행 중 상태는 실제보다 덜 나쁠 수 있다 — 화면은 확인할 수 없음으로 보인다 */
            partial: boolean;
            /** @description 나쁜 순 최대 5개 */
            monitors: components["schemas"]["ServiceHealthMonitor"][];
        };
        ServiceHealthMonitor: {
            id: string;
            name: string;
            state: string;
            stale: boolean;
            all_environments: boolean;
        };
        /** @description ControlMeta + truncated (상한에서 잘렸는지) */
        MonitorGroupsMeta: {
            request_id: string;
            schema_version: number;
            warnings: string[];
            truncated: boolean;
        };
        MonitorTransition: {
            /** Format: date-time */
            at: string;
            group_hash: string;
            labels: components["schemas"]["LabelMap"];
            from: string;
            /** @description 정의 변경으로 끝난 상태는 null */
            to: string | null;
            opened: boolean;
            closed: boolean;
            episode_id: string | null;
            reason: string | null;
            value: number | null;
        };
        MonitorNotification: {
            id: string;
            policy_id: string;
            /**
             * @description 지금 값은 `alert.opened`·`alert.resolved`·`alert.renotified`다. 이전 control-api(롤백)는 재알림을 저장 종류
             *     그대로(`alert.renotified.<n>`) 줄 수 있다 — client는 모르는 값을 원문으로 보인다.
             */
            event_type: string;
            /** @description 재알림 번호(1..3), 그 밖은 null */
            renotify_sequence: number | null;
            group_hash: string;
            episode_id: string;
            /** @enum {string} */
            status: "pending" | "delivered" | "failed" | "canceled";
            attempts: number;
            last_status_code: number | null;
            last_error: string | null;
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            finished_at: string | null;
        };
        MonitorTimeline: {
            /** Format: date-time */
            from: string;
            /** Format: date-time */
            to: string;
            evaluations: components["schemas"]["MonitorEvaluation"][];
            transitions: components["schemas"]["MonitorTransition"][];
            notifications: components["schemas"]["MonitorNotification"][];
            evaluations_truncated: boolean;
            transitions_truncated: boolean;
            notifications_truncated: boolean;
            values?: components["schemas"]["MonitorTimelineValues"];
        };
        /**
         * @description 값 시계열의 칸 하나(ADR 0077). `value`는 칸에서 조건 방향으로 **가장 나쁜 값**이다(gt·gte 최대, lt·lte 최소). 평균이 아니다.
         *     `evaluations`는 값이 있던 시점 + `missing` + `errors`다. 값이 없는 칸을 0이나 정상으로 보이지 않는다(계약 6).
         */
        MonitorValuePoint: {
            /**
             * Format: date-time
             * @description 칸의 첫 평가 시점(dry-run은 window 끝, timeline은 평가 slot)
             */
            start: string;
            /**
             * Format: date-time
             * @description 칸의 마지막 평가 시점
             */
            end: string;
            value: number | null;
            /** @description 그 값(값이 없으면 그 사유)을 낸 시점의 요청 수. error_ratio만. 칸의 합이 아니다 */
            requests: number | null;
            /** @description 그 값을 일부 window만으로 계산했다 */
            partial: boolean;
            /** @description dry-run은 늘 1 이상이다. timeline은 새로 판정한 평가만 세므로 0일 수 있다(reason이 not_recorded 또는 repeated_window) */
            evaluations: number;
            /** @description 평가했지만 값이 없던 시점 수 */
            missing: number;
            /** @description 평가하지 못한 시점 수(조회 실패, group 상한 초과 등) */
            errors: number;
            /** @description 값이 전혀 없는 칸의 사유. 오류가 하나라도 있으면 오류 사유다 */
            reason: string | null;
        };
        MonitorValueSeries: {
            /** @description 칸 길이. 앞 점의 end와 다음 점의 start가 이보다 멀면 그 사이에 평가가 없었다 */
            bucket_seconds: number;
            points: components["schemas"]["MonitorValuePoint"][];
        };
        MonitorTimelinePoint: components["schemas"]["MonitorValuePoint"] & {
            /** @description 이미 판정한 window를 다시 평가한 수. 상태를 바꾸지 않았으므로 값에 넣지 않는다. 이것뿐인 칸의 reason은 repeated_window */
            repeated: number;
            /** @description 값을 기록하지 않는 worker(이 기능 전)가 한 평가 수. 값 없음이 아니다. 판정한 평가가 없는 칸의 reason은 not_recorded */
            unrecorded: number;
            revision: number;
            /** @description 값이나 사유를 낸 대표 group. monitor 전체의 결측·오류면 null */
            group_hash: string | null;
            /** @description 대표 group의 labels. 지금 상태가 없는 group(정의가 바뀌어 새로 시작했다)이면 null */
            labels: components["schemas"]["LabelMap"] | null;
        };
        /**
         * @description 평가할 때 판정에 쓴 값의 시계열(ADR 0077). `evaluations` 목록과 달리 기간 전체를 담는다.
         *     옛 서버는 보내지 않는다.
         */
        MonitorTimelineValues: {
            /** @description 칸 길이. 앞 점의 end와 다음 점의 start가 이보다 멀면 그 사이에 평가가 없었다 */
            bucket_seconds: number;
            points: components["schemas"]["MonitorTimelinePoint"][];
            /** @description 같은 정의로 평가한 구간(시간순) */
            revisions: {
                revision: number;
                /** Format: date-time */
                from: string;
                /** Format: date-time */
                to: string;
                /** @description 저장된 정의를 읽지 못하면 null */
                operator: string | null;
                threshold: number | null;
                /** @description 값의 정의(대상·계산·window·최소 요청·나쁜 방향)가 지금과 같다. false면 지금 값과 한 축에 그리지 않는다 */
                comparable: boolean;
            }[];
            /** @description 정의가 50번 넘게 바뀌어 앞 구간을 담지 않았다 */
            truncated: boolean;
        };
        /** @description 지난 24시간 재평가. evaluations가 0이면 reason이 있다. 결측·오류를 발화 없음과 섞지 않는다 (계약 6). */
        MonitorDryRun: {
            /**
             * Format: date-time
             * @description 첫 평가 시점(window 끝)
             */
            from: string | null;
            /**
             * Format: date-time
             * @description 마지막 평가 시점
             */
            to: string | null;
            warmup_seconds: number;
            /**
             * Format: date-time
             * @description rollup watermark
             */
            data_until: string | null;
            step_seconds: number;
            evaluations: number;
            coverage: {
                evaluated: number;
                no_data: number;
                error: number;
            };
            /** @description 발화 시간이 긴 순, 같으면 조건 방향으로 나쁜 값 순(값 없는 group은 뒤), key 순 (ADR 0077) */
            groups: components["schemas"]["MonitorDryRunGroup"][];
            groups_total: number;
            groups_omitted: number;
            /** @enum {string} */
            reason: "" | "no_watermark" | "stale_watermark" | "no_data";
        };
        MonitorDryRunGroup: {
            group_key: string;
            labels: components["schemas"]["LabelMap"];
            firing_intervals: {
                /** Format: date-time */
                start: string;
                /**
                 * Format: date-time
                 * @description dry-run 끝까지 열려 있으면 null
                 */
                end: string | null;
                /** @description violation | no_data */
                reason: string;
            }[];
            firing_intervals_omitted: number;
            firing_seconds: number;
            /** @enum {string} */
            final_state: "OK" | "PENDING" | "ALERT" | "RECOVERING" | "NO_DATA" | "EVALUATION_ERROR";
            evaluated: number;
            no_data: number;
            partial: number;
            /** Format: date-time */
            first_value_at: string | null;
            /** @description 기간 중 가장 큰 값. 조건이 lt·lte면 나쁜 쪽이 아니다 — worst_value를 쓴다 */
            max_value: number | null;
            /** @description 조건 방향으로 가장 나쁜 값(ADR 0077). 옛 서버는 보내지 않는다 */
            worst_value?: number | null;
            /** @description 값 시계열(ADR 0077). 앞 10개 group에만 있고 나머지는 null이다. 옛 서버는 보내지 않는다 */
            series?: components["schemas"]["MonitorValueSeries"] | null;
            last_value: number | null;
            /** @description 마지막 시점에 값이 없던 이유. 값이 있었으면 빈 문자열 */
            last_reason: string;
            transitions: number;
        };
        /** @description 생성 요청. 모르는 field는 400이다. 서명 secret은 서버가 만든다. */
        NotificationPolicyCreate: {
            /** @description 앞뒤 공백을 뺀 1..200자 */
            name: string;
            webhook: {
                /** @description https 절대 URL. 공인 주소만, 자격 증명·fragment 금지 (SSRF 방어) */
                url: string;
            };
            /** @description 기본 true */
            enabled?: boolean | null;
        };
        /** @description 수정 요청. webhook·enabled를 빼거나 null이면 저장된 값을 그대로 둔다 (ADR 0056). */
        NotificationPolicyUpdate: {
            /** @description 앞뒤 공백을 뺀 1..200자 */
            name: string;
            webhook?: {
                url: string;
            } | null;
            enabled?: boolean | null;
        };
        RotateSecretRequest: {
            /** @description 이전 secret을 함께 서명할 기간 (기본 86400, 0이면 바로 폐기) */
            previous_secret_expires_in_seconds?: number | null;
        } | null;
        NotificationPolicy: {
            id: components["schemas"]["LowercaseUUID"];
            name: string;
            enabled: boolean;
            revision: number;
            /** @description URL은 scheme·host만 보인다(path·query가 있으면 `/…`). 교체 겹침 기간에는 이전 secret id와 만료 시각이 있다. */
            webhook: {
                url: string;
                signing_key_id: string;
                previous_signing_key_id: string | null;
                /** Format: date-time */
                previous_signing_key_expires_at: string | null;
            };
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            updated_at: string;
            created_by: string;
            updated_by: string;
        };
        ApiKey: {
            key_id: string;
            name: string | null;
            /** @enum {string} */
            kind: "ingest" | "api";
            scopes: string[];
            /** @description 비어 있으면 environment 제한 없음(api key만) */
            environments: string[];
            /** @description 발급한 사용자 user_id */
            issued_by: string;
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            expires_at: string;
            /**
             * Format: date-time
             * @description 이 시각부터 무효. 미래면 교체 겹침 중
             */
            revoked_at: string | null;
            /** @description token 앞부분(`mta_<key_id>_…`). 비밀이 아니다 */
            token_hint: string;
        };
        /** @enum {string} */
        MemberRole: "viewer" | "developer" | "operator" | "tenant_admin" | "security_auditor";
        Member: {
            user_id: string;
            role: components["schemas"]["MemberRole"];
            /** @description 마지막 로그인 때 IdP name claim. 로그인한 적 없으면 null */
            display_name: string | null;
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            last_login_at: string | null;
            /** @description 요청한 사람 자신 */
            is_self: boolean;
            /** @description 역할 변경의 If-Match 값(D02 §20) */
            revision: number;
        };
        Invitation: {
            id: components["schemas"]["LowercaseUUID"];
            /** @enum {string} */
            role: "viewer" | "developer" | "operator" | "security_auditor";
            label: string | null;
            created_by: string;
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            expires_at: string;
        };
        NotificationPolicyResponse: {
            data: components["schemas"]["NotificationPolicy"];
            /** @description 생성(재생 제외)·secret 교체 응답에만 있다. 다시 볼 수 없다. */
            signing_secret?: string;
            meta: components["schemas"]["ControlMeta"];
        };
        NotificationTest: {
            id: components["schemas"]["LowercaseUUID"];
            policy_id: string;
            /** @enum {string} */
            status: "pending" | "delivered" | "failed" | "canceled";
            attempts: number;
            last_status_code: number | null;
            last_error: string | null;
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            finished_at: string | null;
        };
        /**
         * @description DashboardSpec 요청 (D05 §11). 모르는 field는 400이다. 정규형(DashboardSpec)을 그대로 다시 보낼 수 있다.
         *     위젯마다 layout 하나, 24열 안, 겹치지 않음, 변수 참조("$이름")는 그 변수 종류의 field eq에만 — 서버가 검증한다.
         */
        DashboardSpecInput: {
            /** @enum {integer|null} */
            version?: 1 | null;
            /** @description 앞뒤 공백을 뺀 1..200자 */
            title: string;
            /** @description 0..2000자 */
            description?: string | null;
            variables?: {
                name: string;
                /**
                 * @description team은 422
                 * @enum {string}
                 */
                kind: "environment" | "service";
                /** @description null이면 전체 */
                default?: string | null;
            }[] | null;
            layout?: {
                widget_id: string;
                x: number;
                y: number;
                w: number;
                h: number;
            }[] | null;
            widgets?: {
                id: string;
                /**
                 * @description histogram은 422
                 * @enum {string}
                 */
                kind: "time_series" | "stat" | "table" | "top_list" | "text";
                title?: string | null;
                unit?: string | null;
                /** @description 종류가 쓰지 않는 field는 400 (time_series stack, stat decimals, table·top_list decimals·limit·sort) */
                display?: {
                    stack?: boolean | null;
                    decimals?: number | null;
                    limit?: number | null;
                    /** @enum {string|null} */
                    sort?: "desc" | "asc" | null;
                } | null;
                time_override?: {
                    /** @enum {string} */
                    range: "15m" | "1h" | "4h" | "1d" | "7d";
                } | null;
                /** @description text 위젯은 없어야 하고 그 밖은 필수 */
                query?: {
                    metric?: string | null;
                    /** @enum {string|null} */
                    aggregation?: "rate" | "increase" | "sum" | "avg" | "min" | "max" | "count" | "hist_sum" | "p50" | "p90" | "p95" | "p99" | null;
                    filter?: components["schemas"]["LabelFilterInput"] | null;
                    group_by?: string[] | null;
                } | null;
                /** @description text 위젯만 (1..10000자, 글자 그대로 표시) */
                text?: string | null;
            }[] | null;
        };
        /** @description 정규형 DashboardSpec. 기본값을 모두 채운다. */
        DashboardSpec: {
            /** @enum {integer} */
            version: 1;
            title: string;
            description: string;
            variables: {
                name: string;
                /** @enum {string} */
                kind: "environment" | "service";
                default: string | null;
            }[];
            layout: {
                widget_id: string;
                x: number;
                y: number;
                w: number;
                h: number;
            }[];
            widgets: components["schemas"]["DashboardWidget"][];
        };
        DashboardWidget: {
            id: string;
            /** @enum {string} */
            kind: "time_series" | "stat" | "table" | "top_list" | "text";
            title: string;
            unit: string | null;
            /** @description 그 종류가 쓰는 field만 있다 (time_series stack, stat decimals, table·top_list decimals·limit·sort, text 없음) */
            display: {
                stack?: boolean;
                decimals?: number;
                limit?: number;
                /** @enum {string} */
                sort?: "desc" | "asc";
            };
            time_override: {
                /** @enum {string} */
                range: "15m" | "1h" | "4h" | "1d" | "7d";
            } | null;
            /** @description text 위젯은 null */
            query: {
                metric: string;
                aggregation: components["schemas"]["MetricAggregation"];
                filter: components["schemas"]["LabelFilter"] | null;
                group_by: string[];
            } | null;
            /** @description text 위젯만 */
            text: string | null;
        };
        /** @description 목록 항목 (spec 없음) */
        DashboardSummary: {
            id: components["schemas"]["LowercaseUUID"];
            title: string;
            revision: number;
            widget_count: number;
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            updated_at: string;
            created_by: string;
            updated_by: string;
        };
        Dashboard: {
            id: components["schemas"]["LowercaseUUID"];
            title: string;
            revision: number;
            widget_count: number;
            spec: components["schemas"]["DashboardSpec"];
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            updated_at: string;
            created_by: string;
            updated_by: string;
        };
    };
    responses: {
        /** @description 기록한 배포 이벤트(201 새 행, 200 같은 값의 기존 행) */
        DeploymentResult: {
            headers: {
                "Idempotent-Replayed": components["headers"]["IdempotentReplayed"];
                [name: string]: unknown;
            };
            content: {
                "application/json": {
                    data: components["schemas"]["Deployment"];
                    meta: components["schemas"]["ControlMeta"];
                };
            };
        };
        /** @description 집계 결과 (ADR 0074, next_cursor 없음) */
        AggregateResult: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": {
                    data: components["schemas"]["AggregateData"];
                    meta: components["schemas"]["QueryMeta"];
                };
            };
        };
        /** @description log 검색 결과 */
        LogSearchResult: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": {
                    data: components["schemas"]["LogRow"][];
                    next_cursor: components["schemas"]["NextCursor"];
                    meta: components["schemas"]["QueryMeta"];
                };
            };
        };
        /** @description trace 검색 결과 */
        TraceSearchResult: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": {
                    data: components["schemas"]["TraceRow"][];
                    next_cursor: components["schemas"]["NextCursor"];
                    meta: components["schemas"]["QueryMeta"];
                };
            };
        };
        /** @description 타입·문법 오류. `details.field_violations`에 field 경로가 있다 (INVALID_ARGUMENT). */
        BadRequest: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorBody"];
            };
        };
        /** @description 인증 실패 (UNAUTHENTICATED) */
        Unauthorized: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorBody"];
            };
        };
        /** @description 작업 권한 없음 (FORBIDDEN) */
        Forbidden: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorBody"];
            };
        };
        /** @description 없거나 볼 수 없는 자원 (NOT_FOUND). 다른 tenant·권한 밖과 구별하지 않는다. */
        NotFound: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorBody"];
            };
        };
        /** @description 상태 충돌, 같은 Idempotency-Key의 다른 본문 (CONFLICT) */
        Conflict: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorBody"];
            };
        };
        /** @description If-Match revision 불일치 (REVISION_MISMATCH). 최신을 다시 읽는다. */
        PreconditionFailed: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorBody"];
            };
        };
        /** @description If-Match가 없다 (INVALID_ARGUMENT, `details.field_violations[].field` = `If-Match`). revision 불일치(412)와 code로 구별된다. */
        PreconditionRequired: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorBody"];
            };
        };
        /**
         * @description 본문이 있는 쓰기 요청(POST·PUT·PATCH)의 Content-Type이 `application/json`(charset은 utf-8만)이 아니다
         *     (ADR 0060 §6 개정). browser form·text 요청으로 API를 부르지 못하게 하는 CSRF 심층 방어이기도 하다.
         *     code는 INVALID_ARGUMENT이고 field_violations에 Content-Type이 있다.
         */
        UnsupportedMediaType: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorBody"];
            };
        };
        /** @description 본문 크기 초과 */
        PayloadTooLarge: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorBody"];
            };
        };
        /** @description 지원하지 않는 의미, 실행 예산 초과 (INVALID_ARGUMENT, QUERY_BUDGET_EXCEEDED) */
        Unprocessable: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorBody"];
            };
        };
        /** @description tenant 동시 실행·quota 초과 (RATE_LIMITED) */
        TooManyRequests: {
            headers: {
                "Retry-After": components["headers"]["RetryAfter"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorBody"];
            };
        };
        /** @description 서버 결함 (INTERNAL) */
        Internal: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorBody"];
            };
        };
        /** @description 의존 서비스 실패 (UNAVAILABLE). `retryable`을 본다. */
        Unavailable: {
            headers: {
                "Retry-After": components["headers"]["RetryAfter"];
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorBody"];
            };
        };
        /** @description 조회 시간 초과 (QUERY_TIMEOUT) */
        QueryTimeout: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorBody"];
            };
        };
    };
    parameters: {
        /** @description session의 CSRF token(GET /api/v1/auth/session의 csrf_token) */
        CSRFToken: string;
        /** @description 구간 시작(포함), RFC3339 UTC */
        From: string;
        /** @description 구간 끝(제외), RFC3339 UTC */
        To: string;
        /** @description page 크기 (기본 100, 최대 1,000) */
        Limit: number;
        /** @description 앞 응답의 `next_cursor`(서명, 15분). 같은 조건·같은 권한에서만 쓸 수 있다. */
        Cursor: string;
        /** @description 쓰기 POST의 멱등 key(24시간). 같은 key에 다른 본문은 409다 (D02 §20). */
        IdempotencyKey: string;
        /** @description 읽은 revision의 ETag. 없으면 428, 다르면 412다 (D02 §20). */
        IfMatch: string;
    };
    requestBodies: never;
    headers: {
        /** @description 현재 revision. 수정·삭제의 If-Match에 그대로 쓴다. */
        ETag: string;
        /** @description session·로그인 state cookie(Secure·HttpOnly·SameSite=Lax, `__Host-` 접두어) */
        SetCookie: string;
        /** @description 만든 자원의 경로 또는 redirect 대상 */
        Location: string;
        /** @description 다시 시도할 때까지 기다릴 초 */
        RetryAfter: number;
        /**
         * @description 같은 Idempotency-Key의 저장된 응답을 다시 돌려줬으면 `true`. 본문은 처음 응답 그대로라 `meta.request_id`는 처음 요청의 값이고,
         *     header `X-Request-ID`는 이 요청의 값이다 (ADR 0060 §5).
         */
        IdempotentReplayed: "true";
    };
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    getTrace: {
        parameters: {
            query: {
                /** @description 구간 시작(포함), RFC3339 UTC */
                from: components["parameters"]["From"];
                /** @description 구간 끝(제외), RFC3339 UTC */
                to: components["parameters"]["To"];
                /** @description 이 서비스의 span만 */
                service_id?: string;
            };
            header?: never;
            path: {
                trace_id: components["schemas"]["TraceID"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description trace */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Trace"];
                        meta: components["schemas"]["QueryMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            422: components["responses"]["Unprocessable"];
            429: components["responses"]["TooManyRequests"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
            504: components["responses"]["QueryTimeout"];
        };
    };
    search: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SearchRequest"] | components["schemas"]["MetricSearchRequest"];
            };
        };
        responses: {
            /** @description 검색 결과. log·trace는 행 목록과 cursor, metrics는 `/query/metrics`와 같은 series다. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SearchResponse"] | components["schemas"]["MetricQueryResponse"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            422: components["responses"]["Unprocessable"];
            429: components["responses"]["TooManyRequests"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
            504: components["responses"]["QueryTimeout"];
        };
    };
    searchLogs: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SearchRequest"];
            };
        };
        responses: {
            200: components["responses"]["LogSearchResult"];
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            422: components["responses"]["Unprocessable"];
            429: components["responses"]["TooManyRequests"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
            504: components["responses"]["QueryTimeout"];
        };
    };
    searchTraces: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SearchRequest"];
            };
        };
        responses: {
            200: components["responses"]["TraceSearchResult"];
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            422: components["responses"]["Unprocessable"];
            429: components["responses"]["TooManyRequests"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
            504: components["responses"]["QueryTimeout"];
        };
    };
    aggregateLogs: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AggregateRequest"];
            };
        };
        responses: {
            200: components["responses"]["AggregateResult"];
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            422: components["responses"]["Unprocessable"];
            429: components["responses"]["TooManyRequests"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
            504: components["responses"]["QueryTimeout"];
        };
    };
    aggregateTraces: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AggregateRequest"];
            };
        };
        responses: {
            200: components["responses"]["AggregateResult"];
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            422: components["responses"]["Unprocessable"];
            429: components["responses"]["TooManyRequests"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
            504: components["responses"]["QueryTimeout"];
        };
    };
    queryMetrics: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MetricQueryRequest"];
            };
        };
        responses: {
            /** @description series */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MetricQueryResponse"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            422: components["responses"]["Unprocessable"];
            429: components["responses"]["TooManyRequests"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
            504: components["responses"]["QueryTimeout"];
        };
    };
    listMetrics: {
        parameters: {
            query: {
                /** @description 구간 시작(포함), RFC3339 UTC */
                from: components["parameters"]["From"];
                /** @description 구간 끝(제외), RFC3339 UTC */
                to: components["parameters"]["To"];
                /** @description 이름 부분 문자열(대소문자 무시) */
                q?: string;
                /** @description page 크기 (기본 200, 최대 1,000) */
                limit?: number;
                /** @description 앞 응답의 `next_cursor`(서명, 15분). 같은 조건·같은 권한에서만 쓸 수 있다. */
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description metric 이름과 유형별 변형 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MetricItem"][];
                        next_cursor: components["schemas"]["NextCursor"];
                        meta: components["schemas"]["QueryMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            422: components["responses"]["Unprocessable"];
            429: components["responses"]["TooManyRequests"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
            504: components["responses"]["QueryTimeout"];
        };
    };
    listMetricLabels: {
        parameters: {
            query: {
                metric: string;
                /** @description 구간 시작(포함), RFC3339 UTC */
                from: components["parameters"]["From"];
                /** @description 구간 끝(제외), RFC3339 UTC */
                to: components["parameters"]["To"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description label key */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            metric: string;
                            keys: components["schemas"]["MetricLabelItem"][];
                        };
                        meta: components["schemas"]["QueryMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            422: components["responses"]["Unprocessable"];
            429: components["responses"]["TooManyRequests"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
            504: components["responses"]["QueryTimeout"];
        };
    };
    listServices: {
        parameters: {
            query?: {
                environment?: string;
                /** @description owner_team */
                owner?: string;
                /** @description 30일 넘게 보지 못한 서비스도 (기본 false) */
                include_archived?: boolean;
                /** @description page 크기 (기본 100, 최대 1,000) */
                limit?: components["parameters"]["Limit"];
                /** @description 앞 응답의 `next_cursor`(서명, 15분). 같은 조건·같은 권한에서만 쓸 수 있다. */
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 서비스 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Service"][];
                        next_cursor: components["schemas"]["NextCursor"];
                        meta: components["schemas"]["QueryMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["TooManyRequests"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
            504: components["responses"]["QueryTimeout"];
        };
    };
    getService: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                service_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 서비스 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Service"];
                        meta: components["schemas"]["QueryMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            429: components["responses"]["TooManyRequests"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
            504: components["responses"]["QueryTimeout"];
        };
    };
    queryServiceMap: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ServiceMapRequest"];
            };
        };
        responses: {
            /** @description node와 edge */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ServiceMapResponse"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            422: components["responses"]["Unprocessable"];
            429: components["responses"]["TooManyRequests"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
            504: components["responses"]["QueryTimeout"];
        };
    };
    listAuditEvents: {
        parameters: {
            query: {
                /** @description 구간 시작(포함), RFC3339 UTC */
                from: components["parameters"]["From"];
                /** @description 구간 끝(제외), RFC3339 UTC */
                to: components["parameters"]["To"];
                /** @description 이 범주만. 없으면 볼 수 있는 범주 전체 */
                category?: "operations" | "security";
                /** @description 정확히 일치하는 action (공백 없는 출력 가능 문자 최대 128 byte) */
                action?: string;
                /** @description page 크기 (기본 100, 최대 1,000) */
                limit?: components["parameters"]["Limit"];
                /** @description 앞 응답의 `next_cursor`(서명, 15분). 같은 조건·같은 권한에서만 쓸 수 있다. */
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 감사 이벤트 page */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["AuditEvent"][];
                        next_cursor: components["schemas"]["NextCursor"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    validateMonitor: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MonitorSpecInput"];
            };
        };
        responses: {
            /** @description 정규형 spec, 경고, dry-run 결과 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            normalized_spec: components["schemas"]["MonitorSpec"];
                            /** @description for_seconds_zero, minimum_requests_zero, evaluation_below_rollup_resolution, dry_run_* 등 */
                            warnings: string[];
                            /** @description 하지 못했으면 null (warnings에 이유). "발화 없음"과 구별한다 (계약 6) */
                            dry_run: components["schemas"]["MonitorDryRun"] | null;
                        };
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            422: components["responses"]["Unprocessable"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    listMonitors: {
        parameters: {
            query?: {
                /** @description page 크기 (기본 100, 최대 1,000, D02 §12) */
                limit?: number;
                /** @description 앞 응답의 `next_cursor`(서명, 15분). 같은 조건·같은 권한에서만 쓸 수 있다. */
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description monitor page */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Monitor"][];
                        next_cursor: components["schemas"]["NextCursor"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    createMonitor: {
        parameters: {
            query?: never;
            header: {
                /** @description 쓰기 POST의 멱등 key(24시간). 같은 key에 다른 본문은 409다 (D02 §20). */
                "Idempotency-Key": components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MonitorSpecInput"];
            };
        };
        responses: {
            /** @description 만든 monitor (revision 1) */
            201: {
                headers: {
                    ETag: components["headers"]["ETag"];
                    Location: components["headers"]["Location"];
                    "Idempotent-Replayed": components["headers"]["IdempotentReplayed"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Monitor"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            422: components["responses"]["Unprocessable"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    getMonitor: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description monitor id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description monitor */
            200: {
                headers: {
                    ETag: components["headers"]["ETag"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Monitor"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    updateMonitor: {
        parameters: {
            query?: never;
            header: {
                /** @description 읽은 revision의 ETag. 없으면 428, 다르면 412다 (D02 §20). */
                "If-Match": components["parameters"]["IfMatch"];
            };
            path: {
                /** @description monitor id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MonitorSpecInput"];
            };
        };
        responses: {
            /** @description 새 revision */
            200: {
                headers: {
                    ETag: components["headers"]["ETag"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Monitor"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            412: components["responses"]["PreconditionFailed"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            422: components["responses"]["Unprocessable"];
            428: components["responses"]["PreconditionRequired"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    deleteMonitor: {
        parameters: {
            query?: never;
            header?: {
                /** @description 읽은 revision의 ETag (선택) */
                "If-Match"?: string;
            };
            path: {
                /** @description monitor id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 삭제됨 */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            412: components["responses"]["PreconditionFailed"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    listMonitorGroups: {
        parameters: {
            query?: {
                /** @description 최대 group 수 (기본 200, 최대 1,000) */
                limit?: number;
            };
            header?: never;
            path: {
                /** @description monitor id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description group 상태 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MonitorGroup"][];
                        meta: components["schemas"]["MonitorGroupsMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    getServiceHealth: {
        parameters: {
            query?: {
                /** @description 이 환경의 행만. 전체 환경 monitor의 기여를 그 행에 합치고 includes_all_environment_monitors를 붙인다 */
                environment?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 서비스 상태 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            services: components["schemas"]["ServiceHealth"][];
                            /** @description 서비스를 알 수 없는 monitor(group_by service.name만 있고 group이 없음), 나쁜 순 최대 20개 */
                            unattributed: components["schemas"]["ServiceHealthMonitor"][];
                        };
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    getMonitorTimeline: {
        parameters: {
            query?: {
                /** @description 구간 시작(포함), RFC3339. 기본 to − 24시간 */
                from?: string;
                /** @description 구간 끝(제외), RFC3339. 기본 지금 */
                to?: string;
            };
            header?: never;
            path: {
                /** @description monitor id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description timeline */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["MonitorTimeline"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    listNotificationPolicies: {
        parameters: {
            query?: {
                /** @description page 크기 (기본 100, 최대 1,000, D02 §12) */
                limit?: number;
                /** @description 앞 응답의 `next_cursor`(서명, 15분). 같은 조건·같은 권한에서만 쓸 수 있다. */
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description policy page */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["NotificationPolicy"][];
                        next_cursor: components["schemas"]["NextCursor"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    createNotificationPolicy: {
        parameters: {
            query?: never;
            header: {
                /** @description 쓰기 POST의 멱등 key(24시간). 같은 key에 다른 본문은 409다 (D02 §20). */
                "Idempotency-Key": components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NotificationPolicyCreate"];
            };
        };
        responses: {
            /** @description 만든 policy */
            201: {
                headers: {
                    ETag: components["headers"]["ETag"];
                    Location: components["headers"]["Location"];
                    "Idempotent-Replayed": components["headers"]["IdempotentReplayed"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NotificationPolicyResponse"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    getNotificationPolicy: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description policy id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description policy */
            200: {
                headers: {
                    ETag: components["headers"]["ETag"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NotificationPolicyResponse"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    updateNotificationPolicy: {
        parameters: {
            query?: never;
            header: {
                /** @description 읽은 revision의 ETag. 없으면 428, 다르면 412다 (D02 §20). */
                "If-Match": components["parameters"]["IfMatch"];
            };
            path: {
                /** @description policy id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NotificationPolicyUpdate"];
            };
        };
        responses: {
            /** @description 새 revision */
            200: {
                headers: {
                    ETag: components["headers"]["ETag"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NotificationPolicyResponse"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            412: components["responses"]["PreconditionFailed"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            428: components["responses"]["PreconditionRequired"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    deleteNotificationPolicy: {
        parameters: {
            query?: never;
            header?: {
                /** @description 읽은 revision의 ETag (선택) */
                "If-Match"?: string;
            };
            path: {
                /** @description policy id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 삭제됨 */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
            412: components["responses"]["PreconditionFailed"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    rotateNotificationPolicySecret: {
        parameters: {
            query?: never;
            header: {
                /** @description 쓰기 POST의 멱등 key(24시간). 같은 key에 다른 본문은 409다 (D02 §20). */
                "Idempotency-Key": components["parameters"]["IdempotencyKey"];
                /** @description 읽은 revision의 ETag. 없으면 428, 다르면 412다 (D02 §20). */
                "If-Match": components["parameters"]["IfMatch"];
            };
            path: {
                /** @description policy id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["RotateSecretRequest"];
            };
        };
        responses: {
            /** @description 새 secret과 새 revision (재생이면 secret 없음) */
            200: {
                headers: {
                    ETag: components["headers"]["ETag"];
                    "Idempotent-Replayed": components["headers"]["IdempotentReplayed"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NotificationPolicyResponse"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
            412: components["responses"]["PreconditionFailed"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            428: components["responses"]["PreconditionRequired"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    sendNotificationPolicyTest: {
        parameters: {
            query?: never;
            header: {
                /** @description 쓰기 POST의 멱등 key(24시간). 같은 key에 다른 본문은 409다 (D02 §20). */
                "Idempotency-Key": components["parameters"]["IdempotencyKey"];
            };
            path: {
                /** @description policy id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 시험 전송이 쌓였다 (또는 진행 중인 것) */
            202: {
                headers: {
                    Location: components["headers"]["Location"];
                    "Idempotent-Replayed": components["headers"]["IdempotentReplayed"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["NotificationTest"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
            415: components["responses"]["UnsupportedMediaType"];
            429: components["responses"]["TooManyRequests"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    getNotificationPolicyTest: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description policy id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
                /** @description 시험 전송 id (소문자 UUID) */
                test_id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 시험 전송 상태 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["NotificationTest"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    listDeployments: {
        parameters: {
            query: {
                /** @description 서비스 이름(대소문자 무시) */
                service_name: string;
                /** @description 없으면 모든 namespace, 빈 값이면 namespace 없는 서비스만 */
                service_namespace?: string;
                environment?: string;
                /** @description 생략하면 to 앞 7일 */
                from?: string;
                /** @description 생략하면 지금 */
                to?: string;
                limit?: number;
                /** @description 앞 응답의 `next_cursor`(서명, 15분). 같은 조건·같은 권한에서만 쓸 수 있다. */
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 배포 이벤트 page */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Deployment"][];
                        next_cursor: components["schemas"]["NextCursor"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    recordDeployment: {
        parameters: {
            query?: never;
            header: {
                /** @description 쓰기 POST의 멱등 key(24시간). 같은 key에 다른 본문은 409다 (D02 §20). */
                "Idempotency-Key": components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DeploymentInput"];
            };
        };
        responses: {
            200: components["responses"]["DeploymentResult"];
            201: components["responses"]["DeploymentResult"];
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            429: components["responses"]["TooManyRequests"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    listDashboards: {
        parameters: {
            query?: {
                /** @description page 크기 (기본 100, 최대 1,000, D02 §12) */
                limit?: number;
                /** @description 앞 응답의 `next_cursor`(서명, 15분). 같은 조건·같은 권한에서만 쓸 수 있다. */
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description dashboard page */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["DashboardSummary"][];
                        next_cursor: components["schemas"]["NextCursor"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    createDashboard: {
        parameters: {
            query?: never;
            header: {
                /** @description 쓰기 POST의 멱등 key(24시간). 같은 key에 다른 본문은 409다 (D02 §20). */
                "Idempotency-Key": components["parameters"]["IdempotencyKey"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DashboardSpecInput"];
            };
        };
        responses: {
            /** @description 만든 dashboard (revision 1) */
            201: {
                headers: {
                    ETag: components["headers"]["ETag"];
                    Location: components["headers"]["Location"];
                    "Idempotent-Replayed": components["headers"]["IdempotentReplayed"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Dashboard"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            422: components["responses"]["Unprocessable"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    getDashboard: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description dashboard id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description dashboard */
            200: {
                headers: {
                    ETag: components["headers"]["ETag"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Dashboard"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    updateDashboard: {
        parameters: {
            query?: never;
            header: {
                /** @description 읽은 revision의 ETag. 없으면 428, 다르면 412다 (D02 §20). */
                "If-Match": components["parameters"]["IfMatch"];
            };
            path: {
                /** @description dashboard id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DashboardSpecInput"];
            };
        };
        responses: {
            /** @description 새 revision */
            200: {
                headers: {
                    ETag: components["headers"]["ETag"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Dashboard"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            412: components["responses"]["PreconditionFailed"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            422: components["responses"]["Unprocessable"];
            428: components["responses"]["PreconditionRequired"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    deleteDashboard: {
        parameters: {
            query?: never;
            header?: {
                /** @description 읽은 revision의 ETag (선택) */
                "If-Match"?: string;
            };
            path: {
                /** @description dashboard id (소문자 UUID) */
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 삭제됨 */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            412: components["responses"]["PreconditionFailed"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    authLogin: {
        parameters: {
            query?: {
                /** @description 로그인 뒤 돌아갈 같은 사이트 경로(`/`로 시작). 그 밖은 `/`로 바꾼다 */
                return_to?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description IdP로 */
            302: {
                headers: {
                    Location: components["headers"]["Location"];
                    "Set-Cookie": components["headers"]["SetCookie"];
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description 로그인 화면으로(오류) */
            303: {
                headers: {
                    Location: components["headers"]["Location"];
                    [name: string]: unknown;
                };
                content?: never;
            };
            404: components["responses"]["NotFound"];
        };
    };
    authCallback: {
        parameters: {
            query?: {
                code?: string;
                state?: string;
                error?: string;
                error_description?: string;
                /** @description RFC 9207 issuer 식별자(IdP가 보내면) */
                iss?: string;
                session_state?: string;
                scope?: string;
            };
            header?: never;
            path?: never;
            cookie?: {
                /** @description 로그인 시작 때 쓴 봉인 state(없거나 다르면 state_mismatch) */
                "__Host-mt_login"?: string;
            };
        };
        requestBody?: never;
        responses: {
            /** @description 돌아갈 화면 또는 로그인 화면(오류)으로 */
            303: {
                headers: {
                    Location: components["headers"]["Location"];
                    "Set-Cookie": components["headers"]["SetCookie"];
                    [name: string]: unknown;
                };
                content?: never;
            };
            404: components["responses"]["NotFound"];
        };
    };
    getSession: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description session */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SessionResponse"];
                };
            };
            401: components["responses"]["Unauthorized"];
            404: components["responses"]["NotFound"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    authStepUp: {
        parameters: {
            query?: never;
            header: {
                /** @description session의 CSRF token(GET /api/v1/auth/session의 csrf_token) */
                "X-CSRF-Token": components["parameters"]["CSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @description 재인증 뒤 돌아갈 같은 사이트 경로(`/`로 시작). 그 밖은 `/`로 바꾼다 */
                    return_to?: string;
                };
            };
        };
        responses: {
            /** @description IdP authorization URL. 봉인 로그인 state cookie(10분)를 함께 준다 */
            200: {
                headers: {
                    "Set-Cookie": components["headers"]["SetCookie"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            /** Format: uri */
                            authorization_url: string;
                        };
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    logout: {
        parameters: {
            query?: never;
            header: {
                /** @description session의 CSRF token(GET /api/v1/auth/session의 csrf_token) */
                "X-CSRF-Token": components["parameters"]["CSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 폐기됨 */
            204: {
                headers: {
                    "Set-Cookie": components["headers"]["SetCookie"];
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            415: components["responses"]["UnsupportedMediaType"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    switchSessionTenant: {
        parameters: {
            query?: never;
            header: {
                /** @description session의 CSRF token(GET /api/v1/auth/session의 csrf_token) */
                "X-CSRF-Token": components["parameters"]["CSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    tenant_id: components["schemas"]["LowercaseUUID"];
                };
            };
        };
        responses: {
            /** @description 새 session */
            200: {
                headers: {
                    "Set-Cookie": components["headers"]["SetCookie"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SessionResponse"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    listMembers: {
        parameters: {
            query?: {
                /** @description page 크기 (기본 100, 최대 1,000) */
                limit?: number;
                /** @description 앞 응답의 `next_cursor`(서명, 15분). 같은 조건·같은 권한에서만 쓸 수 있다. */
                cursor?: components["parameters"]["Cursor"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 멤버 page */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Member"][];
                        next_cursor: components["schemas"]["NextCursor"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    removeMember: {
        parameters: {
            query?: never;
            header: {
                /** @description 목록의 revision(ETag, 선택) */
                "If-Match"?: string;
                /** @description session의 CSRF token(GET /api/v1/auth/session의 csrf_token) */
                "X-CSRF-Token": components["parameters"]["CSRFToken"];
            };
            path: {
                /** @description 멤버의 user_id(`oidc:<issuer hash>:<sub>`, URL 인코딩) */
                user_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 뺐다 */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
            412: components["responses"]["PreconditionFailed"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    updateMember: {
        parameters: {
            query?: never;
            header: {
                /** @description 읽은 revision의 ETag. 없으면 428, 다르면 412다 (D02 §20). */
                "If-Match": components["parameters"]["IfMatch"];
                /** @description session의 CSRF token(GET /api/v1/auth/session의 csrf_token) */
                "X-CSRF-Token": components["parameters"]["CSRFToken"];
            };
            path: {
                /** @description 멤버의 user_id(`oidc:<issuer hash>:<sub>`, URL 인코딩) */
                user_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    role: components["schemas"]["MemberRole"];
                };
            };
        };
        responses: {
            /** @description 바뀐 멤버 */
            200: {
                headers: {
                    ETag: components["headers"]["ETag"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Member"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
            412: components["responses"]["PreconditionFailed"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            428: components["responses"]["PreconditionRequired"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    listInvitations: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 대기 중 초대 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Invitation"][];
                        next_cursor: components["schemas"]["NextCursor"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    createInvitation: {
        parameters: {
            query?: never;
            header: {
                /** @description 쓰기 POST의 멱등 key(24시간). 같은 key에 다른 본문은 409다 (D02 §20). */
                "Idempotency-Key": components["parameters"]["IdempotencyKey"];
                /** @description session의 CSRF token(GET /api/v1/auth/session의 csrf_token) */
                "X-CSRF-Token": components["parameters"]["CSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    role: "viewer" | "developer" | "operator" | "security_auditor";
                    /** @description 관리자가 구분용으로 붙이는 메모 */
                    label?: string;
                };
            };
        };
        responses: {
            /** @description 만든 초대 */
            201: {
                headers: {
                    "Idempotent-Replayed": components["headers"]["IdempotentReplayed"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Invitation"];
                        /** @description `<화면 origin>/invite#mtinv_…` — 생성 응답(재생 제외)에만 있다. 다시 볼 수 없다 */
                        invitation_url?: string;
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    revokeInvitation: {
        parameters: {
            query?: never;
            header: {
                /** @description session의 CSRF token(GET /api/v1/auth/session의 csrf_token) */
                "X-CSRF-Token": components["parameters"]["CSRFToken"];
            };
            path: {
                id: components["schemas"]["LowercaseUUID"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 폐기했다 */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    authStartInvitation: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    token: string;
                };
            };
        };
        responses: {
            /** @description IdP authorization URL. 봉인 로그인 state cookie(10분)를 함께 준다 */
            200: {
                headers: {
                    "Set-Cookie": components["headers"]["SetCookie"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: {
                            /** Format: uri */
                            authorization_url: string;
                            /** @description 들어갈 조직(tenants.display_name). 화면이 확인을 받은 뒤 이동한다 */
                            tenant_name: string | null;
                            /** @enum {string} */
                            role: "viewer" | "developer" | "operator" | "security_auditor";
                        };
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    listKeys: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description key 목록 */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ApiKey"][];
                        next_cursor: components["schemas"]["NextCursor"];
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    createKey: {
        parameters: {
            query?: never;
            header: {
                /** @description 쓰기 POST의 멱등 key(24시간). 같은 key에 다른 본문은 409다 (D02 §20). */
                "Idempotency-Key": components["parameters"]["IdempotencyKey"];
                /** @description session의 CSRF token(GET /api/v1/auth/session의 csrf_token) */
                "X-CSRF-Token": components["parameters"]["CSRFToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    kind: "ingest" | "api";
                    /** @description key를 구분하는 이름(예 "checkout-prod collector") */
                    name?: string;
                    scopes: ("ingest.traces" | "ingest.metrics" | "ingest.logs" | "telemetry.read" | "dashboards.read" | "monitors.read" | "saved_searches.write" | "dashboards.write" | "monitors.write" | "silences.write" | "policies.propose" | "deployments.write" | "policies.read" | "policies.write" | "members.read" | "keys.read" | "audit.read" | "audit.operations.read" | "usage.read")[];
                    /** @description ingest는 필수, api는 선택(제한 없음 = 조직 전체). 각 값은 [A-Za-z0-9][A-Za-z0-9._-]{0,63} */
                    environments?: string[];
                    expires_in_days: number;
                };
            };
        };
        responses: {
            /** @description 발급한 key */
            201: {
                headers: {
                    "Idempotent-Replayed": components["headers"]["IdempotentReplayed"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["ApiKey"];
                        /** @description 원문 token(`mti_…` 또는 `mta_…`). 생성 응답(재생 제외)에만 있다. 다시 볼 수 없다 */
                        token?: string;
                        meta: components["schemas"]["ControlMeta"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
            413: components["responses"]["PayloadTooLarge"];
            415: components["responses"]["UnsupportedMediaType"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
    revokeKey: {
        parameters: {
            query?: {
                grace_seconds?: number;
            };
            header: {
                /** @description session의 CSRF token(GET /api/v1/auth/session의 csrf_token) */
                "X-CSRF-Token": components["parameters"]["CSRFToken"];
            };
            path: {
                key_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description 폐기했다(또는 그 시각부터 무효) */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            500: components["responses"]["Internal"];
            503: components["responses"]["Unavailable"];
        };
    };
}

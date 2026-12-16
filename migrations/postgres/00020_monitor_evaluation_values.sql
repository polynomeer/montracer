-- 평가 기록의 값 (ADR 0077 §3). 평가마다 대표 group 하나만 남긴다: 조건 방향으로 가장 나쁜 값, 값이 없으면 그 사유.
-- value_groups가 NULL이면 값을 기록하지 않는 worker가 쓴 행이다(값 없음 0과 다르다). 기존 행은 NULL이다.
-- 표 단위 GRANT와 RLS(00008)가 새 열에도 적용된다. 보존은 그대로 7일이다. expand-only.
-- 순서: 이 migration을 먼저 적용한다. 새 alert-worker는 열이 없으면 기동을 거부한다.

-- +goose Up
ALTER TABLE monitor_evaluations
  ADD COLUMN value_groups    integer CHECK (value_groups >= 0),
  ADD COLUMN worst_value     double precision,
  ADD COLUMN rep_group_hash  text CHECK (rep_group_hash ~ '^[0-9a-f]{64}$'),
  ADD COLUMN rep_requests    double precision CHECK (rep_requests >= 0),
  ADD COLUMN worst_partial   boolean,
  ADD COLUMN no_value_reason text CHECK (char_length(no_value_reason) BETWEEN 1 AND 64);
ALTER TABLE alert_instances ADD COLUMN last_requests double precision CHECK (last_requests >= 0);

-- +goose Down
ALTER TABLE alert_instances DROP COLUMN last_requests;
ALTER TABLE monitor_evaluations
  DROP COLUMN no_value_reason, DROP COLUMN worst_partial, DROP COLUMN rep_requests,
  DROP COLUMN rep_group_hash, DROP COLUMN worst_value, DROP COLUMN value_groups;

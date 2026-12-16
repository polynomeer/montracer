-- 평가 기록의 값 (ADR 0077 §3). 평가마다 대표 group 하나만 남긴다: 조건 방향으로 가장 나쁜 값, 값이 없으면 그 사유.
-- value_groups가 NULL이면 값을 기록하지 않는 worker가 쓴 행이다(값 없음 0과 다르다). 기존 행은 NULL이다.
-- repeated는 모든 group이 이미 판정한 window를 다시 평가했다는 뜻이다(상태를 바꾸지 않았다).
-- 표 단위 GRANT와 RLS(00008)가 새 열에도 적용된다. 보존은 그대로 7일이다. expand-only.
-- 순서: 이 migration을 먼저 적용한다. 새 alert-worker는 열이 없으면 기동을 거부한다.
--
-- 잠금: CHECK를 붙이지 않는다. 붙이면 ACCESS EXCLUSIVE를 잡은 채 기존 행을 모두 검사해 그동안 평가 완료가 실패한다.
-- 표 순서는 평가 완료(alert_instances → monitor_evaluations)와 같게 두어 서로 기다리지 않는다. 5초 안에 못 잡으면 실패하고 다시 적용한다.

-- +goose Up
SET LOCAL lock_timeout = '5s';
ALTER TABLE alert_instances ADD COLUMN last_requests double precision;
ALTER TABLE monitor_evaluations
  ADD COLUMN value_groups    integer,
  ADD COLUMN worst_value     double precision,
  ADD COLUMN rep_group_hash  text,
  ADD COLUMN rep_requests    double precision,
  ADD COLUMN worst_partial   boolean,
  ADD COLUMN no_value_reason text,
  ADD COLUMN repeated        boolean;

-- +goose Down
SET LOCAL lock_timeout = '5s';
ALTER TABLE alert_instances DROP COLUMN last_requests;
ALTER TABLE monitor_evaluations
  DROP COLUMN repeated, DROP COLUMN no_value_reason, DROP COLUMN worst_partial, DROP COLUMN rep_requests,
  DROP COLUMN rep_group_hash, DROP COLUMN worst_value, DROP COLUMN value_groups;

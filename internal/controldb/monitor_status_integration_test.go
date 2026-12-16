//go:build integration

package controldb

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"

	"github.com/polynomeer/montracer/internal/authz"
)

// 상태 요약: 평가 전 NOT_EVALUATED, 꺼짐 DISABLED, group 중 가장 나쁜 상태(ALERT > EVALUATION_ERROR > NO_DATA …),
// 마지막 평가가 오래되면 stale. group 목록은 나쁜 상태 먼저, timeline은 평가·전이·알림을 시간순으로.
func TestMonitorStatusAndTimeline(t *testing.T) {
	db := openDB(t)
	f := newTenant(t, db)
	other := newTenant(t, db)
	ctx := context.Background()
	monitors := NewMonitorStore(db)
	dev := developer(t, f)
	sealer := testSealer(t)
	np, _ := createPolicy(t, db, f, sealer, "s1")
	w := monitorWrite("0.02")
	w.NotificationPolicyID = &np.ID
	if _, _, err := monitors.CreateMonitor(ctx, dev, w, idemReq("a", "a"), "r", respondWith); err != nil {
		t.Fatal(err)
	}
	off := monitorWrite("0.02")
	off.Enabled = false
	if _, _, err := monitors.CreateMonitor(ctx, dev, off, idemReq("b", "b"), "r", respondWith); err != nil {
		t.Fatal(err)
	}
	ms, _, _, _ := monitors.ListMonitors(ctx, dev, nil, 10)
	var on, disabled string
	for _, m := range ms {
		if m.Enabled {
			on = m.ID
		} else {
			disabled = m.ID
		}
	}
	now := time.Now().UTC()
	st, err := monitors.MonitorStatuses(ctx, dev, []string{on, disabled}, now)
	if err != nil || st[on].State != SummaryNotEvaluated || st[disabled].State != SummaryDisabled {
		t.Fatalf("before evaluation: %+v %v", st, err)
	}
	// 평가: group 둘(ALERT, NO_DATA) → 요약 ALERT
	s := NewAlertStore(db)
	slot := now.Truncate(time.Minute).Add(-2 * time.Minute)
	c, ok, err := s.ClaimEvaluation(ctx, f.tenant, on, slot.Add(10*time.Second), time.Minute)
	if err != nil || !ok {
		t.Fatal(ok, err)
	}
	nodata := alertGroup("NO_DATA", nil)
	nodata.Instance.GroupKey, nodata.Instance.Labels = "service.name=cart", map[string]string{"service.name": "cart"}
	reason := "below_minimum_requests"
	requests, worst, hash := 37.0, 0.42, "service.name=checkout"
	nodata.Instance.LastReason, nodata.Instance.LastRequests = &reason, &requests
	// 기동 확인: 열이 다 있으면 통과, 열이나 표가 없으면 오류다(migration 전에 뜨지 않는다)
	if err := s.CheckSchema(ctx); err != nil {
		t.Fatal(err)
	}
	for table, cols := range map[string][]string{"monitor_evaluations": {"worst_value", "no_such_column"}, "no_such_table": {"a"}} {
		if err := s.checkColumns(ctx, map[string][]string{table: cols}); err == nil {
			t.Errorf("missing column in %s accepted", table)
		}
	}
	if err := s.CompleteEvaluation(ctx, c, "w1", Completion{Status: "evaluated", PolicyID: &np.ID, WindowEnd: &slot,
		Values: EvaluationValues{ValueGroups: 1, Worst: &worst, GroupKey: &hash, Requests: &requests, Partial: true, Repeated: true},
		Groups: []GroupWrite{openedGroup("0b6c2b4e-6f4f-4a52-9a0f-6f6f2b1f9f31"), nodata}}); err != nil {
		t.Fatal(err)
	}
	st, err = monitors.MonitorStatuses(ctx, dev, []string{on}, now)
	if err != nil || st[on].State != "ALERT" || st[on].GroupsByState["ALERT"] != 1 || st[on].GroupsByState["NO_DATA"] != 1 || st[on].Stale ||
		st[on].LastEvaluation == nil || !st[on].LastEvaluation.Slot.Equal(slot) {
		t.Fatalf("after evaluation: %+v %v", st[on], err)
	}
	// 마지막 평가가 주기의 3배(5분 하한)보다 오래되면 stale
	if st, _ := monitors.MonitorStatuses(ctx, dev, []string{on}, now.Add(10*time.Minute)); !st[on].Stale {
		t.Error("not stale after 10 minutes")
	}
	groups, more, err := monitors.MonitorGroups(ctx, dev, on, 10)
	if err != nil || more || len(groups) != 2 || groups[0].State != "ALERT" || groups[1].State != "NO_DATA" || groups[1].LastValue != nil ||
		groups[1].LastReason == nil || groups[1].LastRequests == nil || *groups[1].LastRequests != 37 || groups[0].LastRequests != nil || groups[1].Labels["service.name"] != "cart" {
		t.Fatalf("groups: %+v %v", groups, err)
	}
	if g, more, _ := monitors.MonitorGroups(ctx, dev, on, 1); len(g) != 1 || !more {
		t.Errorf("group limit: %d %v", len(g), more)
	}
	tl, err := monitors.MonitorTimelineFor(ctx, dev, on, now.Add(-time.Hour), now.Add(time.Minute))
	if err != nil || len(tl.Evaluations) != 1 || len(tl.Transitions) != 1 || !tl.Transitions[0].Opened || len(tl.Notifications) != 1 ||
		tl.Notifications[0].EventType != "alert.opened" || tl.Notifications[0].Status != "pending" {
		t.Fatalf("timeline: %+v %v", tl, err)
	}
	// 평가에 쓴 값·대표 group·요청 수를 그대로 읽는다(ADR 0077)
	if v := tl.Values; len(v.Rows) != 1 || v.Current != 1 || len(v.Specs) != 1 || *v.Rows[0].ValueGroups != 1 || *v.Rows[0].Worst != 0.42 ||
		*v.Rows[0].GroupHash != GroupHash(hash) || *v.Rows[0].Requests != 37 || !*v.Rows[0].Partial || !*v.Rows[0].Repeated || v.Rows[0].Reason != nil ||
		v.Labels[GroupHash(hash)]["service.name"] != "checkout" {
		t.Errorf("values = %+v", v)
	}
	// 값을 기록하지 않는 옛 worker의 행은 NULL이고, 값이 없던 평가는 0과 사유다
	older := slot.Add(-5 * time.Minute)
	err = db.WithTenant(ctx, f.tenant, func(tx pgx.Tx) error {
		_, err := tx.Exec(ctx, `
			INSERT INTO monitor_evaluations (tenant_id, monitor_id, slot_start, revision, status, groups, alerting, worker, duration_ms)
			VALUES (app_tenant_id(), $1, $2, 1, 'evaluated', 1, 0, 'old', 0)`, on, older)
		return err
	})
	if err != nil {
		t.Fatal(err)
	}
	next := slot.Add(time.Minute)
	c, ok, err = s.ClaimEvaluation(ctx, f.tenant, on, next, time.Minute)
	if err != nil || !ok {
		t.Fatal(ok, err)
	}
	if err := s.CompleteEvaluation(ctx, c, "w1", Completion{Status: "error", Reason: "query_failed", Values: EvaluationValues{NoValueReason: "query_failed"}}); err != nil {
		t.Fatal(err)
	}
	tl, err = monitors.MonitorTimelineFor(ctx, dev, on, now.Add(-time.Hour), now.Add(time.Minute))
	if v := tl.Values.Rows; err != nil || len(v) != 3 || v[0].ValueGroups != nil || v[0].Partial != nil || v[0].Repeated != nil || *v[2].ValueGroups != 0 || v[2].Worst != nil ||
		*v[2].Reason != "query_failed" || v[2].Partial != nil {
		t.Errorf("unrecorded/error rows = %+v %v", v, err)
	}
	if _, err := monitors.MonitorTimelineFor(ctx, dev, on, now.Add(-8*24*time.Hour), now); err == nil {
		t.Error("8-day timeline accepted")
	}
	// 정의가 바뀌면 이전 revision의 group은 요약에서 빠진다(새 revision은 평가 전)
	w.NotificationPolicyID = nil
	if _, err := monitors.UpdateMonitor(ctx, dev, on, 1, w, "r"); err != nil {
		t.Fatal(err)
	}
	// 이전 revision의 마지막 평가로 요약하지도 않는다: 새 revision은 평가 전이다
	if st, _ := monitors.MonitorStatuses(ctx, dev, []string{on}, now); st[on].GroupsByState["ALERT"] != 0 || st[on].State != SummaryNotEvaluated || st[on].LastEvaluation != nil {
		t.Errorf("old revision counted: %+v", st[on])
	}
	// 정의가 바뀌면 group 상태가 지워져 대표 group의 labels는 모르지만, 지난 정의와 값은 남는다
	tl, err = monitors.MonitorTimelineFor(ctx, dev, on, now.Add(-time.Hour), now.Add(time.Minute))
	if v := tl.Values; err != nil || v.Current != 2 || len(v.Specs) != 2 || len(v.Labels) != 0 || len(v.Rows) != 3 || *v.Rows[1].Worst != 0.42 {
		t.Errorf("values after update = %+v %v", v, err)
	}
	// 다른 tenant: 상태·group·timeline 모두 없다
	odev := developer(t, other)
	if st, err := monitors.MonitorStatuses(ctx, odev, []string{on}, now); err != nil || len(st) != 0 {
		t.Errorf("other tenant statuses: %+v %v", st, err)
	}
	if _, _, err := monitors.MonitorGroups(ctx, odev, on, 10); !errors.Is(err, authz.ErrNotFound) {
		t.Errorf("other tenant groups: %v", err)
	}
	if _, err := monitors.MonitorTimelineFor(ctx, odev, on, now.Add(-time.Hour), now); !errors.Is(err, authz.ErrNotFound) {
		t.Errorf("other tenant timeline: %v", err)
	}
}

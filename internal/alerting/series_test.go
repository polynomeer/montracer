package alerting

import (
	"encoding/json"
	"slices"
	"testing"
	"time"

	"github.com/polynomeer/montracer/internal/metricvalue"
	"github.com/polynomeer/montracer/internal/monitor"
	"github.com/polynomeer/montracer/internal/telemetrystore"
)

func fp(v float64) *float64 { return &v }
func ip(v int) *int         { return &v }

func str(p *string) string {
	if p == nil {
		return ""
	}
	return *p
}

func num(p *float64) float64 {
	if p == nil {
		return -1
	}
	return *p
}

// 불변식: evaluations = 값이 있던 시점 + missing + errors, 값이 없으면 사유가 있고 partial은 false다(계약 6)
func checkPoint(t *testing.T, p ValuePoint) {
	t.Helper()
	if p.Evaluations < 1 || p.Missing+p.Errors > p.Evaluations || (p.Value == nil) != (p.Missing+p.Errors == p.Evaluations) ||
		(p.Value == nil) != (p.Reason != nil) || (p.Value == nil && p.Partial) || p.End.Before(p.Start) {
		t.Errorf("point breaks the invariant: %+v", p)
	}
}

// 칸의 값은 조건 방향의 가장 나쁜 값이고(평균 아님), 요청 수·partial은 그 값을 낸 시점의 것이다. 같으면 앞 시점이다.
func TestValuePointWorst(t *testing.T) {
	obs := []Observation{
		{At: minute(0), Value: fp(0.01), Requests: fp(500)},
		{At: minute(1), Value: fp(0.30), Requests: fp(120), Partial: true},
		{At: minute(2), Value: fp(0.30), Requests: fp(999)},
		{At: minute(3), Value: fp(0.00), Requests: fp(700)},
		{At: minute(4), Reason: ReasonBelowMinimum, Requests: fp(40)},
	}
	for _, c := range []struct {
		op        string
		value     float64
		requests  float64
		isPartial bool
	}{{"gt", 0.30, 120, true}, {"gte", 0.30, 120, true}, {"lt", 0, 700, false}, {"lte", 0, 700, false}} {
		var p ValuePoint
		for _, o := range obs {
			p.add(monitor.Condition{Operator: c.op}, o)
		}
		checkPoint(t, p)
		if num(p.Value) != c.value || num(p.Requests) != c.requests || p.Partial != c.isPartial || p.Evaluations != 5 || p.Missing != 1 ||
			p.Errors != 0 || !p.Start.Equal(minute(0)) || !p.End.Equal(minute(4)) {
			t.Errorf("%s: %+v", c.op, p)
		}
	}
}

// 값이 전혀 없는 칸: 오류가 하나라도 있으면 오류 사유다(순서와 무관). 없으면 구체적인 사유, 같은 사유면 요청 수가 많은 시점이다.
func TestValuePointWithoutValue(t *testing.T) {
	c := monitor.Condition{Operator: "gt"}
	missing := func(reason string, req *float64) Observation { return Observation{Reason: reason, Requests: req} }
	failed := Observation{Error: true, Reason: ErrorGroupLimit}
	for name, tc := range map[string]struct {
		obs    []Observation
		reason string
		req    float64
		errors int
	}{
		"error last":         {[]Observation{missing(ReasonBelowMinimum, fp(40)), failed}, ErrorGroupLimit, -1, 1},
		"error first":        {[]Observation{failed, missing(ReasonBelowMinimum, fp(40))}, ErrorGroupLimit, -1, 1},
		"below over missing": {[]Observation{missing(metricvalue.ReasonNoData, nil), missing(ReasonNoRequests, fp(0)), missing(ReasonBelowMinimum, fp(3)), missing(ReasonGroupMissing, nil)}, ReasonBelowMinimum, 3, 0},
		"most requests":      {[]Observation{missing(ReasonBelowMinimum, fp(3)), missing(ReasonBelowMinimum, fp(90)), missing(ReasonBelowMinimum, fp(4))}, ReasonBelowMinimum, 90, 0},
		"anomaly first":      {[]Observation{missing(ReasonBelowMinimum, fp(3)), missing(metricvalue.ReasonBoundsMismatch, nil)}, metricvalue.ReasonBoundsMismatch, -1, 0},
	} {
		var p ValuePoint
		for _, o := range tc.obs {
			p.add(c, o)
		}
		checkPoint(t, p)
		if str(p.Reason) != tc.reason || num(p.Requests) != tc.req || p.Errors != tc.errors || p.Value != nil {
			t.Errorf("%s: %+v reason %s", name, p, str(p.Reason))
		}
	}
	// 값이 있는 칸에는 사유가 없고 오류 수는 남는다
	var p ValuePoint
	for _, o := range []Observation{failed, {Value: fp(1)}, missing(metricvalue.ReasonNoData, nil)} {
		p.add(c, o)
	}
	checkPoint(t, p)
	if p.Errors != 1 || p.Missing != 1 || num(p.Value) != 1 {
		t.Errorf("mixed = %+v", p)
	}
}

// 평가 한 번의 대표: 값이 있으면 조건 방향으로 가장 나쁜 group(같으면 key 순), 없으면 사유가 구체적인 group과 요청 수.
// monitor 수준 결측·오류는 어느 group의 일도 아니다.
func TestRepresent(t *testing.T) {
	gt, lt := monitor.Condition{Operator: "gt"}, monitor.Condition{Operator: "lt"}
	groups := []GroupEval{{Key: "a", Value: fp(0.1), Total: fp(10)}, {Key: "b", Value: fp(0.4), Total: fp(20), Partial: true},
		{Key: "c", Value: fp(0.4), Total: fp(30)}, {Key: "d", Reason: ReasonBelowMinimum, Total: fp(5)}}
	r := Represent(gt, MonitorEval{Status: MonitorEvaluated, Groups: groups})
	if r.ValueGroups != 3 || num(r.Worst) != 0.4 || str(r.GroupKey) != "b" || num(r.Requests) != 20 || !r.Partial || r.Reason != "" {
		t.Errorf("gt = %+v", r)
	}
	if r := Represent(lt, MonitorEval{Status: MonitorEvaluated, Groups: groups}); num(r.Worst) != 0.1 || str(r.GroupKey) != "a" {
		t.Errorf("lt = %+v", r)
	}
	r = Represent(gt, MonitorEval{Status: MonitorEvaluated, Groups: []GroupEval{{Key: "a", Reason: ReasonGroupMissing},
		{Key: "b", Reason: ReasonBelowMinimum, Total: fp(5)}, {Key: "c", Reason: ReasonBelowMinimum, Total: fp(37)}}})
	if r.ValueGroups != 0 || r.Worst != nil || r.Reason != ReasonBelowMinimum || str(r.GroupKey) != "c" || num(r.Requests) != 37 {
		t.Errorf("below minimum = %+v", r)
	}
	for _, ev := range []MonitorEval{{Status: MonitorError, Reason: ErrorQueryFailed, Groups: groups[:1]}, {Status: MonitorNoData, Reason: ReasonStaleWatermark}} {
		if r := Represent(gt, ev); r.ValueGroups != 0 || r.Worst != nil || r.GroupKey != nil || r.Reason != ev.Reason {
			t.Errorf("%s = %+v", ev.Status, r)
		}
	}
	// group_by 결과가 하나도 없는 평가
	if r := Represent(gt, MonitorEval{Status: MonitorEvaluated}); r.Reason != metricvalue.ReasonNoData || r.GroupKey != nil {
		t.Errorf("no groups = %+v", r)
	}
}

// 이름·임계값·for·알림만 바꾸면 값을 잇는다. 대상·window·최소 요청·나쁜 방향이 바뀌면 잇지 않는다.
func TestSameValueDefinition(t *testing.T) {
	base := spec(t, errorRatioSpec)
	same := func(f func(*monitor.Spec)) bool {
		s := spec(t, errorRatioSpec)
		f(&s)
		return SameValueDefinition(base, s)
	}
	policy := "p"
	if !same(func(s *monitor.Spec) {
		s.Name, s.Condition.Threshold, s.Condition.Operator, s.ForSeconds, s.NotificationPolicyID, s.EvaluationSeconds = "x", 0.5, "gte", 600, &policy, 300
	}) {
		t.Error("name/threshold/for/policy/interval change breaks the line")
	}
	other := "staging"
	for name, f := range map[string]func(*monitor.Spec){
		"direction": func(s *monitor.Spec) { s.Condition.Operator = "lt" },
		"window":    func(s *monitor.Spec) { s.WindowSeconds = 600 },
		"minimum":   func(s *monitor.Spec) { s.MinimumRequests = ip(1) },
		"metric":    func(s *monitor.Spec) { s.Query.Metric = "other" },
		"group by":  func(s *monitor.Spec) { s.Query.GroupBy = nil },
		"no filter": func(s *monitor.Spec) { s.Query.Filter = nil },
		"filter value": func(s *monitor.Spec) {
			s.Query.Filter = &monitor.FilterNode{Op: "eq", Field: "deployment.environment.name", Value: &other}
		},
	} {
		if same(f) {
			t.Errorf("%s change treated as the same value", name)
		}
	}
}

func seriesOf(t *testing.T, r DryRunResult, svc string) *ValueSeries {
	t.Helper()
	for _, g := range r.Groups {
		if g.Labels["service.name"] == svc {
			return g.Series
		}
	}
	t.Fatalf("no group %s", svc)
	return nil
}

// dry-run 시계열: 5분 칸 288개, 한 시점만 넘은 값도 남고, 늦게 나타난 group의 앞은 no_data, 사라진 뒤는 group_missing이다.
// 칸마다의 합이 group의 기존 집계(evaluated·worst)와 맞는다.
func TestDryRunSeries(t *testing.T) {
	s := spec(t, errorRatioSpec)
	s.WindowSeconds = 60 // 시점 하나가 1분
	p := PlanDryRun(s, t0, t0, telemetrystore.Budget{})
	spike := t0.Add(-10 * time.Hour)
	lateFrom, lateTo := t0.Add(-6*time.Hour), t0.Add(-3*time.Hour)
	bs := everyMinute(p, func(at time.Time) []telemetrystore.MetricBucket {
		errs := uint64(0)
		if at.Equal(spike) {
			errs = 100 // 1분만 10%
		}
		out := []telemetrystore.MetricBucket{minuteCount("checkout", "200", at, 1000-errs), minuteCount("checkout", "500", at, errs)}
		if !at.Before(lateFrom) && at.Before(lateTo) {
			out = append(out, minuteCount("late", "200", at, 500))
		}
		return append(out, minuteCount("quiet", "200", at, 7))
	})
	r := dryRun(t, s, p, bs)
	for _, g := range r.Groups {
		sr := g.Series
		if sr == nil || sr.BucketSeconds != 300 || len(sr.Points) != SeriesMaxPoints {
			t.Fatalf("%s series = %+v", g.Key, sr)
		}
		evaluated, total := 0, 0
		var worst *float64
		for i, pt := range sr.Points {
			checkPoint(t, pt)
			evaluated += pt.Evaluations - pt.Missing - pt.Errors
			total += pt.Evaluations
			if pt.Value != nil && (worst == nil || *pt.Value > *worst) {
				worst = pt.Value
			}
			if i > 0 && pt.Start.Sub(sr.Points[i-1].End) != time.Minute {
				t.Fatalf("gap before point %d", i)
			}
		}
		if evaluated != g.Evaluated || total != r.Evaluations || num(worst) != num(g.WorstValue) {
			t.Errorf("%s: series evaluated %d total %d worst %v, group %+v", g.Key, evaluated, total, num(worst), g)
		}
		if !sr.Points[0].Start.Equal(*r.From) || !sr.Points[len(sr.Points)-1].End.Equal(*r.To) {
			t.Errorf("%s: series does not cover the report range", g.Key)
		}
	}
	// 1분만 넘은 값이 5분 칸에 그대로 남는다(평균이면 2%로 감춰진다)
	spikes := 0
	for _, pt := range seriesOf(t, r, "checkout").Points {
		if num(pt.Value) == 0.1 {
			spikes++
			if num(pt.Requests) != 1000 {
				t.Errorf("spike requests = %v", num(pt.Requests))
			}
		}
	}
	if spikes != 1 {
		t.Errorf("spike points = %d", spikes)
	}
	late := seriesOf(t, r, "late").Points
	if str(late[0].Reason) != metricvalue.ReasonNoData || str(late[len(late)-1].Reason) != ReasonGroupMissing {
		t.Errorf("late group reasons = %s, %s", str(late[0].Reason), str(late[len(late)-1].Reason))
	}
	if q := seriesOf(t, r, "quiet").Points[5]; str(q.Reason) != ReasonBelowMinimum || num(q.Requests) != 7 {
		t.Errorf("quiet = %+v", q)
	}
}

// group 상한을 넘은 시점은 그때까지 나타나지 않은 group에도 오류다(no_data로 섞지 않는다)
func TestDryRunSeriesGroupLimit(t *testing.T) {
	s := spec(t, errorRatioSpec)
	s.WindowSeconds, s.ForSeconds = 60, 0
	p := PlanDryRun(s, t0, t0, telemetrystore.Budget{})
	boom := t0.Add(-12 * time.Hour)
	bs := everyMinute(p, func(at time.Time) []telemetrystore.MetricBucket {
		out := []telemetrystore.MetricBucket{minuteCount("steady", "200", at, 500)}
		if at.Equal(boom) {
			for i := range MaxGroups {
				out = append(out, minuteCount("burst-"+time.Duration(i).String(), "200", at, 500))
			}
		}
		if at.After(boom.Add(time.Hour)) {
			out = append(out, minuteCount("after", "500", at, 500))
		}
		return out
	})
	r := dryRun(t, s, p, bs)
	if r.Coverage.Error != 1 {
		t.Fatalf("coverage = %+v", r.Coverage)
	}
	for _, svc := range []string{"steady", "after"} {
		errs := 0
		for _, pt := range seriesOf(t, r, svc).Points {
			checkPoint(t, pt)
			errs += pt.Errors
			if svc == "after" && pt.Errors > 0 && str(pt.Reason) != ErrorGroupLimit {
				t.Errorf("after: reason = %s", str(pt.Reason))
			}
		}
		if errs != 1 {
			t.Errorf("%s: errors = %d", svc, errs)
		}
	}
}

// 발화가 없으면 임계값에 가까운 group이 앞이다(알파벳 순이 아니다). 시계열은 앞 10개만. 값 없는 group은 뒤다.
func TestDryRunGroupOrder(t *testing.T) {
	names := []string{"a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "z"}
	for _, op := range []string{"gt", "lt"} {
		s := spec(t, errorRatioSpec)
		s.Condition = monitor.Condition{Operator: op, Threshold: 0.9}
		if op == "lt" {
			s.Condition.Threshold = -1
		}
		p := PlanDryRun(s, t0, t0, telemetrystore.Budget{})
		bs := everyMinute(p, func(at time.Time) []telemetrystore.MetricBucket {
			out := []telemetrystore.MetricBucket{minuteCount("0-empty", "200", at, 1)} // 최소 요청 미달
			for i, n := range names {
				out = append(out, minuteCount(n, "200", at, uint64(1000-i)), minuteCount(n, "500", at, uint64(i)))
			}
			return out
		})
		r := dryRun(t, s, p, bs)
		want := slices.Clone(names)
		if op == "gt" {
			slices.Reverse(want)
		}
		want = append(want, "0-empty")
		for i, g := range r.Groups {
			if g.Labels["service.name"] != want[i] || (g.Series != nil) != (i < DryRunSeriesGroups) {
				t.Errorf("%s: group %d = %s (series %v), want %s", op, i, g.Labels["service.name"], g.Series != nil, want[i])
			}
		}
	}
}

// 응답 크기: 값 시계열이 더하는 최대(10 group × 288점)는 600 KB 아래다(ADR 0077 §2는 약 400 KB로 본다)
func TestDryRunSeriesSize(t *testing.T) {
	s := spec(t, errorRatioSpec)
	p := PlanDryRun(s, t0, t0, telemetrystore.Budget{})
	bs := everyMinute(p, func(at time.Time) []telemetrystore.MetricBucket {
		var out []telemetrystore.MetricBucket
		for i := range uint64(DryRunSeriesGroups) {
			n := "svc-" + string(rune('a'+rune(i%26)))
			out = append(out, minuteCount(n, "200", at, 9973+i), minuteCount(n, "500", at, 31+i))
		}
		return out
	})
	r := dryRun(t, s, p, bs)
	total := 0
	for _, g := range r.Groups {
		b, err := json.Marshal(g.Series)
		if err != nil {
			t.Fatal(err)
		}
		total += len(b)
	}
	t.Logf("series bytes = %d", total)
	if total > 600_000 {
		t.Errorf("series bytes = %d", total)
	}
}

func evaluation(slot time.Time, v *float64) EvaluationValue {
	end := slot.Add(-2 * time.Minute).Truncate(time.Minute)
	e := EvaluationValue{Slot: slot, Revision: 1, Status: MonitorEvaluated, WindowEnd: &end, ValueGroups: ip(0), Worst: v, Reason: metricvalue.ReasonNoData}
	if v != nil {
		h := "h1"
		e.ValueGroups, e.GroupHash, e.Reason = ip(1), &h, ""
	}
	return e
}

// 30초 주기 24시간(2,880건)이 잘리지 않고 300칸 안에 들어온다. 같은 window의 두 번째 값은 쓰지 않는다.
func TestReduceTimelineRepeatedWindow(t *testing.T) {
	s := spec(t, errorRatioSpec)
	s.EvaluationSeconds = 30
	from := t0.Add(-24 * time.Hour)
	var rows []EvaluationValue
	for i := range 2880 {
		v := 0.01
		if i%2 == 1 {
			v = 0.9 // 늦은 데이터로 달라진 두 번째 값. 상태를 바꾸지 않았다
		}
		rows = append(rows, evaluation(from.Add(time.Duration(i)*30*time.Second), fp(v)))
	}
	tl := ReduceTimeline(rows, map[int64]monitor.Spec{1: s}, s, from, t0)
	n := 0
	for _, p := range tl.Points {
		checkPoint(t, p.ValuePoint)
		n += p.Evaluations
		if num(p.Value) != 0.01 || str(p.GroupHash) != "h1" {
			t.Fatalf("point = %+v", p)
		}
	}
	if n != 1440 || len(tl.Points) > TimelineMaxPoints || len(tl.Points) < 200 || tl.Truncated || len(tl.Unrecorded) != 0 {
		t.Errorf("evaluations %d points %d %+v", n, len(tl.Points), tl.Unrecorded)
	}
	// 범위 첫 행이 범위 앞에서 이미 판정한 window의 반복이면 뺀다(앞선 행은 점이 되지 않는다)
	tl = ReduceTimeline(rows[:2], map[int64]monitor.Spec{1: s}, s, rows[1].Slot, t0)
	if len(tl.Points) != 0 {
		t.Errorf("repeated window at the range start = %+v", tl.Points)
	}
}

// 칸 수 상한과 주기 배수. 조회 실패 뒤 같은 window를 다시 평가한 값은 판정에 쓴 값이라 남는다.
func TestReduceTimelineBucketsAndErrors(t *testing.T) {
	for _, r := range []time.Duration{time.Minute, time.Hour, 24 * time.Hour, 7 * 24 * time.Hour, 7*24*time.Hour - time.Second} {
		for _, iv := range []int{30, 60, 300} {
			b := bucketSeconds(r, iv)
			if b%iv != 0 || b < iv || int(r/time.Second)/b+2 > TimelineMaxPoints+1 {
				t.Errorf("range %v interval %d: bucket %d", r, iv, b)
			}
		}
	}
	s := spec(t, errorRatioSpec)
	failed := evaluation(t0, nil)
	failed.Status, failed.Reason = MonitorError, ErrorQueryFailed
	ok := evaluation(t0.Add(30*time.Second), fp(0.5))
	ok.WindowEnd = failed.WindowEnd
	tl := ReduceTimeline([]EvaluationValue{failed, ok}, map[int64]monitor.Spec{1: s}, s, t0, t0.Add(time.Hour))
	if len(tl.Points) != 1 || num(tl.Points[0].Value) != 0.5 || tl.Points[0].Errors != 1 || tl.Points[0].Evaluations != 2 {
		t.Errorf("points = %+v", tl.Points)
	}
}

// revision 경계에서 칸을 나누고, 방향은 그때의 조건이다. 값 기록 전 행은 점이 아니라 unrecorded 구간이다(값 없음과 다르다).
func TestReduceTimelineRevisionsAndUnrecorded(t *testing.T) {
	v1, v2, v3 := spec(t, errorRatioSpec), spec(t, errorRatioSpec), spec(t, errorRatioSpec)
	v1.Condition = monitor.Condition{Operator: "lt", Threshold: 0.5}
	v2.Condition.Threshold = 0.1 // 임계값만 다르다
	at := func(i int, rev int64, v *float64) EvaluationValue {
		e := evaluation(t0.Add(time.Duration(i)*time.Minute), v)
		e.Revision = rev
		return e
	}
	old1, old2 := at(0, 1, nil), at(1, 1, nil)
	old1.ValueGroups, old2.ValueGroups = nil, nil
	rows := []EvaluationValue{old1, old2, at(2, 1, fp(0.4)), at(3, 1, fp(0.2)), at(4, 2, fp(0.3)), at(5, 2, nil), at(6, 3, fp(0.6)), at(7, 4, nil)}
	from := t0.Add(-23 * time.Hour)
	tl := ReduceTimeline(rows, map[int64]monitor.Spec{1: v1, 2: v2, 3: v3}, v3, from, t0.Add(time.Hour))
	for _, p := range tl.Points {
		checkPoint(t, p.ValuePoint)
	}
	if len(tl.Unrecorded) != 1 || !tl.Unrecorded[0].From.Equal(t0) || !tl.Unrecorded[0].To.Equal(minute(1)) {
		t.Errorf("unrecorded = %+v", tl.Unrecorded)
	}
	if len(tl.Revisions) != 4 || tl.Revisions[0].Comparable || !tl.Revisions[1].Comparable || tl.Revisions[1].Condition.Threshold != 0.1 ||
		!tl.Revisions[2].Comparable || tl.Revisions[3].Comparable || tl.Revisions[3].Condition != nil {
		t.Errorf("revisions = %+v", tl.Revisions)
	}
	for _, p := range tl.Points {
		if p.Revision == 1 && num(p.Value) != 0.2 {
			t.Errorf("revision 1 is lt: the worst value is the minimum, got %+v", p)
		}
	}
	// 정의가 아주 자주 바뀌면 최근 구간만 담고 잘렸다고 한다
	rows = nil
	for i := range TimelineMaxRevisions + 5 {
		rows = append(rows, at(i, int64(i+1), fp(0.1)))
	}
	tl = ReduceTimeline(rows, nil, v3, t0, t0.Add(2*time.Hour))
	if !tl.Truncated || len(tl.Revisions) != TimelineMaxRevisions || tl.Points[0].Revision != tl.Revisions[0].Revision {
		t.Errorf("truncated = %v revisions %d first point %d", tl.Truncated, len(tl.Revisions), tl.Points[0].Revision)
	}
}

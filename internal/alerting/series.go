package alerting

import (
	"slices"
	"strings"
	"time"

	"github.com/polynomeer/montracer/internal/metricvalue"
	"github.com/polynomeer/montracer/internal/monitor"
)

// 값 시계열 (ADR 0077 §1). dry-run group과 상세 timeline이 같은 모양을 쓴다.
//   - 칸의 값은 조건 방향으로 가장 나쁜 값이다. 평균내지 않는다 — 잠깐 넘은 값이 임계선 아래로 감춰지고,
//     percentile 평균은 계약 5가 금지한다.
//   - 값이 없는 시점을 감추지 않는다: Evaluations = 값이 있던 시점 + Missing + Errors (계약 6).

// SeriesMaxPoints는 dry-run group 시계열의 점 수 상한이다(24시간이면 5분 칸).
const SeriesMaxPoints = 288

// ValuePoint는 시계열의 칸 하나다.
type ValuePoint struct {
	Start time.Time `json:"start"` // 칸의 첫 평가 시점
	End   time.Time `json:"end"`   // 칸의 마지막 평가 시점
	// Value는 칸에서 가장 나쁜 값이다. Requests(error_ratio)·Partial은 그 값을 만든 시점의 것이다(칸의 합이 아니다).
	// 값이 없으면 Requests는 Reason을 낸 시점의 요청 수다(요청 부족이 몇 건이었나).
	Value       *float64 `json:"value"`
	Requests    *float64 `json:"requests"`
	Partial     bool     `json:"partial"`
	Evaluations int      `json:"evaluations"`
	Missing     int      `json:"missing"` // 평가했지만 값이 없음
	Errors      int      `json:"errors"`  // 평가하지 못함(조회 실패·group 상한 초과)
	Reason      *string  `json:"reason"`  // 값이 전혀 없는 칸의 사유. 오류가 있으면 오류 사유
}

// ValueSeries는 group 하나의 값 시계열이다(시간순).
type ValueSeries struct {
	BucketSeconds int          `json:"bucket_seconds"`
	Points        []ValuePoint `json:"points"`
}

// Observation은 평가 시점 하나의 group 결과다. Value가 nil이면 Reason이 있다. Error면 평가하지 못한 시점이다.
type Observation struct {
	At       time.Time
	Value    *float64
	Requests *float64
	Partial  bool
	Reason   string
	Error    bool
}

// LowerIsWorse는 조건이 작은 값을 나쁘게 보는지다(lt·lte).
func LowerIsWorse(c monitor.Condition) bool { return c.Operator == "lt" || c.Operator == "lte" }

// worse는 a가 b보다 조건 방향으로 더 나쁜지다(같으면 false).
func worse(c monitor.Condition, a, b float64) bool {
	if LowerIsWorse(c) {
		return a < b
	}
	return a > b
}

// 값이 없는 이유의 대표 순서: 데이터 이상 → 요청 부족 → 요청 없음 → group 사라짐 → 데이터 없음.
// 앞의 것이 더 구체적이다(reasonOrder를 잇는다). 모르는 사유는 데이터 이상과 같은 자리다.
var noValueOrder = []string{ReasonBelowMinimum, ReasonNoRequests, ReasonGroupMissing, ReasonStaleWatermark, ReasonNoWatermark, metricvalue.ReasonNoData}

func noValueRank(reason string) int {
	if i := slices.Index(reasonOrder, reason); i >= 0 && reason != metricvalue.ReasonNoData {
		return i
	}
	if i := slices.Index(noValueOrder, reason); i >= 0 {
		return len(reasonOrder) + i
	}
	return len(reasonOrder) - 1
}

// noValueBefore는 값 없는 결과 a가 b보다 앞선 대표인지다: 사유 순서 → 요청 수 많은 순(모름은 뒤).
func noValueBefore(aReason string, aReq *float64, bReason string, bReq *float64) bool {
	if ra, rb := noValueRank(aReason), noValueRank(bReason); ra != rb {
		return ra < rb
	}
	if aReq == nil || bReq == nil {
		return aReq != nil && bReq == nil
	}
	return *aReq > *bReq
}

// add는 평가 시점 하나를 칸에 더한다. 시간순으로 불러야 한다(같으면 앞 시점이 남는다).
func (p *ValuePoint) add(c monitor.Condition, o Observation) {
	if p.Evaluations == 0 {
		p.Start = o.At
	}
	p.End = o.At
	p.Evaluations++
	switch {
	case o.Error:
		p.Errors++
		if p.Value == nil && p.Errors == 1 {
			r := o.Reason
			p.Reason, p.Requests = &r, nil // 오류가 하나라도 있으면 오류 사유다
		}
	case o.Value == nil:
		p.Missing++
		if p.Value == nil && p.Errors == 0 && (p.Reason == nil || noValueBefore(o.Reason, o.Requests, *p.Reason, p.Requests)) {
			r := o.Reason
			p.Reason, p.Requests = &r, o.Requests
		}
	default:
		if p.Value == nil || worse(c, *o.Value, *p.Value) {
			v := *o.Value
			p.Value, p.Requests, p.Partial, p.Reason = &v, o.Requests, o.Partial, nil
		}
	}
}

// Representative는 평가 한 번을 대표하는 결과다(monitor_evaluations의 값 열, ADR 0077 §3).
type Representative struct {
	ValueGroups int      // 값이 있는 group 수(고를 수 있던 것 중)
	Worst       *float64 // 조건 방향으로 가장 나쁜 값
	GroupKey    *string  // 대표 group. 평가하지 못했거나 group이 없으면 nil
	Requests    *float64 // 대표 group의 요청 수(error_ratio)
	Partial     bool     // 일부 window만으로 계산한 값
	Reason      string   // 값 있는 group이 없을 때의 사유
	Repeated    bool     // 모든 group이 이미 판정한 window였다(상태를 바꾸지 않았다)
}

// Represent는 평가 결과에서 대표를 고른다. 값이 있으면 가장 나쁜 값의 group, 없으면 noValueBefore가 앞선 group이고
// 같으면 group key가 앞선 쪽이다(ev.Groups는 key 순서다).
//
// 반복은 group마다 다르다: 같은 window를 다시 평가할 때 늦게 도착한 데이터로 처음 나타난 group은 새로 판정되고 경보도 낼 수 있다.
// 그래서 새로 판정한 group이 하나라도 있으면 그중에서만 고른다(남는 값은 늘 판정에 쓴 값이다). monitor 수준 결측·오류는 어느 group의 일도 아니라 사유만 남긴다.
func Represent(c monitor.Condition, ev MonitorEval) Representative {
	if ev.Status != MonitorEvaluated {
		return Representative{Reason: ev.Reason}
	}
	out := Representative{Reason: metricvalue.ReasonNoData}
	out.Repeated = len(ev.Groups) > 0 && !slices.ContainsFunc(ev.Groups, func(g GroupEval) bool { return !g.Transition.Repeated })
	var value, none *GroupEval
	for i := range ev.Groups {
		g := &ev.Groups[i]
		if g.Transition.Repeated && !out.Repeated {
			continue
		}
		if g.Value != nil {
			out.ValueGroups++
			if value == nil || worse(c, *g.Value, *value.Value) {
				value = g
			}
			continue
		}
		if none == nil || noValueBefore(g.Reason, g.Total, none.Reason, none.Total) {
			none = g
		}
	}
	switch {
	case value != nil:
		v, k := *value.Value, value.Key
		out.Worst, out.GroupKey, out.Requests, out.Partial, out.Reason = &v, &k, value.Total, value.Partial, ""
	case none != nil:
		k := none.Key
		out.GroupKey, out.Requests, out.Reason = &k, none.Total, none.Reason
	}
	return out
}

// SameValueDefinition은 두 정의의 평가 값을 한 선으로 이어도 되는지다(ADR 0077 §3): 같은 대상·계산·window이고
// 나쁜 방향도 같아야 한다 — 방향이 다르면 기록된 "가장 나쁜 값"이 반대쪽 끝이라 서로 다른 값이다.
// 이름·임계값·for_seconds·알림만 다르면 이어진다.
func SameValueDefinition(a, b monitor.Spec) bool {
	return a.WindowSeconds == b.WindowSeconds && LowerIsWorse(a.Condition) == LowerIsWorse(b.Condition) &&
		equalPtr(a.MinimumRequests, b.MinimumRequests) && sameQuery(a.Query, b.Query)
}

func sameQuery(a, b monitor.Query) bool {
	ga, gb := slices.Clone(a.GroupBy), slices.Clone(b.GroupBy)
	slices.Sort(ga)
	slices.Sort(gb)
	return a.Kind == b.Kind && a.Metric == b.Metric && equalPtr(a.Aggregation, b.Aggregation) && slices.Equal(ga, gb) &&
		filterKey(a.Filter) == filterKey(b.Filter)
}

// filterKey는 AND·eq뿐인 filter를 순서와 무관한 문자열로 바꾼다.
func filterKey(n *monitor.FilterNode) string {
	var ms []string
	var walk func(*monitor.FilterNode)
	walk = func(n *monitor.FilterNode) {
		if n == nil {
			return
		}
		if n.Op == "and" {
			for i := range n.Args {
				walk(&n.Args[i])
			}
			return
		}
		v := ""
		if n.Value != nil {
			v = *n.Value
		}
		ms = append(ms, seriesKey([]string{n.Op, n.Field, v}))
	}
	walk(n)
	slices.Sort(ms)
	return strings.Join(ms, "&")
}

func equalPtr[T comparable](a, b *T) bool {
	if a == nil || b == nil {
		return a == b
	}
	return *a == *b
}

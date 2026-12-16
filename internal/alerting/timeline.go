package alerting

import (
	"time"

	"github.com/polynomeer/montracer/internal/monitor"
)

// 평가 기록의 값 시계열 (ADR 0077 §3). 평가 목록은 최근 2,000개에서 잘려 30초 주기면 24시간도 담지 못한다.
// 그래서 기간 전체의 기록을 서버에서 칸으로 줄인다. 값을 다시 계산하지 않는다.

const (
	// TimelineMaxPoints는 timeline 시계열의 칸 수 상한이다(revision 경계에서 나뉜 칸은 revision 수만큼 더 있을 수 있다).
	TimelineMaxPoints = 300
	// TimelineMaxRevisions는 담는 정의 구간 수다(최근부터). 넘으면 그 앞은 담지 않고 Truncated다.
	TimelineMaxRevisions = 50
)

// EvaluationValue는 평가 기록 한 건의 값 열이다(monitor_evaluations, 시간순으로 쓴다).
type EvaluationValue struct {
	Slot        time.Time
	Revision    int64
	Status      string // MonitorEvaluated | MonitorNoData | MonitorError
	WindowEnd   *time.Time
	ValueGroups *int // nil이면 값을 기록하지 않는 worker가 쓴 행이다
	Worst       *float64
	GroupHash   *string
	Requests    *float64
	Partial     bool
	Reason      string
}

// TimelinePoint는 timeline 칸 하나다. GroupHash는 값(또는 사유)을 낸 대표 group이다.
type TimelinePoint struct {
	ValuePoint
	Revision  int64
	GroupHash *string
}

// RevisionSpan은 같은 정의로 평가한 구간이다(From·To는 첫·마지막 평가 slot).
type RevisionSpan struct {
	Revision int64
	From, To time.Time
	// Condition은 그 정의의 조건이다. 정의를 읽지 못하면 nil이다.
	Condition *monitor.Condition
	// Comparable은 값의 정의가 지금과 같은지다. 다르면 지금 값과 한 축에 그리지 않는다.
	Comparable bool
}

// Span은 시간 구간이다(양 끝 포함).
type Span struct{ From, To time.Time }

// Timeline은 평가 기록의 값 시계열이다.
type Timeline struct {
	BucketSeconds int
	Points        []TimelinePoint
	Revisions     []RevisionSpan
	Unrecorded    []Span // 값을 기록하지 않은 평가 구간(값 없음이 아니다, 계약 6)
	Truncated     bool
}

// ReduceTimeline은 [from, to)의 평가 기록을 칸으로 줄인다. rows는 시간순이고 from보다 앞선 행이 있으면 반복 window 판단에만 쓴다.
//   - 칸은 epoch에 맞추고 평가 주기의 배수다. revision 경계를 넘지 않는다. 평가가 없던 칸은 점이 없다.
//   - 같은 window를 다시 평가한 행은 처음 것만 쓴다 — 두 번째 값은 상태를 바꾸지 않았다(ADR 0050). 오류·결측은 window를
//     쓰지 않았으므로 그대로 센다.
func ReduceTimeline(rows []EvaluationValue, specs map[int64]monitor.Spec, current monitor.Spec, from, to time.Time) Timeline {
	tl := Timeline{Points: []TimelinePoint{}, Revisions: []RevisionSpan{}, Unrecorded: []Span{}}
	interval := max(current.EvaluationSeconds, 30)
	for _, r := range rows {
		if s, ok := specs[r.Revision]; ok {
			interval = max(interval, s.EvaluationSeconds)
		}
	}
	tl.BucketSeconds = bucketSeconds(to.Sub(from), interval)
	bucket := int64(tl.BucketSeconds)
	type windowKey struct {
		revision int64
		end      int64
	}
	judged := map[windowKey]bool{}
	var pointBucket int64
	for _, r := range rows {
		repeated := false
		if r.Status == MonitorEvaluated && r.WindowEnd != nil {
			k := windowKey{r.Revision, r.WindowEnd.UnixNano()}
			repeated = judged[k]
			judged[k] = true
		}
		if r.Slot.Before(from) || !r.Slot.Before(to) {
			continue
		}
		slot := r.Slot.UTC()
		if n := len(tl.Revisions); n == 0 || tl.Revisions[n-1].Revision != r.Revision {
			span := RevisionSpan{Revision: r.Revision, From: slot, To: slot}
			if s, ok := specs[r.Revision]; ok {
				c := s.Condition
				span.Condition, span.Comparable = &c, SameValueDefinition(s, current)
			}
			tl.Revisions = append(tl.Revisions, span)
		} else {
			tl.Revisions[n-1].To = slot
		}
		if r.ValueGroups == nil {
			if n := len(tl.Unrecorded); n > 0 && slot.Sub(tl.Unrecorded[n-1].To) <= time.Duration(bucket)*time.Second {
				tl.Unrecorded[n-1].To = slot
			} else {
				tl.Unrecorded = append(tl.Unrecorded, Span{From: slot, To: slot})
			}
			continue
		}
		if repeated {
			continue
		}
		b := slot.Unix() / bucket
		if n := len(tl.Points); n == 0 || pointBucket != b || tl.Points[n-1].Revision != r.Revision {
			tl.Points, pointBucket = append(tl.Points, TimelinePoint{Revision: r.Revision}), b
		}
		p := &tl.Points[len(tl.Points)-1]
		// 정의를 읽지 못하면 방향을 모른다. 그런 평가는 오류(invalid_spec)라 값이 없다
		before := p.ValuePoint
		p.add(specs[r.Revision].Condition, Observation{At: slot, Value: r.Worst, Requests: r.Requests, Partial: r.Partial,
			Reason: r.Reason, Error: r.Status == MonitorError})
		if before.Evaluations == 0 || before.Value != p.Value || before.Reason != p.Reason {
			p.GroupHash = r.GroupHash // 값이나 사유를 이 평가가 냈다
		}
	}
	if n := len(tl.Revisions); n > TimelineMaxRevisions {
		tl.Truncated = true
		tl.Revisions = tl.Revisions[n-TimelineMaxRevisions:]
		cut := tl.Revisions[0].From
		i := 0
		for i < len(tl.Points) && tl.Points[i].Start.Before(cut) {
			i++
		}
		tl.Points = tl.Points[i:]
		j := 0
		for j < len(tl.Unrecorded) && tl.Unrecorded[j].To.Before(cut) {
			j++
		}
		tl.Unrecorded = tl.Unrecorded[j:]
	}
	return tl
}

// bucketSeconds는 range를 TimelineMaxPoints칸 안에 담는, 평가 주기의 배수인 칸 길이다.
// epoch에 맞춘 칸은 양 끝이 잘려 한 칸 더 생길 수 있어 하나를 뺀다.
func bucketSeconds(r time.Duration, interval int) int {
	secs := int((r + time.Second - 1) / time.Second)
	per := TimelineMaxPoints - 1
	need := (secs + per - 1) / per
	return max((need+interval-1)/interval, 1) * interval
}

// S02 배포 이벤트 (D05 §05, UC02, ADR 0076). 기록된 배포 목록과 RED 차트의 표시선.
// - 표시선은 시각만 표시한다. 인과를 단정하지 않는다.
// - 전후 비교는 배포 시각 앞뒤 범위로 같은 서비스의 RED를 연다. RED는 비샘플링 metric이다(계약 5).
// - "기록된 배포 없음"은 배포가 없었다는 뜻이 아니다(이벤트를 보내지 않으면 기록이 없다, 계약 6). 404는 기능 꺼짐이다.
// - commit은 글자 그대로 보인다. 저장소 URL을 모르므로 링크를 만들지 않는다.
import { Link, useSearchParams } from 'react-router';
import { DEPLOYMENT_PAGE, MAX_DEPLOYMENT_RANGE_MS, listDeployments, type Deployment, type DeploymentQuery } from '../../api/deployments.ts';
import type { ServiceItem } from '../../api/types.ts';
import { useSearchPages } from '../../api/useSearchPages.ts';
import { useRemote } from '../../api/useRemote.ts';
import { MAX_FUTURE_SKEW_MS, contextOnly } from '../../app/context.ts';
import { formatClock, formatDateTime } from './format.ts';
import { EmptyState, ErrorNotice, Skeleton } from './states.tsx';
import type { ChartMarker } from './MetricChart.tsx';

/** 전후 비교 폭: 배포 앞뒤 1시간(요청량·오류율·p95 변화를 한 화면에서 볼 수 있는 폭, 시작값). */
export const AROUND_DEPLOYMENT_MS = 60 * 60_000;

/** 서비스의 배포 조회 조건. 환경 속성이 없는 서비스('')는 환경을 거르지 않는다. */
export function deploymentQuery(svc: Pick<ServiceItem, 'name' | 'namespace' | 'environment'>, fromMs: number, toMs: number): DeploymentQuery {
  return {
    serviceName: svc.name,
    namespace: svc.namespace,
    environment: svc.environment === '' ? null : svc.environment,
    fromIso: new Date(fromMs).toISOString(),
    toIso: new Date(toMs).toISOString(),
  };
}

/** 같은 서비스 개요를 배포 앞뒤 범위로 여는 query. 끝은 지금 + 4분을 넘지 않는다(조사 context가 5분 넘게 미래인 끝을 거절한다). */
export function aroundDeploymentSearch(params: URLSearchParams, occurredIso: string, nowMs: number): string {
  const t = Date.parse(occurredIso);
  const q = new URLSearchParams(contextOnly(params));
  q.delete('range');
  q.delete('tab');
  q.set('from', new Date(t - AROUND_DEPLOYMENT_MS).toISOString());
  q.set('to', new Date(Math.min(t + AROUND_DEPLOYMENT_MS, nowMs + MAX_FUTURE_SKEW_MS - 60_000)).toISOString());
  return `?${q.toString()}`;
}

/** 범위 안 배포의 표시선 값 */
export function deploymentMarkers(rows: readonly Deployment[]): ChartMarker[] {
  return rows.map((d) => ({ tMs: Date.parse(d.occurred_at), label: `배포 ${d.version}` }));
}

/** S02 개요: RED 차트 표시선용 조회. 꺼짐(404)·권한 없음·실패는 "표시선 없음"으로 단정하지 않는다. */
export function useDeploymentMarkers(org: string, svc: ServiceItem, fromMs: number, toMs: number, refreshTick: number, enabled: boolean) {
  const q = deploymentQuery(svc, fromMs, toMs);
  return useRemote(enabled ? `${org}|deployments|${JSON.stringify(q)}` : null, refreshTick, (signal) => listDeployments(q, null, signal));
}

/** 개요의 "이 범위의 배포" 줄: 표시선의 키보드·낭독기 대안이자 전후 비교 진입점. */
export function DeploymentStrip({ remote, timeZone, nowMs }: { remote: ReturnType<typeof useDeploymentMarkers>; timeZone: string; nowMs: number }) {
  const [params] = useSearchParams();
  if (remote.error?.status === 404) return null; // 기능 꺼짐
  if (remote.error !== null) {
    return (
      <p className="mt-label mt-deploy-strip" role="note">
        {remote.error.status === 403 ? '배포 표시를 볼 권한이 없습니다.' : '배포 표시를 불러오지 못했습니다. 표시선이 없어도 배포가 없었다는 뜻이 아닙니다.'}
      </p>
    );
  }
  const rows = remote.data;
  if (rows === null) return null;
  const tab = new URLSearchParams(params);
  tab.set('tab', 'deployments');
  return (
    <section className="mt-deploy-strip" aria-label="이 범위의 배포">
      <span className="mt-label">
        <span className="mt-deploy-swatch" aria-hidden="true" /> 이 범위의 배포
      </span>
      {rows.length === 0 ? (
        <span className="mt-muted">기록된 배포 없음</span>
      ) : (
        <ul className="mt-deploy-strip__list">
          {rows.slice(0, 5).map((d) => (
            <li key={d.id}>
              <Link to={{ search: aroundDeploymentSearch(params, d.occurred_at, nowMs) }}>
                {formatClock(Date.parse(d.occurred_at), timeZone, true)} · <span className="mt-mono">{d.version}</span> 전후 보기
              </Link>
            </li>
          ))}
        </ul>
      )}
      {(rows.length > 5 || remote.nextCursor !== null) && (
        <Link to={{ search: `?${tab.toString()}` }}>
          {remote.nextCursor !== null ? `최근 ${String(DEPLOYMENT_PAGE)}개 이상 — 모두 보기` : '모두 보기'}
        </Link>
      )}
    </section>
  );
}

/** S02 배포 탭: 범위 안의 기록된 배포 목록(시각 최신순, cursor). */
export function DeploymentTab({
  org,
  svc,
  fromMs,
  toMs,
  nowMs,
  timeZone,
  refreshTick,
}: {
  org: string;
  svc: ServiceItem;
  fromMs: number;
  toMs: number;
  nowMs: number;
  timeZone: string;
  refreshTick: number;
}) {
  const [params] = useSearchParams();
  const tooLong = toMs - fromMs > MAX_DEPLOYMENT_RANGE_MS;
  const q = deploymentQuery(svc, fromMs, toMs);
  const key = tooLong ? null : `${org}|deployments-tab|${JSON.stringify(q)}`;
  const { state, loadMore } = useSearchPages<Deployment>(key, tooLong ? null : { range: { from: q.fromIso, to: q.toIso } }, refreshTick, (body, signal) =>
    listDeployments(q, body.cursor ?? null, signal),
  );
  if (tooLong) {
    return (
      <div className="mt-notice mt-notice--warning" role="alert">
        배포 기록은 395일까지 보존하고 조회합니다. 시간 범위를 줄이세요.
      </div>
    );
  }
  if (state.error?.status === 404) {
    return (
      <EmptyState reason="disabled" title="이 배포에서는 배포 이벤트를 쓸 수 없습니다">
        배포 이벤트 API가 꺼져 있습니다.
      </EmptyState>
    );
  }
  if (state.error?.status === 403) {
    return (
      <EmptyState reason="forbidden" title="배포 기록을 볼 권한이 없습니다">
        telemetry 조회 권한이 필요합니다. environment로 제한된 key라면 그 환경의 서비스만 볼 수 있습니다.
      </EmptyState>
    );
  }
  return (
    <section className="mt-card mt-card--flush" aria-labelledby="deployments-title">
      <div className="mt-card__head">
        <h2 id="deployments-title" className="mt-card__title">
          기록된 배포
        </h2>
        <span className="mt-label">
          {state.rows.length.toLocaleString('ko-KR')}개{state.nextCursor !== null ? ' 이상' : ''} · 시각 최신순 · CI가 보낸 배포 이벤트
        </span>
      </div>
      {state.error !== null && <ErrorNotice error={state.error} lastSuccessMs={state.rows.length > 0 ? state.lastSuccessMs : null} timeZone={timeZone} onRetry={loadMore} />}
      {state.status === 'loading' ? (
        <Skeleton height={120} label="배포 기록을 불러오는 중" />
      ) : state.status === 'success' && state.rows.length === 0 ? (
        <EmptyState inline reason="unknown" title="이 범위에 기록된 배포가 없습니다">
          배포가 없었다는 뜻이 아닙니다. CI에서 <code className="mt-mono">POST /api/v1/deployments</code>로 배포 이벤트를 보내면 여기와 차트에 표시됩니다.
        </EmptyState>
      ) : state.rows.length > 0 ? (
        <div className="mt-scroll-x">
          <table className="mt-table">
            <thead>
              <tr>
                <th scope="col">시각</th>
                <th scope="col">버전</th>
                <th scope="col">Commit</th>
                <th scope="col">환경</th>
                <th scope="col">Namespace</th>
                <th scope="col">
                  <span className="mt-visually-hidden">동작</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {state.rows.map((d) => (
                <tr key={d.id}>
                  <td className="mt-mono">{formatDateTime(d.occurred_at, timeZone)}</td>
                  <td className="mt-mono">{d.version}</td>
                  <td className="mt-mono">{d.commit ?? <span className="mt-muted">정보 없음</span>}</td>
                  <td>{d.environment}</td>
                  <td>{d.service_namespace === '' ? <span className="mt-muted">없음</span> : d.service_namespace}</td>
                  <td>
                    <Link to={{ search: aroundDeploymentSearch(params, d.occurred_at, nowMs) }} aria-label={`${d.version} 배포 전후 RED 보기`}>
                      전후 보기
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <div className="mt-card__footer">
        {state.nextCursor !== null && (
          <button type="button" className="mt-button" onClick={loadMore} disabled={state.loadingMore}>
            {state.loadingMore ? '불러오는 중…' : `다음 ${String(DEPLOYMENT_PAGE)}개`}
          </button>
        )}
        <span className="mt-label">전후 보기는 배포 앞뒤 1시간의 비샘플링 metric(RED)을 엽니다. 시간이 겹친다고 원인이라는 뜻은 아닙니다.</span>
      </div>
    </section>
  );
}

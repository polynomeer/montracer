// S02 배포 이벤트 (D05 §05, UC02, ADR 0076). 기록된 배포 목록과 RED 차트의 표시선.
// - 표시선은 시각만 표시한다. 인과를 단정하지 않는다.
// - 전후 비교는 배포 시각 앞뒤 범위로 같은 서비스의 RED를 연다. RED는 비샘플링 metric이다(계약 5).
// - "기록된 배포 없음"은 배포가 없었다는 뜻이 아니다(이벤트를 보내지 않으면 기록이 없다, 계약 6). 404는 기능 꺼짐이다.
// - commit은 글자 그대로 보인다. 저장소 URL을 모르므로 링크를 만들지 않는다.
import { Link, useSearchParams } from 'react-router';
import { DEPLOYMENT_PAGE, listDeployments, type Deployment, type DeploymentQuery } from '../../api/deployments.ts';
import type { ServiceItem } from '../../api/types.ts';
import { useSearchPages } from '../../api/useSearchPages.ts';
import { useRemote } from '../../api/useRemote.ts';
import { MAX_FUTURE_SKEW_MS, contextOnly } from '../../app/context.ts';
import { formatClock, formatDateTime } from './format.ts';
import { EmptyState, ErrorNotice, Skeleton } from './states.tsx';
import type { ChartMarker } from './MetricChart.tsx';

/** 전후 비교 폭: 배포 앞뒤 1시간(요청량·오류율·p95 변화를 한 화면에서 볼 수 있는 폭, 시작값). */
export const AROUND_DEPLOYMENT_MS = 60 * 60_000;

/** 배포 기록 보존(ADR 0076 §1). */
export const DEPLOYMENT_RETENTION_MS = 395 * 24 * 60 * 60_000;
/** 전후 보기가 읽는 1분 rollup 보존(ADR 0028). 그보다 오래된 범위는 차트가 비어 계측 문제처럼 보인다. */
export const MINUTE_ROLLUP_RETENTION_MS = 90 * 24 * 60 * 60_000;

/** 전후 범위가 1분 rollup 보존 안인지. 아니면 전후 보기를 열지 않고 이유를 보인다(보존 만료를 계측 문제로 안내하지 않게, 계약 6). */
export function canCompareAround(occurredIso: string, nowMs: number): boolean {
  return Date.parse(occurredIso) - AROUND_DEPLOYMENT_MS >= nowMs - MINUTE_ROLLUP_RETENTION_MS;
}

/** 범위 앞쪽이 배포 기록 보존 밖이면 그 경계 시각이다. 아니면 null. */
export function retentionBoundary(fromMs: number, nowMs: number): number | null {
  const edge = nowMs - DEPLOYMENT_RETENTION_MS;
  return fromMs < edge ? edge : null;
}

const NOT_COMPARABLE = '1분 해상도 보존(90일) 밖이라 전후 비교 불가';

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
  q.set('from', new Date(t - AROUND_DEPLOYMENT_MS).toISOString());
  q.set('to', new Date(Math.min(t + AROUND_DEPLOYMENT_MS, nowMs + MAX_FUTURE_SKEW_MS - 60_000)).toISOString());
  return `?${q.toString()}`;
}

/** 환경 속성이 없는 서비스는 같은 이름의 모든 환경 기록을 보므로 어느 환경인지 함께 적는다. */
const versionLabel = (d: Deployment, withEnvironment: boolean) => (withEnvironment ? `${d.version} (${d.environment})` : d.version);

/** 범위 안 배포의 표시선 값. 전후 비교가 가능하면 onSelect로 그 범위를 연다(D05 §05 marker 클릭). */
export function deploymentMarkers(rows: readonly Deployment[], withEnvironment: boolean, nowMs: number, onSelect: (d: Deployment) => void): ChartMarker[] {
  return rows.map((d) => ({
    id: d.id,
    tMs: Date.parse(d.occurred_at),
    label: `배포 ${versionLabel(d, withEnvironment)}`,
    ...(canCompareAround(d.occurred_at, nowMs) ? { onSelect: () => onSelect(d) } : {}),
  }));
}

/** S02 개요: RED 차트 표시선용 조회. 꺼짐(404)·권한 없음·실패는 "표시선 없음"으로 단정하지 않는다. */
export function useDeploymentMarkers(org: string, svc: ServiceItem, fromMs: number, toMs: number, refreshTick: number, enabled: boolean) {
  const q = deploymentQuery(svc, fromMs, toMs);
  return useRemote(enabled ? `${org}|deployments|${JSON.stringify(q)}` : null, refreshTick, (signal) => listDeployments(q, null, signal));
}

/** 개요의 "이 범위의 배포" 줄: 표시선의 키보드·낭독기 대안이자 전후 비교 진입점. */
export function DeploymentStrip({
  remote,
  timeZone,
  nowMs,
  fromMs,
  withEnvironment,
}: {
  remote: ReturnType<typeof useDeploymentMarkers>;
  timeZone: string;
  nowMs: number;
  fromMs: number;
  withEnvironment: boolean;
}) {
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
  if (rows === null) {
    return (
      <p className="mt-label mt-deploy-strip" role="status">
        배포 표시 확인 중
      </p>
    );
  }
  const boundary = retentionBoundary(fromMs, nowMs);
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
              {canCompareAround(d.occurred_at, nowMs) ? (
                <Link to={{ search: aroundDeploymentSearch(params, d.occurred_at, nowMs) }}>
                  {formatClock(Date.parse(d.occurred_at), timeZone, true)} · <span className="mt-mono">{versionLabel(d, withEnvironment)}</span> 전후 보기
                </Link>
              ) : (
                <span>
                  {formatClock(Date.parse(d.occurred_at), timeZone, true)} · <span className="mt-mono">{versionLabel(d, withEnvironment)}</span> · <span className="mt-muted">{NOT_COMPARABLE}</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {(rows.length > 5 || remote.nextCursor !== null) && (
        <Link to={{ search: `?${tab.toString()}` }}>
          {remote.nextCursor !== null ? `표시선은 최근 ${String(DEPLOYMENT_PAGE)}개까지(앞 구간 생략) — 모두 보기` : '모두 보기'}
        </Link>
      )}
      {boundary !== null && <span className="mt-muted">{formatClock(boundary, timeZone, true)} 이전은 배포 기록 보존(395일) 밖입니다.</span>}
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
  onRefresh,
}: {
  org: string;
  svc: ServiceItem;
  fromMs: number;
  toMs: number;
  nowMs: number;
  timeZone: string;
  refreshTick: number;
  onRefresh: () => void;
}) {
  const [params] = useSearchParams();
  // 범위 길이는 조사 context가 395일로 막는다. 나이는 막지 않으므로 보존 경계를 따로 알린다
  const boundary = retentionBoundary(fromMs, nowMs);
  const withEnvironment = svc.environment === '';
  const q = deploymentQuery(svc, fromMs, toMs);
  const key = `${org}|deployments-tab|${JSON.stringify(q)}`;
  const { state, loadMore } = useSearchPages<Deployment>(key, { range: { from: q.fromIso, to: q.toIso } }, refreshTick, (body, signal) =>
    listDeployments(q, body.cursor ?? null, signal),
  );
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
          {/* 불러오는 중·실패에는 개수를 말하지 않는다("0개"로 보이지 않게, 계약 6) */}
          {(state.status === 'success' || state.rows.length > 0) && `${state.rows.length.toLocaleString('ko-KR')}개${state.nextCursor !== null ? ' 이상' : ''} · `}
          시각 최신순 · CI가 보낸 배포 이벤트
        </span>
      </div>
      {boundary !== null && (
        <div className="mt-notice mt-notice--info" role="note">
          {formatClock(boundary, timeZone, true)} 이전은 배포 기록 보존(395일) 밖입니다. 그 앞 구간의 기록은 보이지 않습니다.
        </div>
      )}
      {state.error !== null && (
        <ErrorNotice
          error={state.error}
          lastSuccessMs={state.rows.length > 0 ? state.lastSuccessMs : null}
          timeZone={timeZone}
          onRetry={state.rows.length > 0 && state.nextCursor !== null ? loadMore : onRefresh}
        />
      )}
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
                  <td className="mt-mono">{versionLabel(d, false)}</td>
                  <td className="mt-mono">{d.commit ?? <span className="mt-muted">정보 없음</span>}</td>
                  <td>{d.environment}</td>
                  <td>{d.service_namespace === '' ? <span className="mt-muted">없음</span> : d.service_namespace}</td>
                  <td>
                    {canCompareAround(d.occurred_at, nowMs) ? (
                      <Link to={{ search: aroundDeploymentSearch(params, d.occurred_at, nowMs) }} aria-label={`${d.version} 배포 전후 RED 보기`}>
                        전후 보기
                      </Link>
                    ) : (
                      <span className="mt-muted">{NOT_COMPARABLE}</span>
                    )}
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
        <span className="mt-label">전후 보기는 배포 앞뒤 1시간(최근 배포는 지금까지)의 비샘플링 metric(RED)을 엽니다. 시간이 겹친다고 원인이라는 뜻은 아닙니다.</span>
      </div>
    </section>
  );
}

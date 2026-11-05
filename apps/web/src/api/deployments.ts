// control-api 배포 이벤트 조회 (D02 §14, ADR 0076).
// - 빈 결과는 "기록된 배포 없음"이다. 배포가 없었다는 뜻이 아니다(계약 6). 404는 기능 꺼짐이다.
// - 서비스는 자연 키(이름·namespace·환경)로 맞춘다. 이름은 대소문자를 무시한다.
import type { Schema } from '@montracer/query-schema';
import { apiRequest, type ApiResult } from './client.ts';

export type Deployment = Schema<'Deployment'>;

/** 조회 범위 상한(보존 395일과 같다). */
export const MAX_DEPLOYMENT_RANGE_MS = 395 * 24 * 3600 * 1000;
export const DEPLOYMENT_PAGE = 100;

export interface DeploymentQuery {
  serviceName: string;
  /** 서비스의 namespace. ""이면 namespace 없는 서비스만이다 */
  namespace: string;
  /** null이면 환경을 거르지 않는다(서비스에 환경 속성이 없음) */
  environment: string | null;
  fromIso: string;
  toIso: string;
}

export function listDeployments(q: DeploymentQuery, cursor: string | null, signal: AbortSignal): Promise<ApiResult<Deployment[]>> {
  const p = new URLSearchParams({ service_name: q.serviceName, service_namespace: q.namespace, from: q.fromIso, to: q.toIso, limit: String(DEPLOYMENT_PAGE) });
  if (q.environment !== null) p.set('environment', q.environment);
  if (cursor !== null) p.set('cursor', cursor);
  return apiRequest<Deployment[]>(`/deployments?${p.toString()}`, { signal });
}

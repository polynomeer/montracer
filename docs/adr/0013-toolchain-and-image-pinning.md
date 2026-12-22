# ADR 0013: 런타임·인프라 버전 고정

- 상태: 승인
- Owner: Platform
- 승인자: polynomeer
- 날짜: 2026-10-03 (결정)
- 관련: 작업계획서 §5.0, §8 #3 · D02 §01 "버전과 라이선스 관리" · D06 §07, §10

## 배경

D02 §01은 "구현 시작 시 지원 중인 안정 버전을 선정하고 이미지 digest와 lockfile로 고정, main·latest 금지"를 요구한다. 로컬 stack·CI·Go module·pnpm workspace를 만들려면 버전이 먼저 정해져야 한다.

## 결정

2026-10-03 기준 지원 중인 안정 버전으로 고정한다. 이미지는 multi-arch index digest로 참조한다.

| 구성 요소 | 버전 | 고정 위치 |
|---|---|---|
| Go | 1.26 (toolchain go1.26.12) | `go.mod` (`go`, `toolchain`), CI |
| Go module path | `github.com/polynomeer/montracer` | `go.mod` |
| Node.js | 24 LTS (24.21.0) | `.nvmrc`, `package.json` `engines`, CI |
| pnpm | 11.28.2 | `package.json` `packageManager` (corepack), `pnpm-lock.yaml` |
| PostgreSQL | 17.11 | `deploy/compose`, image digest |
| Apache Kafka (KRaft) | 4.3.1 | `deploy/compose`, image digest |
| ClickHouse | 26.8.15.10 (26.8 LTS) | `deploy/compose`, image digest |
| OTel Collector contrib | 0.161.0 | `deploy/compose`, image digest |
| Prometheus (promtool) | 3.13.2 | `deploy/compose/versions.env` image digest — 경보 규칙 검사 (2026-10-05 추가, ADR 0023) |
| TypeScript | 7.0.2 | `apps/web`·`packages/design-tokens` devDependencies, `pnpm-lock.yaml` (2026-10-07 추가, ADR 0041) |
| React · React DOM | 19.3.0 | `apps/web` dependencies (2026-10-07 추가, ADR 0041) |
| React Router | 8.5.1 | `apps/web` dependencies (2026-10-07 추가, ADR 0041) |
| Vite · @vitejs/plugin-react | 8.3.7 · 6.1.2 | `apps/web` devDependencies (2026-10-07 추가, ADR 0041) |
| Vitest · jsdom · Testing Library(react · user-event) | 5.0.3 · 30.1.2 · 16.3.3 · 14.6.7 | `apps/web` devDependencies (2026-10-07 추가, ADR 0041) |
| @types/react · @types/react-dom · @types/node | 19.3.0 · 19.3.0 · 24.19.1 | devDependencies. `@types/node`는 런타임 Node 24에 맞춘다 (2026-10-07 추가, ADR 0041) |
| openapi-typescript · TypeScript(생성 전용) | 7.13.0 · 5.9.3 | `packages/query-schema` devDependencies — 원천에서 API 타입 생성. TypeScript 7에는 compiler JS API가 없어 생성기만 5.9를 쓴다 (2026-10-19 추가, ADR 0061) |
| Ajv · ajv-formats · yaml | 8.20.0 · 3.0.1 · 2.9.1 | `apps/web` devDependencies — UI fixture의 OpenAPI 계약 검사 (2026-10-19 추가, ADR 0059) |
| Pretendard(글꼴) | 1.3.9 | `apps/web` dependencies, SIL OFL 1.1 (2026-10-07 추가, ADR 0041) |

이미지 digest의 단일 원천은 `deploy/compose/versions.env`다.

선택 이유
- Go: 1.27이 최신이지만 1.26도 지원 중인 두 minor 중 하나이고 로컬 개발 환경이 1.26이다. P0 종료 시 1.27 전환을 검토한다.
- PostgreSQL: 18이 최신이지만 설계 근거(R9)가 17 문서 기준이고, 17은 장기 지원 중이다.
- ClickHouse: LTS 라인(26.8)을 사용한다. 최신 stable(26.9)은 쓰지 않는다.
- OTel Collector: 0.162.0은 multi-arch index가 아직 없어 0.161.0을 쓴다.
- Prometheus: 경보 규칙 문법·단위 시험(promtool)에 최신 stable 3.13.2를 쓴다. 운영 Prometheus 버전은 배포 템플릿에서 같은 값을 쓴다.
- pnpm: 최신 major는 12지만, 팀 로컬 환경(11)과 맞추고 11 라인의 최신 patch를 쓴다.

## 후보

| 후보 | 이점 | 비용·위험 |
|---|---|---|
| A. 지원 중인 안정/LTS 버전 + digest 고정 (채택) | 재현성, 공급망 통제 | 주기적 갱신 작업 필요 |
| B. 항상 최신 major | 신기능 | 초기 버그·생태계 미성숙 |
| C. floating tag (`17`, `latest`) | 갱신 수고 없음 | 비재현 빌드, D02 §01 위반 |

## 결과

- 버전 갱신은 이 ADR의 표와 `deploy/compose/versions.env`, `go.mod`, `package.json`을 같은 PR에서 바꾼다.
- Dependabot/Renovate 같은 자동 갱신 도구를 쓰더라도 digest 변경 PR은 CI 통과 후 사람이 merge한다.

## Rollback

이전 digest로 되돌린다. 데이터 포맷이 바뀌는 major 업그레이드(PostgreSQL, ClickHouse, Kafka)는 별도 ADR과 migration 계획이 필요하다.

## 재검토 조건

- 분기마다, 또는 고정 버전이 지원 종료·보안 취약점 공지를 받을 때.
- P0 종료 시점 (Go 1.27, PostgreSQL 18 검토).

## 증거

- 2026-10-03 Docker Hub·nodejs.org·go.dev·npm registry 조회 결과.

## 변경 이력

- 2026-10-09: Go toolchain go1.26.8 → go1.26.9, `golang.org/x/net` v0.58.0 → v0.60.0(간접 의존, `go mod tidy`로 x/sync·x/sys·x/text도 따라 올라감). CI `govulncheck`(v1.8.0)가 새로 공지된 표준 라이브러리 취약점 11건(net/http·crypto/tls·net/textproto·html/template, GO-2026-6599·6600·6603·6605·6607·6608·6610~6613·6617)과 x/net 2건을 보고해 모든 PR의 CI가 막혔다. 재검토 조건 "고정 버전이 보안 취약점 공지를 받을 때"에 해당한다. 같은 minor 안의 patch라 API 변경은 없다. 업그레이드 뒤 govulncheck 0건, vet·golangci-lint·`go test -race` 통과(PR polynomeer/montracer#46).
- 2026-10-20: Go 직접 의존 추가 — `github.com/coreos/go-oidc/v3` v3.21.0, `golang.org/x/oauth2` v0.36.0 → v0.37.0(간접 → 직접), `github.com/go-jose/go-jose/v4` v4.1.4(go-oidc 의존, 시험에서 직접 사용). OIDC 로그인(ADR 0064). 모두 공개 2주 이상 된 버전이고, 버전은 `go.mod`·`go.sum`이 고정한다. CI `govulncheck`로 확인한다.
- 2026-10-21: Go toolchain go1.26.9 → go1.26.10. CI `govulncheck`(v1.8.0)가 새로 공지된 표준 라이브러리 취약점 GO-2026-6809(crypto/x509, 손상된 중간 인증서 불신, 1.26.10에서 수정)를 보고해 모든 PR의 go job이 실패했다. 도달 경로는 `scripts/dev/devidp`의 `http.Server.ListenAndServe` → `x509.Certificate.Verify`다(control-api·ingress 등 TLS를 쓰는 모든 서비스도 같은 표준 라이브러리를 쓴다). 의존 모듈 변경은 없다.
- 2026-12-16: 새로 공지된 취약점으로 모든 PR의 go·js job이 실패해 patch를 올렸다(PR polynomeer/montracer#97에서 발견).
  - Go toolchain go1.26.10 → go1.26.12(net/http·mime/multipart), `golang.org/x/net` v0.60.0 → v0.64.0, `github.com/go-jose/go-jose/v4` v4.1.4 → v4.1.6, 간접 의존 `klauspost/compress` v1.20.0 → v1.20.2·`andybalholm/brotli` v1.2.3 → v1.2.7. x/sync·x/sys·x/text가 따라 올라갔다. `govulncheck`(v1.8.0)가 호출 경로가 있는 취약점 11건을 보고했다(GO-2026-6810·6812·6813·6859·6865·6888·7037·7039·7049·7051·7052).
  - React Router 8.4.0 → 8.5.1. `pnpm audit`가 high 2건을 보고했다(GHSA-2rq8-3rm6-2w8f, GHSA-qhgm-jj2j-75wj).
  - 업그레이드 뒤 govulncheck 호출 경로 0건, audit high 0건(low 2·moderate 2는 기준 아래라 남음), `go vet`·`go test`·web 시험 493개 통과.
- 2026-12-22: 새로 공지된 취약점으로 js job이 실패해 patch를 올렸다(PR polynomeer/montracer#99에서 발견). 둘 다 개발·build·시험 도구(devDependencies)이고 화면의 실행 의존성이 아니다.
  - Vite 8.3.3 → 8.3.7. critical 1건(GHSA-p4f5-76q4-ffq7, 네트워크에 연 개발 서버의 원격 코드 실행).
  - 간접 의존 parse5 8.0.1 → 8.1.1(jsdom이 허용하는 범위, lockfile만). high 1건(GHSA-wp8c-jm64-5g84).

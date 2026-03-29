# 글로벌 검색 플랫폼 기술 스펙 문서

## 1. 문서 개요

- 문서명: 글로벌 검색 플랫폼 기술 스펙 문서
- 기준 문서:
  - `global-search-platform-implementation-spec.md`
  - `global-search-platform-db-design.md`
  - `global-search-platform-api-spec.md`
- 목적: 서비스 구현에 적합한 기술 선택, 시스템 아키텍처, 런타임 구조, 배포 방식, 운영 기준, 보안 기준을 정의한다.
- 범위: MVP 기준의 기술 스택과 확장 가능한 프로덕션 구조

## 2. 서비스 특성 요약

본 서비스는 아래 조건을 반드시 충족해야 한다.

- 사용자가 하나의 언어로 검색어를 입력한다.
- 사용자가 검색할 사이트를 복수 선택한다.
- 선택 사이트 수만큼 검색어를 동시에 번역한다.
- 번역된 검색어를 각 사이트에 동시에 전송한다.
- 결과를 사이트별 그리드 패널로 한 화면에 표시한다.
- 일부 사이트 실패 시 전체 요청은 유지되어야 한다.

즉, 이 서비스의 핵심 기술 요구사항은 다음 네 가지다.

- 높은 동시성 처리
- 외부 사이트별 커넥터 확장성
- 부분 실패 허용 구조
- 빠른 응답과 UI 점진 렌더링

## 3. 기술 목표

### 3.1 MVP 기술 목표

- 4개 사이트 기준 병렬 번역과 병렬 검색 안정 처리
- 5초 이내 전체 응답 완료 목표
- 부분 성공 응답 구조 제공
- 프론트엔드에서 사이트별 패널 독립 렌더링 지원
- 사이트 커넥터 추가 시 핵심 코드 영향 최소화

### 3.2 확장 기술 목표

- 사이트 10개 이상 확장 가능
- 사용자 계정/설정/검색 저장 기능 추가 가능
- B2B API 제공 가능
- 실시간 진행 상태 스트리밍 가능

## 4. 권장 기술 스택

## 4.1 프론트엔드

- Framework: `Next.js`
- Language: `TypeScript`
- Styling: `Tailwind CSS`
- Data Fetching: `TanStack Query`
- State Management: React local state + query cache
- i18n: `next-intl` 또는 `react-i18next`

### 선택 이유

- Next.js는 검색 페이지, 결과 페이지, 설정 페이지 구성에 적합하다.
- TypeScript는 사이트별 결과 패널 구조와 API 응답 모델의 안정성을 높인다.
- TanStack Query는 비동기 상태, 재시도, 로딩/에러 상태를 다루기 좋다.
- Tailwind CSS는 그리드 패널 UI를 빠르게 구성하기에 적합하다.

## 4.2 백엔드

- Runtime: `Node.js 22 LTS`
- Framework: `NestJS`
- Language: `TypeScript`
- Validation: `class-validator` 또는 `zod`
- HTTP Client: `undici` 또는 `axios`

### 선택 이유

- Node.js는 외부 HTTP 호출 중심의 I/O bound 서비스에 적합하다.
- NestJS는 모듈 분리, 의존성 주입, 테스트, 운영 구조화에 유리하다.
- TypeScript로 프론트와 백엔드 간 DTO 일관성을 유지할 수 있다.

## 4.3 데이터 저장

- Primary DB: `PostgreSQL`
- Cache: `Redis`
- Optional Queue: `BullMQ`

### 선택 이유

- PostgreSQL은 검색 세션, 사이트 메타데이터, 결과 아이템, 오류 로그를 안정적으로 관리하기 적합하다.
- Redis는 번역 결과 캐시, 짧은 TTL 검색 결과 캐시, 세션 상태 캐시에 유리하다.
- BullMQ는 향후 비동기 재시도, 배치 검색, 저장된 검색 재실행 기능 확장에 적합하다.

## 4.4 인프라

- Reverse Proxy / Edge: `Nginx` 또는 Cloud LB
- Container: `Docker`
- Orchestration: 초기 `Docker Compose`, 확장 시 `Kubernetes`
- Monitoring: `Prometheus` + `Grafana`
- Logging: `Loki` 또는 ELK
- Error Tracking: `Sentry`

## 5. 시스템 아키텍처

## 5.1 전체 구조

```text
[Browser / Web App]
        |
        v
[Next.js Frontend]
        |
        v
[API Gateway / NestJS Backend]
        |
        +---------------------------+
        |                           |
        v                           v
[Language Detection Service]   [Settings / Site Metadata]
        |
        v
[Translation Orchestrator]
        |
        v
[Search Connector Layer]
        |
        v
[Result Normalizer]
        |
        +------------+-------------+
        |            |             |
        v            v             v
[PostgreSQL]     [Redis]      [Observability Stack]
```

## 5.2 계층별 책임

### 프론트엔드

- 검색어 입력
- 검색 사이트 선택
- 검색 요청 호출
- 사이트별 결과 그리드 렌더링
- 패널별 로딩/오류/빈 결과 처리

### API 계층

- 요청 검증
- 검색 세션 생성
- 서비스 오케스트레이션
- 결과 응답 조합

### 번역 계층

- 입력 언어 감지
- 사이트별 목표 언어 매핑
- 병렬 번역 수행

### 커넥터 계층

- 사이트별 검색 요청 생성
- 사이트별 timeout 관리
- 사이트별 응답 수집

### 정규화 계층

- 사이트 응답을 공통 패널 구조로 변환
- 오류 응답을 표준 에러 구조로 변환

## 6. 백엔드 모듈 구성

## 6.1 모듈 목록

- `SearchModule`
- `SitesModule`
- `LanguageModule`
- `TranslationModule`
- `ConnectorModule`
- `NormalizationModule`
- `SettingsModule`
- `PersistenceModule`
- `ObservabilityModule`

## 6.2 모듈 상세

### SearchModule

- `POST /searches`
- `GET /searches/:id`
- `GET /searches/:id/results`
- `POST /searches/:id/retry`

### SitesModule

- 사이트 메타데이터 관리
- 활성/비활성 상태 조회
- 사이트별 언어 매핑 조회

### LanguageModule

- 입력 언어 감지
- 사이트별 목표 언어 선택

### TranslationModule

- 번역 요청 병렬 처리
- 번역 캐시 조회 및 저장

### ConnectorModule

- 사이트별 adapter 라우팅
- 동시 검색 요청 실행

### NormalizationModule

- 사이트별 응답 정규화
- 결과 아이템 표준화

### PersistenceModule

- 검색 세션 저장
- 타깃별 번역/검색 결과 저장
- 오류 기록 저장

## 7. 병렬 처리 스펙

## 7.1 처리 원칙

- 번역은 선택 사이트 수 기준으로 병렬 실행한다.
- 검색은 번역 완료된 타깃 기준으로 병렬 실행한다.
- 사이트별 요청은 서로 독립적으로 처리한다.
- 실패는 격리되어야 한다.

## 7.2 권장 구현 방식

- 번역 단계: `Promise.allSettled`
- 검색 단계: `Promise.allSettled`
- 각 사이트 요청별 timeout 적용
- 전체 세션 단위 max timeout 별도 적용

## 7.3 이유

- 일부 실패를 허용할 수 있다.
- 한 사이트 장애가 전체 요청을 막지 않는다.
- 패널별 상태를 즉시 만들 수 있다.

## 7.4 처리 예시

```text
selectedSites = 4
-> translation jobs 4개 병렬 시작
-> translation 완료된 각 job 결과 생성
-> search jobs 4개 병렬 시작
-> success/failed panel 각각 정규화
-> UI에 패널별 상태 전달
```

## 8. 커넥터 아키텍처

## 8.1 목적

검색 사이트마다 요청 형식과 응답 형식이 다르므로 adapter 패턴이 필요하다.

## 8.2 인터페이스 예시

```ts
interface SearchConnector {
  siteCode: string;
  search(input: ConnectorSearchInput): Promise<ConnectorSearchOutput>;
}
```

## 8.3 입력 구조

- `siteCode`
- `translatedQuery`
- `targetLanguage`
- `timeoutMs`
- `resultLimit`

## 8.4 출력 구조

- `status`
- `responseTimeMs`
- `rawItems`
- `error`

## 8.5 adapter 추가 원칙

- 사이트별 adapter는 독립 파일로 관리
- 공통 인터페이스 준수
- 정규화는 adapter 외부에서 수행

## 9. 데이터 흐름 스펙

## 9.1 요청 흐름

1. 클라이언트가 검색 요청 전송
2. API가 입력 검증
3. 검색 세션 생성
4. 입력 언어 감지
5. 사이트별 목표 언어 결정
6. 병렬 번역 수행
7. 병렬 검색 수행
8. 결과 정규화
9. DB 저장
10. 응답 반환

## 9.2 저장 흐름

- 세션 생성 시 `search_sessions` insert
- 사이트별 번역/검색 단위 `search_session_targets` insert/update
- 결과 아이템 `search_result_items` insert
- 오류 발생 시 `search_errors` insert

## 10. 캐시 전략

## 10.1 Redis 사용 범위

- 번역 결과 캐시
- 사이트 메타데이터 캐시
- 최근 검색 응답 캐시
- 일시적 세션 상태 캐시

## 10.2 캐시 키 예시

- `translation:{queryHash}:{targetLanguage}:{siteCode}`
- `sites:active:list`
- `search-result:{fingerprint}`

## 10.3 TTL 권장값

- 번역 캐시: 6시간
- 사이트 목록 캐시: 10분
- 검색 결과 캐시: 5분 ~ 30분

## 11. 성능 스펙

## 11.1 목표 수치

- 첫 패널 렌더링: 2초 이내
- 전체 패널 렌더링: 5초 이내
- 사이트별 timeout: 3초 ~ 5초

## 11.2 최적화 포인트

- 병렬 실행
- 번역 캐시 적용
- 사이트 메타데이터 캐시
- 결과 아이템 제한
- 긴 응답의 부분 렌더링

## 11.3 DB 최적화

- 세션 조회 인덱스
- 세션-사이트 유니크 인덱스
- 결과 아이템 target_id 인덱스
- 오류 stage/code 인덱스

## 12. 보안 스펙

## 12.1 비밀정보 관리

- 번역 서비스 키, 외부 API 키는 서버 환경변수에 저장
- `.env` 파일은 로컬 개발 전용
- 운영 환경은 Secret Manager 사용 권장

## 12.2 입력 보안

- 검색어 길이 제한
- 사이트 선택 값 화이트리스트 검증
- SQL Injection 방지 위해 ORM/parameterized query 사용

## 12.3 네트워크 보안

- 모든 외부 요청은 HTTPS 사용
- 프론트-백엔드 통신도 HTTPS 강제

## 12.4 남용 방지

- 익명 사용자 rate limit
- IP 단위 제한
- 세션당 최대 선택 사이트 수 제한

## 13. 관측성 스펙

## 13.1 로그

- request_id
- search_id
- site_code
- translation_status
- search_status
- response_time_ms
- error_code

## 13.2 메트릭

- 검색 요청 수
- 사이트별 응답 시간
- 번역 실패율
- 사이트별 실패율
- 부분 성공 비율
- 전체 성공 비율

## 13.3 트레이싱

- 검색 세션 단위 trace
- 사이트별 하위 span
- 번역 span, 검색 span 분리

## 14. 배포 스펙

## 14.1 개발 환경

- Frontend: Next.js dev server
- Backend: NestJS dev server
- PostgreSQL: Docker
- Redis: Docker

## 14.2 운영 환경

- Frontend: SSR 또는 static hybrid
- Backend: containerized NestJS app
- DB: managed PostgreSQL
- Cache: managed Redis
- Load Balancer 앞단 배치

## 14.3 배포 방식

- 초기: Docker Compose
- 확장: Kubernetes

## 14.4 CI/CD 권장

- GitHub Actions
- 단계:
  - lint
  - typecheck
  - unit test
  - build
  - image build
  - deploy

## 15. 프론트엔드 기술 스펙

## 15.1 페이지 구조

- `/search`
- `/results/:searchId`
- `/settings`
- `/about`

## 15.2 컴포넌트 구조

- `SearchBar`
- `SiteSelector`
- `SelectedSiteSummary`
- `ResultsGrid`
- `ResultPanel`
- `PanelHeader`
- `PanelList`
- `PanelErrorState`

## 15.3 상태 관리 원칙

- 서버 데이터는 TanStack Query
- UI 상태는 컴포넌트 로컬 상태
- 설정은 user settings query 또는 local storage fallback

## 16. 백엔드 개발 규칙

## 16.1 코드 구조

- controller
- service
- adapter
- repository
- dto
- mapper

## 16.2 원칙

- 외부 검색 사이트별 로직은 adapter로 격리
- API 응답 조합은 service 계층에서 수행
- DB 접근은 repository 계층에서 수행

## 17. 확장 로드맵 관점 기술 선택

## 17.1 왜 이 스택이 적합한가

- 서비스 핵심이 HTTP 요청 병렬 처리이므로 Node.js가 적합하다.
- 사이트별 adapter 구조를 NestJS 모듈로 관리하기 쉽다.
- PostgreSQL은 결과, 세션, 에러 이력 저장에 적합하다.
- Redis는 번역/검색 캐시 및 세션 상태 최적화에 적합하다.
- Next.js는 검색/결과 중심 UI와 SEO 대응까지 고려 가능하다.

## 17.2 향후 교체 가능 지점

- 번역 엔진 교체 가능
- 사이트 adapter 교체 가능
- 검색 실행 오케스트레이터를 queue 기반으로 확장 가능
- 프론트는 동일 API 계약 유지 시 교체 가능

## 18. 권장 최종 조합

MVP 기준 권장 최종 조합은 아래와 같다.

- Frontend: `Next.js + TypeScript + Tailwind + TanStack Query`
- Backend: `NestJS + TypeScript`
- Database: `PostgreSQL`
- Cache: `Redis`
- Infra: `Docker + Nginx + Managed Postgres/Redis`
- Observability: `Prometheus + Grafana + Sentry`

## 19. 결론

이 서비스에 가장 적합한 기술 구조는 `Node.js 기반 병렬 I/O 처리 백엔드 + Next.js 기반 그리드 UI + PostgreSQL/Redis 조합`이다.

이 조합은 아래 요구사항에 직접 대응한다.

- 선택 사이트 수 기준 동시 번역
- 선택 사이트 수 기준 동시 검색
- 부분 실패 허용
- 사이트별 독립 패널 렌더링
- 검색 사이트 확장 가능 구조

즉, 본 서비스는 CPU 집약형 시스템이 아니라 외부 요청 오케스트레이션 중심 시스템이므로, 비동기 I/O 처리에 강한 구조가 가장 적합하다.

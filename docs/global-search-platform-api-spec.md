# 글로벌 검색 플랫폼 API 상세 설계서

## 1. 개요

이 문서는 `global-search-platform-implementation-spec.md`를 기준으로 글로벌 메타 검색 플랫폼의 API 계약을 정의한다.

서비스 흐름은 다음과 같다.

- 사용자가 하나의 언어로 검색어를 입력한다.
- 사용자가 검색 사이트를 선택한다.
- 시스템은 선택된 사이트 수만큼 검색어를 병렬 번역한다.
- 시스템은 각 사이트에 병렬 검색 요청을 전송한다.
- UI는 사이트별 결과를 그리드 패널로 렌더링한다.

본 API 문서는 다음 범위를 포함한다.

- API 설계 원칙
- 인증 및 인가 범위
- 엔드포인트 목록
- 요청/응답 스키마
- 상태코드
- 오류코드
- 동시 검색 응답 모델
- 사이트 목록, 검색, 재시도, 설정 API
- 향후 확장 API

## 2. API 설계 원칙

### 2.1 리소스 중심 설계

- 안정적인 리소스 이름을 사용한다.
- 엔드포인트는 예측 가능하고 확장 가능해야 한다.
- 프론트엔드가 특정 외부 검색 제공자 구조에 종속되지 않도록 한다.

### 2.2 검색 세션 중심 설계

- 모든 검색 요청은 하나의 검색 세션을 생성한다.
- 세션은 결과 조회, 재시도, 이력 추적의 기준 단위다.
- 세션 기반 API는 부분 실패 처리와 재실행을 명확하게 만든다.

### 2.3 병렬 처리 기본값

- 번역과 검색은 선택된 모든 사이트에 대해 병렬 실행한다.
- API는 부분 결과를 표현할 수 있어야 한다.
- 한 사이트 실패가 전체 요청 실패가 되어서는 안 된다.

### 2.4 정규화된 응답 모델

- 외부 검색 사이트는 제각기 다른 응답 구조를 가진다.
- API는 이를 공통 패널 구조로 정규화하여 반환한다.
- 프론트엔드는 사이트별 파싱 로직을 알 필요가 없어야 한다.

### 2.5 확장 안전성

- 새로운 사이트는 설정과 커넥터 추가만으로 붙일 수 있어야 한다.
- 필드 추가는 가능하되 기존 계약을 깨지 않는 방향이어야 한다.

## 3. 인증 및 인가 범위

### 3.1 MVP 범위

- 사이트 목록 조회는 공개 서비스라면 익명 접근 허용 가능
- 검색 요청은 MVP에서 익명 허용 가능
- 단, Edge 또는 API 레벨 rate limit 적용 필요
- 설정 API는 사용자별 저장이 필요한 경우 인증 필요

### 3.2 운영 권장 권한 범위

- `search:execute`
- `search:read`
- `search:retry`
- `settings:read`
- `settings:write`
- `sites:read`

### 3.3 인증 모델

- 인증 사용자: Bearer Token 권장
- 서버 간 통신: API Key 허용 가능
- 브라우저 중심 서비스: Session Cookie 확장 가능

### 3.4 접근 규칙

- 익명 사용자는 활성 사이트 목록만 조회 가능
- 익명 사용자는 제한된 검색 횟수 내에서 검색 실행 가능
- 인증 사용자는 설정 저장, 재시도, 검색 이력 확장 가능

## 4. 핵심 엔터티

### 4.1 Search Site

검색 가능한 사이트 정의

- `siteId`
- `siteName`
- `region`
- `defaultLanguage`
- `isActive`
- `connectorType`
- `timeoutMs`

### 4.2 Search Session

하나의 검색 실행 단위

- `searchId`
- `query`
- `sourceLanguage`
- `selectedSites`
- `status`
- `createdAt`
- `completedAt`

### 4.3 Search Panel

세션 내부에서 사이트 하나에 대한 정규화 결과

- `siteId`
- `siteName`
- `targetLanguage`
- `translatedQuery`
- `status`
- `responseTimeMs`
- `items`
- `error`

## 5. 엔드포인트 목록

| Method | Path | 목적 |
|---|---|---|
| `GET` | `/api/v1/sites` | 활성 검색 사이트 목록 조회 |
| `GET` | `/api/v1/sites/:siteId` | 사이트 메타데이터 단건 조회 |
| `POST` | `/api/v1/searches` | 동시 멀티사이트 검색 실행 |
| `GET` | `/api/v1/searches/:searchId` | 검색 세션 요약 조회 |
| `GET` | `/api/v1/searches/:searchId/results` | 정규화된 검색 결과 조회 |
| `POST` | `/api/v1/searches/:searchId/retry` | 실패 패널 또는 전체 검색 재시도 |
| `GET` | `/api/v1/searches/:searchId/events` | 진행 상태 스트리밍 조회 선택 기능 |
| `GET` | `/api/v1/settings` | 사용자 설정 조회 |
| `PUT` | `/api/v1/settings` | 사용자 설정 저장 |
| `GET` | `/api/v1/languages` | 지원 언어 목록 조회 |
| `GET` | `/api/v1/meta/health` | 헬스체크 |

## 6. 공통 응답 규격

### 6.1 성공 응답

```json
{
  "success": true,
  "data": {},
  "meta": {
    "requestId": "req_01H...",
    "timestamp": "2026-03-28T07:00:00Z"
  }
}
```

### 6.2 오류 응답

```json
{
  "success": false,
  "error": {
    "code": "SEARCH_SITE_TIMEOUT",
    "message": "하나 이상의 사이트가 제한 시간 안에 응답하지 않았습니다.",
    "details": {}
  },
  "meta": {
    "requestId": "req_01H...",
    "timestamp": "2026-03-28T07:00:00Z"
  }
}
```

## 7. 요청 및 응답 스키마

## 7.1 GET `/api/v1/sites`

활성 검색 사이트 목록을 반환한다.

### Response

```json
{
  "success": true,
  "data": {
    "sites": [
      {
        "siteId": "jp_engine",
        "siteName": "Japan Search",
        "region": "JP",
        "defaultLanguage": "ja",
        "isActive": true,
        "connectorType": "search_provider",
        "timeoutMs": 3000
      }
    ]
  }
}
```

## 7.2 GET `/api/v1/sites/:siteId`

사이트 메타데이터 단건을 반환한다.

### Response

```json
{
  "success": true,
  "data": {
    "siteId": "jp_engine",
    "siteName": "Japan Search",
    "region": "JP",
    "defaultLanguage": "ja",
    "isActive": true,
    "connectorType": "search_provider",
    "timeoutMs": 3000
  }
}
```

## 7.3 POST `/api/v1/searches`

새로운 동시 검색 세션을 생성하고 실행한다.

### Request

```json
{
  "query": "안녕하세요",
  "selectedSites": ["jp_engine", "cn_engine", "en_engine", "es_engine"],
  "options": {
    "resultLimitPerSite": 10,
    "includeTranslationPreview": true,
    "includeRawResults": false
  }
}
```

### Request 필드

- `query`
- `selectedSites`
- `options.resultLimitPerSite`
- `options.includeTranslationPreview`
- `options.includeRawResults`

### Validation 규칙

- `query`는 필수이며 빈 값이면 안 된다.
- `selectedSites`는 최소 1개 이상이어야 한다.
- `selectedSites`는 MVP 최대 선택 수를 넘으면 안 된다.
- 존재하지 않는 사이트 ID는 4xx 오류로 거절한다.

### Response

```json
{
  "success": true,
  "data": {
    "searchId": "srch_01H...",
    "query": "안녕하세요",
    "sourceLanguage": "ko",
    "status": "partial",
    "selectedSites": ["jp_engine", "cn_engine", "en_engine", "es_engine"],
    "panelCount": 4,
    "createdAt": "2026-03-28T07:00:00Z",
    "panels": [
      {
        "siteId": "jp_engine",
        "siteName": "Japan Search",
        "targetLanguage": "ja",
        "translatedQuery": "こんにちは",
        "status": "success",
        "responseTimeMs": 1240,
        "items": []
      }
    ]
  }
}
```

## 7.4 GET `/api/v1/searches/:searchId`

검색 세션 요약을 반환한다.

### Response

```json
{
  "success": true,
  "data": {
    "searchId": "srch_01H...",
    "query": "안녕하세요",
    "sourceLanguage": "ko",
    "selectedSites": ["jp_engine", "cn_engine", "en_engine", "es_engine"],
    "status": "partial",
    "createdAt": "2026-03-28T07:00:00Z",
    "completedAt": null
  }
}
```

## 7.5 GET `/api/v1/searches/:searchId/results`

검색 세션의 정규화된 동시 검색 결과를 반환한다.

### Response

```json
{
  "success": true,
  "data": {
    "searchId": "srch_01H...",
    "query": "안녕하세요",
    "sourceLanguage": "ko",
    "status": "partial",
    "panels": [
      {
        "siteId": "jp_engine",
        "siteName": "Japan Search",
        "targetLanguage": "ja",
        "translatedQuery": "こんにちは",
        "status": "success",
        "responseTimeMs": 1240,
        "items": [
          {
            "title": "example title",
            "snippet": "example snippet",
            "url": "https://example.com",
            "displayLanguage": "ja",
            "translatedPreview": "선택적으로 번역된 미리보기"
          }
        ],
        "error": null
      },
      {
        "siteId": "en_engine",
        "siteName": "English Search",
        "targetLanguage": "en",
        "translatedQuery": "hello",
        "status": "failed",
        "responseTimeMs": 3000,
        "items": [],
        "error": {
          "code": "SEARCH_SITE_TIMEOUT",
          "message": "해당 사이트가 제한 시간 안에 응답하지 않았습니다."
        }
      }
    ],
    "summary": {
      "totalPanels": 4,
      "successfulPanels": 3,
      "failedPanels": 1
    }
  }
}
```

## 7.6 POST `/api/v1/searches/:searchId/retry`

실패한 패널만 재시도하거나 전체 세션을 재실행한다.

### Request

```json
{
  "mode": "failed_only",
  "siteIds": ["en_engine"]
}
```

### Request 필드

- `mode`
  - `failed_only`
  - `all`
  - `selected`
- `siteIds`

### Response

```json
{
  "success": true,
  "data": {
    "searchId": "srch_01H...",
    "status": "partial",
    "retryMode": "failed_only",
    "retriedPanelCount": 1,
    "panels": []
  }
}
```

## 7.7 GET `/api/v1/searches/:searchId/events`

선택적으로 Server-Sent Events 또는 스트리밍 상태 조회를 지원한다.

### Event 타입

- `session.created`
- `translation.started`
- `translation.completed`
- `search.started`
- `search.completed`
- `search.failed`
- `session.completed`

## 7.8 GET `/api/v1/settings`

사용자 설정을 반환한다.

### Response

```json
{
  "success": true,
  "data": {
    "defaultSelectedSites": ["jp_engine", "en_engine"],
    "defaultResultLimitPerSite": 10,
    "preferredDisplayLanguage": "ko",
    "autoTranslatePreview": true
  }
}
```

## 7.9 PUT `/api/v1/settings`

사용자 설정을 저장한다.

### Request

```json
{
  "defaultSelectedSites": ["jp_engine", "cn_engine"],
  "defaultResultLimitPerSite": 10,
  "preferredDisplayLanguage": "ko",
  "autoTranslatePreview": true
}
```

### Response

```json
{
  "success": true,
  "data": {
    "saved": true
  }
}
```

## 7.10 GET `/api/v1/languages`

지원 가능한 번역 언어와 표시 언어 목록을 반환한다.

## 8. 동시 검색 응답 모델

이 서비스의 핵심은 병렬 번역과 병렬 검색이므로, 응답 모델은 부분 완료 상태를 표현할 수 있어야 한다.

### 8.1 세션 상태값

- `queued`
- `running`
- `partial`
- `completed`
- `failed`

### 8.2 패널 상태값

- `pending`
- `translating`
- `searching`
- `success`
- `failed`
- `skipped`

### 8.3 패널 스키마

```json
{
  "siteId": "jp_engine",
  "siteName": "Japan Search",
  "targetLanguage": "ja",
  "translatedQuery": "こんにちは",
  "status": "success",
  "responseTimeMs": 1240,
  "items": [
    {
      "title": "example title",
      "snippet": "example snippet",
      "url": "https://example.com",
      "displayLanguage": "ja",
      "translatedPreview": "선택적으로 번역된 미리보기"
    }
  ],
  "error": null
}
```

### 8.4 요약 블록

```json
{
  "totalPanels": 4,
  "successfulPanels": 3,
  "failedPanels": 1
}
```

## 9. 상태코드

### 9.1 HTTP 상태코드 사용 규칙

- `200 OK`
  - 정상 조회 또는 재시도 결과
- `201 Created`
  - 새 검색 세션 생성
- `400 Bad Request`
  - 잘못된 요청 값
- `401 Unauthorized`
  - 인증 누락 또는 인증 실패
- `403 Forbidden`
  - 인증은 되었지만 권한 없음
- `404 Not Found`
  - 검색 세션 또는 사이트 없음
- `409 Conflict`
  - 중복 또는 상태 충돌
- `422 Unprocessable Entity`
  - 구조는 맞지만 의미상 잘못된 요청
- `429 Too Many Requests`
  - 요청 제한 초과
- `500 Internal Server Error`
  - 내부 서버 오류
- `502 Bad Gateway`
  - 커넥터 또는 하위 서비스 오류
- `504 Gateway Timeout`
  - 사이트 응답 timeout 또는 번역 timeout

## 10. 오류코드

| Code | 의미 | 대표 HTTP |
|---|---|---|
| `INVALID_QUERY` | 검색어가 비어 있거나 잘못됨 | 400 |
| `INVALID_SITE_SELECTION` | 사이트 선택이 비어 있거나 잘못됨 | 400 |
| `UNKNOWN_SITE_ID` | 존재하지 않는 사이트 ID 포함 | 400 |
| `UNAUTHORIZED` | 인증 정보 없음 또는 실패 | 401 |
| `FORBIDDEN` | 수행 권한 없음 | 403 |
| `SEARCH_NOT_FOUND` | 검색 세션 없음 | 404 |
| `SITE_NOT_FOUND` | 사이트 메타데이터 없음 | 404 |
| `SEARCH_ALREADY_COMPLETED` | 현재 상태에서 재시도 불가 | 409 |
| `RATE_LIMIT_EXCEEDED` | 요청 제한 초과 | 429 |
| `TRANSLATION_FAILED` | 번역 단계 실패 | 502 |
| `SEARCH_SITE_TIMEOUT` | 사이트 timeout | 504 |
| `SEARCH_SITE_FAILED` | 사이트 커넥터 실패 | 502 |
| `RESULT_NORMALIZATION_FAILED` | 결과 정규화 실패 | 500 |
| `SETTINGS_SAVE_FAILED` | 설정 저장 실패 | 500 |

## 11. 사이트 목록 및 커넥터 API 규칙

### 11.1 사이트 목록 계약

- `/api/v1/sites`는 기본적으로 활성 사이트만 반환한다.
- 비활성 사이트는 admin/debug 모드에서만 노출 가능
- 각 사이트 레코드는 기본 언어와 커넥터 타입을 포함해야 한다.

### 11.2 커넥터 기대사항

- 각 사이트 adapter는 정규화된 번역 검색어를 입력으로 받는다.
- 각 adapter는 정규화 가능한 raw item 목록을 반환해야 한다.
- 각 adapter는 timeout과 오류 매핑을 구현해야 한다.

### 11.3 검색 요청 라우팅

- 번역 이후에 검색이 실행된다.
- 선택된 각 사이트는 하나의 번역 검색어를 가진다.
- 검색 요청은 사이트별로 독립 전송된다.

## 12. 재시도 API 규칙

- 재시도는 실패 패널만 재실행할 수 있어야 한다.
- 전체 재실행도 선택적으로 지원할 수 있어야 한다.
- 재시도는 원래 검색 세션 ID를 유지하는 것이 좋다.
- 재실행 메타데이터는 덮어쓰지 말고 누적 기록하는 방향이 적합하다.

## 13. 설정 API 규칙

- 인증이 있으면 설정은 사용자 단위로 저장한다.
- 익명 MVP에서는 브라우저 로컬 저장소 fallback 허용 가능
- 설정이 없어도 검색 실행은 가능해야 한다.

## 14. 향후 확장 API

확장 API는 기존 계약을 깨지 않는 additive 방식으로 추가해야 한다.

### 향후 가능 엔드포인트

- `POST /api/v1/searches/:searchId/save`
- `GET /api/v1/searches/:searchId/export`
- `POST /api/v1/searches/:searchId/share`
- `GET /api/v1/searches/:searchId/history`
- `POST /api/v1/searches/batch`
- `POST /api/v1/admin/sites`
- `PATCH /api/v1/admin/sites/:siteId`
- `DELETE /api/v1/admin/sites/:siteId`

### 향후 가능 기능

- 배치 검색
- 저장된 검색
- 팀 협업
- CSV, JSON, PDF 내보내기
- 관리자 사이트 관리
- 실시간 진행 상태 스트리밍
- 결과 랭킹 제어

## 15. 구현 메모

- 백엔드 오케스트레이션은 `Promise.allSettled` 기반 권장
- 전체 실패보다 부분 성공 응답을 우선한다.
- 모든 외부 사이트 응답은 정규화 후 반환한다.
- 새로운 사이트 추가 시에도 프론트 응답 계약은 유지되어야 한다.

## 16. 전체 흐름 예시

1. 클라이언트가 `POST /api/v1/searches` 요청
2. 서버가 입력 언어 감지
3. 서버가 선택 사이트별 목표 언어 결정
4. 서버가 병렬 번역 수행
5. 서버가 병렬 검색 요청 전송
6. 서버가 사이트별 응답을 패널 구조로 정규화
7. 서버가 세션 및 패널 상태를 포함해 응답 반환
8. 클라이언트가 그리드 패널을 렌더링하고 실패 패널은 재시도 가능 상태 유지

## 17. 요약

이 API 계약은 사용자가 하나의 검색어를 입력하고, 여러 검색 사이트를 선택한 뒤, 각 사이트 언어로 병렬 번역과 병렬 검색을 수행하여 하나의 그리드 화면으로 결과를 받는 구조를 지원하도록 설계되었다.

핵심 분리는 다음 네 가지다.

- 검색 세션 관리
- 사이트 메타데이터 관리
- 동시 번역 및 동시 검색 처리
- 정규화된 패널 결과와 재시도/설정 관리

이 분리 구조를 유지하면 새로운 검색 사이트가 추가되어도 프론트엔드 변경 없이 확장할 수 있다.

# 글로벌 검색 플랫폼 DB 설계서

## 1. 문서 목적

- 문서명: 글로벌 검색 플랫폼 DB 설계서
- 기준 문서: `global-search-platform-implementation-spec.md`
- 목적: 선택한 검색 사이트 수만큼 번역과 검색을 병렬 수행하는 글로벌 메타 검색 플랫폼의 데이터 저장 구조를 정의한다.
- 적용 범위: MVP 중심의 관계형 DB 설계, 검색 기록 저장, 결과 정규화, 운영 로그 최소 저장

## 2. 설계 원칙

### 2.1 최소 저장 원칙

- 검색 결과 렌더링에 필요한 정규화 데이터만 저장한다.
- 검색 사이트의 원본 HTML, 전체 응답 본문, 대용량 중간 결과는 기본적으로 저장하지 않는다.
- 번역과 검색의 임시 병렬 결과는 Redis 같은 캐시 계층에 우선 저장한다.

### 2.2 세션 중심 설계

- 검색은 단일 사용자가 하나의 검색어를 입력하고 여러 사이트를 동시에 조회하는 세션 단위로 관리한다.
- 검색 이력, 사이트별 번역 질의, 사이트별 결과를 하나의 세션 아래에 묶는다.

### 2.3 사이트 독립성

- 각 검색 사이트는 독립된 커넥터와 독립된 실패 상태를 가진다.
- 한 사이트 실패가 다른 사이트 저장 구조에 영향을 주지 않도록 설계한다.

### 2.4 정규화 우선, 필요 시 반정규화

- 사이트 설정, 검색 세션, 사이트별 질의, 결과 아이템, 오류 로그를 분리 저장한다.
- 화면 렌더링 성능을 위해 검색 세션 요약값은 일부 반정규화 컬럼으로 보관한다.

### 2.5 추적 가능성

- 검색 요청 시점, 번역 완료 시점, 검색 완료 시점, 응답 시간, 실패 사유를 분리 저장한다.
- 나중에 성능 분석과 장애 분석이 가능해야 한다.

## 3. 저장 필요 범위와 비저장 범위

### 3.1 저장 필요 범위

- 검색 사이트 메타데이터
- 사이트별 지원 언어 정보
- 검색 세션 원본 질의
- 선택한 사이트 목록
- 사이트별 번역된 질의
- 사이트별 검색 상태
- 사이트별 결과 요약 및 상위 N개 결과
- 오류 코드와 오류 메시지
- 요청 시간, 완료 시간, 응답 시간
- 검색 기록과 최근 실행 이력

### 3.2 비저장 범위

- 검색 사이트의 전체 원문 HTML
- 사이트에서 받은 대용량 원시 응답 전체
- 캐시성 번역 중간 결과의 영구 저장
- UI 렌더링용 임시 상태값
- 브라우저에서만 필요한 hover, scroll, grid 위치 정보

### 3.3 선택 저장 범위

- 디버깅이 필요할 때만 원시 응답 JSON 일부를 `jsonb`로 저장한다.
- 저장 기간이 짧은 운영 로그는 외부 로그 시스템으로 보낸다.

## 4. ERD 텍스트 설명

### 4.1 핵심 관계

- `search_sites` 1:N `search_site_languages`
- `search_sites` 1:N `search_session_targets`
- `search_sessions` 1:N `search_session_targets`
- `search_session_targets` 1:N `search_result_items`
- `search_sessions` 1:N `search_errors`
- `search_session_targets` 1:N `search_errors`

### 4.2 관계 해석

- 하나의 검색 세션은 하나의 원본 검색어를 의미한다.
- 하나의 검색 세션은 여러 검색 사이트를 포함한다.
- 각 사이트마다 번역 질의가 하나씩 생성된다.
- 각 사이트마다 검색 결과 아이템이 여러 개 생성된다.
- 오류는 세션 단위 또는 사이트 단위로 남길 수 있다.

### 4.3 텍스트 ERD

```text
search_sites
   1 ───< search_site_languages
   1 ───< search_session_targets >─── 1 search_sessions
   1 ───< search_result_items
search_sessions
   1 ───< search_errors
search_session_targets
   1 ───< search_errors
```

## 5. 테이블 정의

## 5.1 `search_sites`

검색 가능한 사이트의 마스터 정보 테이블이다.

| 컬럼명 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | 사이트 고유 ID |
| site_code | varchar(50) | UNIQUE, NOT NULL | 시스템 내부 사이트 코드 |
| site_name | varchar(100) | NOT NULL | 사용자에게 보이는 사이트명 |
| region_code | char(2) | NOT NULL | 국가 코드 예: JP, CN, US |
| default_language_code | varchar(10) | NOT NULL | 기본 검색 언어 |
| connector_type | varchar(30) | NOT NULL | api, html, proxy 등 커넥터 타입 |
| search_endpoint | text | NULL | 검색 요청 엔드포인트 |
| is_active | boolean | NOT NULL DEFAULT true | 사용 가능 여부 |
| timeout_ms | integer | NOT NULL DEFAULT 5000 | 사이트별 타임아웃 |
| rank_weight | numeric(4,2) | NOT NULL DEFAULT 1.00 | 결과 정렬 가중치 |
| connector_config | jsonb | NOT NULL DEFAULT '{}' | 커넥터별 설정값 |
| created_at | timestamptz | NOT NULL DEFAULT now() | 생성 시각 |
| updated_at | timestamptz | NOT NULL DEFAULT now() | 수정 시각 |

## 5.2 `search_site_languages`

사이트가 지원하는 언어와 번역 대상 언어를 관리하는 테이블이다.

| 컬럼명 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | 고유 ID |
| site_id | uuid | FK, NOT NULL | `search_sites.id` 참조 |
| language_code | varchar(10) | NOT NULL | 지원 언어 코드 |
| is_primary | boolean | NOT NULL DEFAULT false | 주 사용 언어 여부 |
| sort_order | smallint | NOT NULL DEFAULT 1 | 언어 우선순위 |
| created_at | timestamptz | NOT NULL DEFAULT now() | 생성 시각 |

제약 조건:

- `UNIQUE(site_id, language_code)`
- `FOREIGN KEY (site_id) REFERENCES search_sites(id)`

## 5.3 `search_sessions`

사용자의 하나의 검색 실행 단위를 저장하는 테이블이다.

| 컬럼명 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | 검색 세션 ID |
| original_query | text | NOT NULL | 사용자가 입력한 원문 검색어 |
| source_language_code | varchar(10) | NOT NULL | 입력 언어 코드 |
| selected_site_count | smallint | NOT NULL | 선택한 사이트 수 |
| status | varchar(20) | NOT NULL | pending, running, partial_success, success, fail |
| execution_mode | varchar(20) | NOT NULL DEFAULT 'parallel' | 병렬 실행 모드 |
| request_fingerprint | char(64) | UNIQUE, NOT NULL | 검색어+사이트 조합 해시 |
| requested_at | timestamptz | NOT NULL DEFAULT now() | 요청 시각 |
| completed_at | timestamptz | NULL | 완료 시각 |
| result_summary | jsonb | NOT NULL DEFAULT '{}' | 결과 요약 정보 |
| client_locale | varchar(10) | NULL | 사용자 UI 로케일 |
| created_at | timestamptz | NOT NULL DEFAULT now() | 생성 시각 |

## 5.4 `search_session_targets`

검색 세션 내에서 사이트별 번역 및 검색을 하나의 단위로 저장하는 테이블이다.

| 컬럼명 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | 사이트별 작업 ID |
| session_id | uuid | FK, NOT NULL | `search_sessions.id` 참조 |
| site_id | uuid | FK, NOT NULL | `search_sites.id` 참조 |
| target_language_code | varchar(10) | NOT NULL | 해당 사이트에 사용한 번역 언어 |
| translated_query | text | NOT NULL | 번역된 검색어 |
| translation_status | varchar(20) | NOT NULL | pending, success, fail |
| search_status | varchar(20) | NOT NULL | pending, success, fail |
| translation_started_at | timestamptz | NULL | 번역 시작 시각 |
| translation_completed_at | timestamptz | NULL | 번역 완료 시각 |
| search_started_at | timestamptz | NULL | 검색 시작 시각 |
| search_completed_at | timestamptz | NULL | 검색 완료 시각 |
| response_time_ms | integer | NULL | 전체 응답 시간 |
| result_count | integer | NOT NULL DEFAULT 0 | 반환된 결과 개수 |
| error_code | varchar(50) | NULL | 사이트별 오류 코드 |
| error_message | text | NULL | 사이트별 오류 메시지 |
| raw_response_ref | jsonb | NULL | 디버깅용 원시 응답 참조 |
| created_at | timestamptz | NOT NULL DEFAULT now() | 생성 시각 |

제약 조건:

- `UNIQUE(session_id, site_id)`
- `FOREIGN KEY (session_id) REFERENCES search_sessions(id)`
- `FOREIGN KEY (site_id) REFERENCES search_sites(id)`

## 5.5 `search_result_items`

사이트별 검색 결과 개별 항목을 저장하는 테이블이다.

| 컬럼명 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | 결과 아이템 ID |
| target_id | uuid | FK, NOT NULL | `search_session_targets.id` 참조 |
| result_rank | integer | NOT NULL | 사이트 내 순위 |
| title_original | text | NOT NULL | 원문 제목 |
| title_translated | text | NULL | 번역 제목 |
| snippet_original | text | NULL | 원문 스니펫 |
| snippet_translated | text | NULL | 번역 스니펫 |
| url | text | NOT NULL | 결과 링크 |
| display_domain | varchar(255) | NULL | 표시용 도메인 |
| favicon_url | text | NULL | 파비콘 URL |
| published_at | timestamptz | NULL | 게시 시각 |
| normalized_score | numeric(6,4) | NOT NULL DEFAULT 0 | 통합 정렬 점수 |
| source_metadata | jsonb | NOT NULL DEFAULT '{}' | 추가 메타데이터 |
| created_at | timestamptz | NOT NULL DEFAULT now() | 생성 시각 |

제약 조건:

- `UNIQUE(target_id, result_rank)`
- `FOREIGN KEY (target_id) REFERENCES search_session_targets(id)`

## 5.6 `search_errors`

번역, 검색, 파싱, 정규화 과정의 오류를 기록하는 테이블이다.

| 컬럼명 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | 오류 ID |
| session_id | uuid | FK, NULL | `search_sessions.id` 참조 |
| target_id | uuid | FK, NULL | `search_session_targets.id` 참조 |
| error_stage | varchar(20) | NOT NULL | translation, search, normalization, render |
| error_code | varchar(50) | NOT NULL | 오류 코드 |
| http_status | smallint | NULL | HTTP 상태값 |
| error_message | text | NOT NULL | 사람이 읽는 오류 메시지 |
| error_payload | jsonb | NOT NULL DEFAULT '{}' | 원시 오류 데이터 |
| created_at | timestamptz | NOT NULL DEFAULT now() | 발생 시각 |

제약 조건:

- `FOREIGN KEY (session_id) REFERENCES search_sessions(id)`
- `FOREIGN KEY (target_id) REFERENCES search_session_targets(id)`

## 6. 컬럼 타입 및 제약 요약

### 6.1 주요 타입 선택 기준

- `uuid`: 세션과 결과의 전역 고유성 확보
- `text`: 검색어, 제목, 스니펫처럼 길이 가변 데이터 저장
- `varchar`: 코드값, 상태값, 언어코드처럼 짧은 값 저장
- `jsonb`: 커넥터 설정, 원시 메타데이터, 디버깅 데이터 저장
- `timestamptz`: 국가와 무관한 표준 시각 기록

### 6.2 상태값 표준화

- 세션 상태: `pending`, `running`, `partial_success`, `success`, `fail`
- 번역 상태: `pending`, `success`, `fail`
- 검색 상태: `pending`, `success`, `fail`
- 오류 단계: `translation`, `search`, `normalization`, `render`

## 7. 인덱스 전략

## 7.1 `search_sites`

- `UNIQUE INDEX idx_search_sites_site_code ON search_sites(site_code)`
- `INDEX idx_search_sites_region_active ON search_sites(region_code, is_active)`
- `INDEX idx_search_sites_language ON search_sites(default_language_code)`

## 7.2 `search_site_languages`

- `UNIQUE INDEX idx_site_languages_site_lang ON search_site_languages(site_id, language_code)`
- `INDEX idx_site_languages_primary ON search_site_languages(site_id, is_primary)`

## 7.3 `search_sessions`

- `UNIQUE INDEX idx_search_sessions_fingerprint ON search_sessions(request_fingerprint)`
- `INDEX idx_search_sessions_requested_at ON search_sessions(requested_at DESC)`
- `INDEX idx_search_sessions_status ON search_sessions(status)`
- `INDEX idx_search_sessions_language ON search_sessions(source_language_code)`

## 7.4 `search_session_targets`

- `UNIQUE INDEX idx_targets_session_site ON search_session_targets(session_id, site_id)`
- `INDEX idx_targets_session_id ON search_session_targets(session_id)`
- `INDEX idx_targets_site_id ON search_session_targets(site_id)`
- `INDEX idx_targets_translation_status ON search_session_targets(translation_status)`
- `INDEX idx_targets_search_status ON search_session_targets(search_status)`

## 7.5 `search_result_items`

- `UNIQUE INDEX idx_result_items_target_rank ON search_result_items(target_id, result_rank)`
- `INDEX idx_result_items_target_id ON search_result_items(target_id)`
- `INDEX idx_result_items_domain ON search_result_items(display_domain)`
- `INDEX idx_result_items_score ON search_result_items(normalized_score DESC)`

## 7.6 `search_errors`

- `INDEX idx_search_errors_session ON search_errors(session_id, created_at DESC)`
- `INDEX idx_search_errors_target ON search_errors(target_id, created_at DESC)`
- `INDEX idx_search_errors_stage_code ON search_errors(error_stage, error_code)`

## 8. 캐시, 로그, 검색기록 저장 전략

## 8.1 캐시 전략

- 번역 결과는 Redis에 `query_hash + target_language + site_id` 키로 단기 캐시한다.
- 사이트별 검색 응답도 TTL 캐시를 적용할 수 있다.
- 캐시는 영속 데이터가 아니라 성능 최적화 수단으로만 사용한다.
- 캐시 만료 정책은 검색 사이트 정책과 데이터 신선도에 따라 다르게 잡는다.

권장 예시:

- 번역 캐시 TTL: 6시간~24시간
- 검색 응답 캐시 TTL: 5분~1시간

## 8.2 로그 전략

- 요청 수신 로그는 애플리케이션 로그 시스템에 저장한다.
- 사이트별 응답 시간, 실패율, 타임아웃은 메트릭 시스템에 남긴다.
- DB에는 사용자 조회가 필요한 오류와 이력만 최소 저장한다.

## 8.3 검색 기록 저장 전략

- 검색 기록은 `search_sessions`와 `search_session_targets` 조합으로 복원한다.
- 사용자가 다시 실행할 수 있도록 원본 검색어, 선택 사이트 수, 번역 결과, 결과 수를 저장한다.
- 최근 검색 목록은 세션 테이블의 `requested_at DESC` 정렬로 가져온다.
- 장기 보관 정책이 필요하면 세션 데이터를 기간별 아카이브 테이블로 이전한다.

## 8.4 원시 응답 저장 전략

- 기본 운영에서는 원시 응답을 저장하지 않는다.
- 장애 분석이 필요한 경우에만 `raw_response_ref` 또는 `error_payload`에 제한적으로 남긴다.
- 대용량 원시 응답은 DB 대신 오브젝트 스토리지 또는 로그 저장소로 보낸다.

## 9. 확장 고려

## 9.1 사이트 확장

- 새로운 사이트가 추가되어도 `search_sites`와 `search_site_languages`만 추가하면 기본 마스터 구조는 유지된다.
- 사이트별 요청 포맷은 `connector_config`로 분리하여 코드 수정 범위를 줄인다.

## 9.2 언어 확장

- 언어코드는 `varchar(10)`으로 넉넉하게 잡아 신규 언어 추가에 대응한다.
- 검색 언어 수가 늘어나도 세션 구조를 바꾸지 않는다.

## 9.3 사용자 계정 확장

- 현재 MVP는 비로그인 기준으로 설계한다.
- 이후 로그인 기능을 추가하면 `users` 테이블과 `search_sessions.user_id` nullable FK를 붙일 수 있다.

## 9.4 결과 고도화

- 결과 순위 재정렬이 필요하면 `normalized_score`와 사이트 가중치를 조합한다.
- 요약 리포트가 필요하면 별도 `search_session_summaries` 테이블을 추가할 수 있다.

## 9.5 데이터 보존 정책

- 세션과 결과는 보관 기간을 정해 아카이빙할 수 있어야 한다.
- 운영 이슈가 없으면 오래된 `search_result_items`는 요약 데이터만 남기고 상세 항목을 정리할 수 있다.

## 10. 결론

이 DB 설계는 `선택한 검색 사이트 수만큼 동시 번역 -> 동시 검색 -> 그리드 결과 출력`이라는 핵심 흐름을 세션 단위로 추적하고, 사이트별 실패와 성공을 독립적으로 보존하는 구조다.

핵심 테이블은 다음 5개다.

- `search_sites`
- `search_site_languages`
- `search_sessions`
- `search_session_targets`
- `search_result_items`

여기에 `search_errors`를 더해 번역/검색 실패와 운영 이슈를 복원 가능하게 만든다.
캐시는 Redis 중심, 영속 저장은 관계형 DB 중심으로 분리하는 구성이 MVP와 확장성의 균형이 가장 좋다.

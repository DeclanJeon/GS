# Playwright MCP 설정 템플릿

## 1. 목적

현재 세션에서는 실제 Codex 설정 파일을 수정할 수 없으므로, Playwright MCP를 연결할 때 사용할 템플릿만 남긴다.

## 2. 전제 조건

- Node.js 사용 가능
- Playwright MCP 패키지 설치 가능
- Codex 설정 파일 수정 가능
- 네트워크 또는 로컬 패키지 소스 확보

## 3. 예시 설정 형태

아래는 개념 예시이며, 실제 사용 시 설치한 패키지 경로와 실행 명령에 맞춰 조정해야 한다.

```toml
[mcp_servers.playwright]
command = "C:\\Program Files\\nodejs\\npx.cmd"
args = ["-y", "@playwright/mcp@latest"]
startup_timeout_sec = 20
```

## 4. 설치 후 검증 순서

1. Codex가 MCP 서버를 인식하는지 확인
2. 프론트엔드 개발 서버 실행
3. Playwright MCP로 `/` 진입
4. 검색어 입력
5. 사이트 선택
6. `선택 사이트를 새 탭으로 열기` 클릭
7. 생성되는 URL 패턴 검증

## 5. 이 프로젝트에서 우선 확인할 항목

- 메인 검색어 변경 후 사이트별 입력 반영 정상 동작
- 사이트 선택/해제 정상 동작
- 선택 사이트 수가 0일 때 실행 버튼 비활성화
- 새 탭 URL이 사이트별 템플릿에 맞게 생성되는지 확인

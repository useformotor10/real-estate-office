# 작업 기록

## 2026-12-20 — POC 초기 업로드 및 운영 규칙 구축
- 저장소: `useformotor10/real-estate-office`
- 기본 브랜치: `main`
- 공개 여부: Public
- 초기 화면: 업무 대시보드, 샘플 매물 목록, 검색/필터, 매물 추가, 내부 상태 변경.
- 데이터: 현재 브라우저 메모리 상태. 새로고침 시 변경 내용이 유지되지 않음.
- 미구현: 인증, 영구 저장, RLS, 직원 권한, 고객관리, 문자, 지도/로드뷰, 건축물대장, 네이버 부동산 연동.
- 이번 작업: 저장소 우선 확인, AI 협업 운영 규칙, 의도 분석/반복 검토/검증 보고 체계 문서화.
- 검증 상태: 문서 파일의 GitHub 커밋 여부만 확인. 애플리케이션 빌드 및 브라우저 테스트는 아직 실행하지 않음.
- 다음 작업: Codespaces 실행, `npm install`, `npm run build`, 첫 UI 검증 및 발견사항 기록.

## 작업 기록 규칙
각 작업은 날짜, 목표, 변경 파일, 커밋, 검증 명령/결과, 미완료 항목을 기록한다. 실행하지 않은 테스트를 통과로 기록하지 않는다.

## 2026-12-20 — 매물 데이터 브라우저 저장 기능
- 목표: 새로고침 후에도 검증용 매물 추가/상태 변경이 유지되도록 한다.
- 변경 파일: `src/App.jsx`, `docs/RESEARCH-BASELINE.md`, `docs/WORKLOG.md`, `docs/DECISIONS.md`.
- 구현: localStorage에서 매물 데이터를 읽고 변경 시 저장. 저장 실패 예외를 처리하고 데이터가 브라우저/기기에 한정됨을 화면에 명시.
- 연구 적용: NIST SSDF 1.1의 위험 기반 보안 개발, OWASP ASVS의 접근통제 검증 방향, DORA의 작은 변경 단위 원칙을 개발 기준으로 기록.
- 검증: 코드 변경 및 GitHub 커밋 반영 확인. 실제 브라우저 동작과 빌드는 GitHub Actions 실행 결과 확인 전까지 미검증.
- 제한: 서버 동기화, 다중 직원 공유, 서버 백업, 인증, RLS는 미구현.
- 다음 결과물: GitHub Actions 빌드 확인 후 매물 등록/상태 변경의 브라우저 시나리오 테스트를 추가하고, Supabase 연결을 위한 스키마/RLS를 구현한다.

## 2026-12-20 — 대화창 상황판 및 인계 체계
- 사용자 요구: 모든 개발 대화에 다음 작업 적용, 새 대화용 복사, 웹 상황판 확인, 현재 진행상황이 표시되어야 함. 대화창 자체를 사업 진행 상황판으로 사용.
- GitHub 사전 확인: 저장소 Public, 기본 브랜치 main, 최근 작업 기록 및 열린 이슈 #1 확인.
- 추가 파일: `docs/CONVERSATION-PROTOCOL.md`, `docs/STATUS.md`, `public/status.html`.
- 운영 규칙: `AGENTS.md`에 대화창 상황판/산출물 필수 규칙 추가.
- 커밋: 프로토콜 `3aaca9b`, 상태 문서 `9645074`, 웹 상황판 `a640a19` (각각 main 반영).
- 검증: GitHub 파일 생성 API 성공 응답 확인. HTML 렌더링/브라우저 확인 및 Cloudflare 배포는 아직 미실시.
- 제한: 웹 상황판은 Vite public 경로에 추가한 정적 페이지이며, Cloudflare Pages 배포 후에야 외부 공개 URL에서 확인 가능. 그 전에는 GitHub 파일 링크가 기준.
- 다음 작업: Codespaces에서 의존성 설치·빌드, 상황판 HTML 브라우저 검증, Cloudflare Pages 배포 연결.


## 2026-12-20 — Supabase 사무소 격리 및 RLS 기반 1차 구현
- 사전 확인: Public 저장소 main, AGENTS.md, 대화 프로토콜, 상태 문서, 기존 SQL 스키마 및 열린 이슈 #1/#2 확인.
- 사용자 요청 UI 순서: 상황판 → 사이트 접속 → 새 대화 복사 → 다음 작업 적용. 이 순서를 대화 응답 기본값으로 반영.
- 추가 파일: `supabase/migrations/20261220000100_office_rls.sql`, `supabase/tests/RLS-TEST-PLAN.md`.
- 구현: 사무소 멤버십 확인 함수, 역할 기반 매물 조회/생성/수정/삭제 RLS, 소유자 사무소 생성 RPC, 매물 updated_at 트리거. office_members 직접 쓰기는 직원 초대 플로우가 마련될 때까지 차단.
- 테스트 계획: 비로그인, 사무소 A/B 격리, owner/agent 권한, 임의 사용자, 멤버십 변경 제한 등 13개 시나리오 작성.
- GitHub 반영: migration commit `fa9bba3`, 테스트 계획 commit `5f8518f`; 상태/작업기록/프로토콜/웹 상황판도 후속 갱신.
- 검증 한계: GitHub 파일 커밋만 확인. Supabase SQL 실행, RLS 시뮬레이션, 브라우저 테스트, Vite build는 미실시. 따라서 보안 구현 완료가 아니라 SQL 초안 반영 단계.
- 다음 작업: Supabase 프로젝트 연결 전 테스트용 DB에서 migration 실행 및 13개 RLS 시나리오 검증. 이후 Auth/초대 흐름과 클라이언트 연결.


- 후속 확인: 응답 UI 순서 규칙을 상황판 → 사이트 접속 → 새 대화 복사 → 다음 작업 적용으로 명확히 수정. GitHub Actions CI는 최신 main 커밋 기준 queued 상태이며 결과 미확인.

- 보안 재검토 반영: Supabase 공식 가이드 대조 후 SECURITY DEFINER helper/RPC를 비노출 `private` 스키마로 이동, `search_path = ''`, 명시적 테이블 GRANT/REVOKE, 작업별 RLS 정책으로 보강. 공개 스키마 SECURITY DEFINER 초안은 실제 적용 전 수정함.
- 근거: https://supabase.com/docs/guides/database/postgres/row-level-security 및 https://supabase.com/docs/guides/database/functions
- 주의: Supabase 프로젝트의 Exposed schemas에 `private`를 추가하지 않아야 한다. 실제 프로젝트 설정과 DB에서 검증 전까지 부분 완료.

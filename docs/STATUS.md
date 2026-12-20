# REAL OFFICE 진행 상황

> 기준일: 2026-12-20  
> 저장소: [useformotor10/real-estate-office](https://github.com/useformotor10/real-estate-office) · Public  
> 이 문서는 저장소에서 확인한 사실만 표시한다.

## 현재 단계
**POC / 제품 기반 구축 중 — 실제 사업 운영 전**

## 기능 현황
| 영역 | 상태 | 비고 |
|---|---|---|
| React + Vite 기본 앱 | 부분 완료 | 초기 UI 존재 |
| 매물 목록/검색/필터 | POC | 샘플 데이터 기반 |
| 매물 추가/상태 변경 | POC | localStorage 저장 |
| 모바일/PC 레이아웃 | 초기 구현 | 실기기 검증 필요 |
| 로그인/직원 계정 | 미구현 | Supabase Auth 연결 및 직원 초대 미구현 |
| 사무소별 데이터 격리 | SQL 초안 | RLS migration 추가, 실제 Supabase 적용·테스트 미실시 |
| 서버 저장/다중 기기 동기화 | 미구현 | Supabase 필요 |
| 고객/상담 관리 | 미구현 | |
| 문자 발송 | 미구현 | 동의/수신거부/발송이력 설계 필요 |
| 지도/로드뷰 | 미구현 | 공급자/API 검토 필요 |
| 건축물대장 | 미구현 | 공식 API 검토 필요 |
| 네이버 부동산 등록/해제 | 미검증 | 공식 API/제휴 권한 확인 전 자동화 가정 금지 |
| 배포 | 미완료 | Cloudflare Pages 연결 필요 |

## 현재 작업 상태
- 브라우저 localStorage는 검증용 단일 브라우저 저장이다. 사무소 공유 저장소가 아니다.
- 실제 고객 개인정보와 실계정 비밀키를 Public 저장소/테스트 데이터에 넣지 않는다.
- 자동 빌드 및 브라우저 테스트는 성공 결과를 확인하기 전까지 통과로 간주하지 않는다.

## 우선순위
1. Codespaces에서 의존성 설치·빌드 및 기본 앱 실행을 확인한다.
2. Supabase 테스트 프로젝트에 RLS migration을 적용하고 합성 사용자로 `supabase/tests/RLS-TEST-PLAN.md`를 실행한다.
3. Supabase Auth 및 직원 초대/멤버십 관리 RPC를 구현한다.
4. 서버 기반 매물 CRUD와 변경 이력을 구현하고 localStorage POC에서 전환한다.
5. 고객/상담 관리 및 외부 연동은 권한·개인정보·비용 검증 후 확장한다.

## 2026-12-20 개발 업데이트
- 추가: `supabase/migrations/20261220000100_office_rls.sql` — 사무소 멤버십 확인 함수, owner/manager/agent 매물 정책, 사무소 생성 RPC, updated_at 트리거.
- 추가: `supabase/tests/RLS-TEST-PLAN.md` — 13개 허용/거부 시나리오.
- 상태: SQL은 GitHub에 반영했으나 Supabase 프로젝트에 적용하지 않았고, SQL 실행 및 사용자별 RLS 테스트도 미실시. 운영 데이터 사용 금지 상태 유지.
- 직원 초대/멤버 추가 RPC는 아직 미구현이며 직접 office_members 쓰기는 차단하도록 설계.

## 완료 판정 규칙
코드/문서가 GitHub에 반영되고, 관련 검증 결과가 기록되고, 이 상황판이 갱신되어야 완료다. 그렇지 않으면 부분 완료 또는 차단으로 표시한다.

## 주요 링크
- [GitHub 저장소](https://github.com/useformotor10/real-estate-office)
- [열린 이슈](https://github.com/useformotor10/real-estate-office/issues)
- [작업 기록](https://github.com/useformotor10/real-estate-office/blob/main/docs/WORKLOG.md)
- [결정 기록](https://github.com/useformotor10/real-estate-office/blob/main/docs/DECISIONS.md)

## 대화창 운영 기능
- 대화 프로토콜: `docs/CONVERSATION-PROTOCOL.md`
- 웹 상황판 소스: `public/status.html`
- 다음 작업: [이슈 #1 Supabase 인증·RLS](https://github.com/useformotor10/real-estate-office/issues/1), [이슈 #2 상황판 배포](https://github.com/useformotor10/real-estate-office/issues/2)
- 실제 배포 URL: 아직 없음. Cloudflare Pages 연결 후 검증 예정.
- RLS migration: GitHub 반영 및 공식 가이드 기반 보안 보강 완료. 비노출 private 스키마, 빈 search_path, 명시적 권한 적용 초안. Supabase 적용·테스트 미실시.
- CI: 최신 main 커밋에서 실행 대기(queued), 성공 여부 미확인.

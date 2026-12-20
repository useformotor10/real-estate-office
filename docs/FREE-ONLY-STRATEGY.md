# REAL OFFICE — 무료 전용 실행 전략

> 결정 기준일: 2026-12-20  
> 사용자 비용 허용액: **$0. 유료 전환 금지.**  
> 사용자 PC/로컬 파일 접근 및 외부인 연락: **하지 않음.**

## 1. 제품 방향
REAL OFFICE는 부동산 중개사무소의 매물, 광고 상태, 고객, 상담, 직원 권한과 업무 현황을 한 웹앱에서 관리하는 모바일/PC 서비스다. 기능을 무작정 늘리기보다 실제 중개 업무의 핵심 흐름을 먼저 완성하고 각 단계마다 자동 테스트를 확보한다.

## 2. 고정 제약
- 유료 플랜, 유료 API, 유료 도메인, 유료 애드온, 유료 러너를 사용하지 않는다.
- 무료 quota를 초과하면 자동 과금하지 않는다. 사용을 멈추거나 무료 대체안으로 전환한다.
- 사용자 컴퓨터에 접근하지 않고 설치·터미널 명령을 요청하지 않는다.
- 외부 업체·기관·고객에게 대신 연락하지 않는다.
- Public 저장소와 테스트에는 합성 데이터만 사용한다.
- 실제 문자 발송, 유료 지도 호출, 권한 확인 전 외부 부동산 등록 API 호출은 금지한다.

## 3. 권장 무료 기술 구성
| 계층 | 기본 선택 | 사용 목적 | 주의점 |
|---|---|---|---|
| 소스/이슈/기록 | GitHub Free Public repo | 단일 기준 저장소 | 비밀정보 금지 |
| CI/자동 테스트 | GitHub Actions 표준 Linux runner | 빌드, 단위, API/브라우저 테스트 | 공개 저장소 표준 러너만 사용. Larger runner 금지 |
| 브라우저 편집환경 | Codespaces Free는 선택 | 필요할 때 클라우드 편집 | 월 120 core-hours / 15 GB-month. 상시 테스트에 사용하지 않음 |
| 정적 웹 배포 | Cloudflare Pages Free 후보 | POC 및 상황판 배포 | 무료 빌드 월 500회, 동시 1개 등 공식 제한 확인 |
| 데이터/Auth | Supabase Free 후보 | 초기 통합·권한 검증 | 500 MB DB, 5 GB egress, 50,000 MAU, Free 프로젝트 2개, 비활성 시 pause |
| 테스트 데이터 | 코드 fixture / seed | 반복 격리 테스트 | 합성 데이터만 |
| 문자/외부 API | Mock adapter | 화면·상태·오류 흐름 테스트 | 실제 전송/유료 호출 금지 |

## 4. 테스트를 많이 확보하는 방법
1. 단위 테스트: 가격/거래유형/상태/필터/권한 판정 등 순수 로직을 외부 서비스 없이 검증.
2. 컴포넌트 테스트: 폼 검증, 빈 목록, 오류, 로딩, 모바일 내비게이션 검증.
3. 브라우저 E2E: Playwright + Chromium 한 종류만 사용해 합성 매물 등록→수정→상태 변경→검색/필터→삭제, 새로고침 복원, localStorage 쓰기 실패 UX를 실제 UI에서 검증. 외부 호스트 요청은 테스트에서 차단.
4. 권한 테스트: 사무소 A/B, owner/manager/agent/outsider fixture로 허용/거부 검증.
5. 회귀 테스트: 발견한 버그마다 최소 재현 테스트를 추가.
6. 통합 DB 테스트: GitHub Actions 내부 임시 PostgreSQL 서비스만 사용한다. 실제 Supabase 프로젝트/외부 DB에는 연결하지 않는다.
7. CI: PR과 main push에서 테스트. 표준 public runner만 사용하고 중복 workflow를 줄인다.

## 5. 무료 한도 안전장치
- GitHub Actions 공개 저장소 표준 runner는 무료이므로 주 테스트 엔진으로 선택한다. 유료 Larger runner는 사용하지 않는다.
- 브라우저 E2E는 `ubuntu-latest` 표준 runner에서 Chromium만 설치한다. Playwright는 개발 의존성으로 버전을 고정하고, 테스트용 preview 서버/브라우저는 job 종료 시 폐기한다. 테스트 중 외부 호스트 요청은 차단한다.
- Codespaces는 월 quota가 제한되어 있으므로 장시간 켜 두지 않고 꼭 필요할 때만 쓴다.
- Cloudflare Pages 무료 빌드 한도에 가까워지지 않도록 중복 push/build를 줄인다.
- Supabase Free는 미래 후보일 뿐이며, 이 프로젝트에서는 실제 프로젝트를 만들거나 연결하지 않는다. $0·무료 한도·보안 검토와 사용자 승인 전까지 사용 금지.
- 무료 플랜 정책이 바뀌면 구현 전에 공식 문서를 다시 확인한다.
- 비용 발생 가능성이 있는 기능은 기본 비활성화하고 코드에서 mock을 기본값으로 둔다.

## 6. 단계별 제품 로드맵
### A. 업무 UI 및 데이터 모델
매물 CRUD, 검색/필터, 거래유형/상태, 담당자, 광고상태 이력, 폼 검증, 모바일 레이아웃. 핵심 업무 흐름을 테스트로 고정한다.

### B. 데이터 및 권한
로그인, 사무소 생성, 직원 초대, owner/manager/agent 권한, 사무소 간 격리와 RLS 자동 테스트. 실데이터 연결 전 보안 증거를 확보한다.

### C. 고객/상담
고객/상담 기록, 매물과 고객 연결, 후속 일정, 활동 이력. 개인정보 최소 수집 및 합성 테스트 데이터 사용. 문자 발송은 실제 전송 대신 초안/시뮬레이션부터 구현한다.

### D. 운영 완성도
변경 이력, 오류 처리, 데이터 내보내기/복구 계획, 접근성, 반응형 UI. 외부 연동은 무료·공식 권한·이용조건을 공개 문서로 확인한 경우만 단계적으로 검토한다. 네이버 부동산 자동 등록/해제 권한이 확인되지 않으면 수동 체크리스트/상태 관리까지만 제공한다.

## 7. 중단/대체 규칙
- 무료 한도 초과가 임박하거나 과금 위험이 확인되면 해당 서비스 호출을 중지한다.
- 무료 대체안이 없으면 기능을 mock/비활성 상태로 남긴다.
- 계정 생성, 결제수단, API 비밀키, 외부 승인이 필수인 단계는 불필요한 반복 요청을 하지 않는다. 가능한 코드/테스트를 먼저 완성한 뒤 정확한 차단 사유를 보고한다.
- 무료 인프라로는 상용 서비스 수준의 백업·가용성·지원이 보장되지 않을 수 있다. 운영 적합성의 별도 위험으로 관리한다.

## 8. 성공 기준
- 사용자가 PC에 개발 도구를 설치하지 않아도 브라우저에서 결과를 확인할 수 있다.
- 기능 변경마다 GitHub CI에서 반복 가능한 자동 테스트가 실행된다.
- 테스트는 합성 데이터로 충분히 반복할 수 있다.
- 실제 외부 API/문자 발송/실고객 데이터 없이 핵심 UI와 권한 규칙을 검증할 수 있다.
- 무료 범위를 넘는 기능은 유료로 우회하지 않고 보류 또는 대체한다.

## 공식 근거
- GitHub Codespaces: https://docs.github.com/en/billing/concepts/product-billing/github-codespaces
- GitHub Actions: https://docs.github.com/en/actions/concepts/billing-and-usage
- GitHub-hosted public runner 비용/사양: https://docs.github.com/en/actions/reference/runners/github-hosted-runners
- Playwright CI 설정: https://playwright.dev/docs/ci
- Playwright 브라우저 설치: https://playwright.dev/docs/browsers
- Cloudflare Pages: https://developers.cloudflare.com/pages/platform/limits/
- Supabase 가격: https://supabase.com/pricing
- Supabase Free 프로젝트 pause: https://supabase.com/docs/guides/platform/free-project-pausing

## 인증/초대/공유 데이터 추가 결정
- 실제 Supabase 프로젝트를 연결하지 않고 migration과 SECURITY DEFINER RPC를 GitHub Actions 임시 PostgreSQL에서 먼저 검증한다.
- verified Auth email 기반 초대, 7일 만료, 1회 수락, 취소, 역할별 초대 권한을 DB에서 강제한다.
- 이메일 전송 서비스나 유료 API를 사용하지 않는다. 초대 UUID는 관리자가 직접 전달해야 하며 자동 이메일은 보류한다.
- 실제 Supabase 연결은 별도 사용자 승인 전 보류한다. 사용량 초과 과금·유료 기능·Larger runner로 전환하지 않는다.


## 8. 브라우저 인증 mock의 경계
- UI/도메인 흐름은 src/auth.js의 메모리 전용 mock adapter로 개발·검증한다. 합성 @example.test 계정만 허용하고 공통 테스트 비밀번호는 개발 테스트 전용이다.
- mock 세션은 새로고침/브라우저 재시작 후 유지되지 않는다. 실제 이메일 검증, JWT 발급, 네트워크 RPC를 흉내 내어 실서비스 보안으로 주장하지 않는다.
- 실제 Auth 공급자 연결은 provider interface 및 보안·무료 한도 검토 후 별도 작업으로 수행한다. service_role 키는 브라우저에 넣지 않는다.
- 직원/초대 UI 테스트는 Node 내장 테스트와 Playwright Chromium으로 합성 데이터만 사용하며 외부 네트워크 요청을 차단한다.


## 앱 인증 gate 및 저장소 adapter 경계
- React 업무 UI는 공통 Auth provider가 유효한 메모리 세션과 사무소 context를 반환할 때만 렌더링한다. 로그인 전에는 업무 홈/매물/고객 등 모든 업무 기능이 숨겨진다.
- mock 세션 TTL은 15분이며 만료/로그아웃 시 메모리 상태를 제거하고 로그인으로 돌아간다. 새로고침 시 mock 세션은 사라진다.
- `src/providers/contracts.js`는 Auth provider의 비동기 세션/멤버십/초대 메서드와 listing repository의 비동기 list/create/update/remove 메서드를 정의·검증한다. 화면은 구현체에 직접 의존하지 않는다.
- 현재 adapter는 mock 전용. listing mock repository는 `real-office:mock-rpc:v1:<officeId>` namespace로 사무소별 브라우저 저장 데이터를 분리하고 합성 fixture만 사용한다.
- localStorage namespace는 UI/테스트의 데이터 혼선을 막는 개발용 경계이지 보안 경계가 아니다. 실제 사무소 격리는 인증 서버와 DB RLS에서 강제되어야 하며, 이 단계에서는 실데이터를 저장하지 않는다.
- Supabase adapter를 추가할 때는 같은 async contract를 구현하고 JWT/서버 권한/RLS 검증을 통과해야 한다. 실제 프로젝트 생성/연결은 $0 비용, 무료 한도, 보안, 계정 권한을 확인하고 사용자가 승인하기 전 금지.
- GitHub Actions Public `ubuntu-latest` 표준 runner + 합성 fixture만 사용. Larger runner, 유료 API, 실제 외부 네트워크 요청, 사용자 PC/로컬 접근, 외부 연락 없음.


## Mock RPC 매물 저장 안정성 검증 (2026-12-20)
- 실제 네트워크 호출 없이 `mockListingRpc` procedure dispatcher를 사용한다. 브라우저 localStorage는 합성 데이터용 mock backing store일 뿐 서버/보안 경계가 아니다.
- mock RPC는 officeId scope, create/update/delete/list, 요청 idempotency key, 매물 version 기반 optimistic concurrency, 응답 지연, 일회성 오류 주입을 제공한다.
- 동시 수정은 최신 version과 다른 expectedVersion을 거부한다. 저장 실패는 변경을 확정하지 않고 같은 요청 키로 재시도할 수 있게 한다.
- Node 및 Chromium E2E는 CRUD, 중복 요청, conflict, fail/retry, 지연 응답, office switch 중 stale response 폐기와 데이터 혼합 방지를 합성 데이터로 검증한다.
- CI는 기존과 동일하게 GitHub Actions Public `ubuntu-latest` 표준 runner + Node 22 + Chromium + 임시 PostgreSQL 16만 사용. Larger runner, 유료 서비스, 외부 API/네트워크, 사용자 PC/로컬 접근, 외부 연락 없음.
- 실제 Supabase/Auth/JWT/PostgREST는 이 단계에서 연결하지 않는다. 추후 실제 adapter를 고려할 때도 동일 contract, server-side RLS, authorization, idempotency 및 conflict semantics를 별도로 검증해야 한다.


## Mock RPC main CI 결과 (2026-12-20)
- 최종 코드 main Actions [#50603164821](https://github.com/useformotor10/real-estate-office/actions/runs/50603164821) 성공: Node 42/42, Chromium 13/13, Vite build, RLS 13/13, invitation RPC 13/13, mutation probe/rollback.
- 신규 RPC adapter는 localStorage-backed mock simulator로만 실행한다. 네트워크 endpoint, JWT, PostgREST, 실제 Supabase 프로젝트는 존재하지 않는다.
- GitHub Actions 공개 `ubuntu-latest` 표준 runner 외 별도 runner/service를 추가하지 않았다. PostgreSQL은 job 임시 서비스이며 run 종료 후 제거된다.
- 브라우저 E2E는 외부 호스트 요청 차단을 유지한다. 테스트는 합성 `@example.test` 사용자와 합성 매물만 사용한다.


## SQL adapter 준비도 검증 (2026-12-20)
- PR #11 Actions [#50605879461](https://github.com/useformotor10/real-estate-office/actions/runs/50605879461): Node 55/55, Chromium 14/14, Vite build, PostgreSQL RLS 13/13, invitation RPC 13/13, adapter SQL contract, mutation probe/rollback PASS.
- 신규 SQL contract 검사는 기존 임시 PostgreSQL 16 서비스에 추가한 read-only assertion이다. 추가 서비스/유료 runner/API/외부 DB를 쓰지 않는다.
- mock RPC 권한 테스트는 합성 membership/role을 주입한 시뮬레이션이다. 브라우저에서 전달한 userId/role은 신뢰할 수 없으며 실제 adapter는 검증된 Auth session JWT와 DB의 auth.uid()/RLS에 의존해야 한다.
- 현재 schema에는 durable idempotency 저장소, listing_code unique, integer version column이 없다. assigned_user_id UUID를 위한 staff identity binding도 없다. 이를 해결하기 전 실제 server adapter 연결을 보류한다.
- SQL listings CRUD는 PostgREST table operation이며 public listings_* RPC가 아니다. 초대 RPC의 procedure/argument/return shape는 별도 descriptor로 검사한다.
- 실제 Supabase 프로젝트/JWT/PostgREST 연결 없이 $0 및 합성 데이터 조건을 유지한다.


## 최종 main push 검증 (2026-12-20)
- PR #11 squash merge 후 code main commit `0d516a30444671d24ca7641a1843bb7c17aabafc` [Actions #50606294871](https://github.com/useformotor10/real-estate-office/actions/runs/50606294871) build/database-rls 모두 success.
- Node 55/55, Chromium E2E 14/14, Vite build PASS; PostgreSQL RLS 13/13, invitation RPC 13/13, adapter SQL contract, mutation probe/rollback PASS.
- public `ubuntu-latest` standard runners only. PostgreSQL was an ephemeral CI service; no external DB, Supabase project, JWT, PostgREST, paid API or larger runner.


## 서버 adapter migration 설계 (2026-12-20)
- 실제 Supabase/외부 DB를 사용하지 않고 기존 CI PostgreSQL 16 service에 migration 검증을 추가한다. runner는 public ubuntu-latest standard only.
- listing code는 사무소 범위에서 고유해야 하므로 UNIQUE(office_id, listing_code)를 사용한다. 기존 NULL/공백/중복 값은 UUID 기반 LEGACY code로 보정한 뒤 NOT NULL을 강제한다.
- 동시성은 version bigint를 권위 토큰으로 채택한다. 매 update trigger에서 version을 증가시키고 adapter는 expected version 조건부 mutation을 사용한다. updated_at은 표시/정렬용으로 유지한다.
- durable idempotency ledger는 private schema에 두고 office+actor+request UUID를 unique로 제한한다. client는 테이블을 직접 읽거나 쓸 수 없다.
- 중요한 한계: ledger와 listing mutation이 동일 DB transaction에서 완료되어야 진정한 exactly-once effect/retry semantics를 보장한다. 이번 migration은 저장 구조/제약을 설계하며, 실제 atomic mutation RPC wrapper 전까지 adapter 활성화는 차단한다.
- 직원 display name은 사용자 식별자가 아니다. 사무소 내 고유 display label을 office_members.user_id UUID에 매핑하며 UI의 select value는 UUID여야 한다.
- Auth provider는 createOffice를 포함하고 SQL UUID/boolean scalar 결과는 {officeId}, {invitationId}, {revoked} 표준 객체로 정규화한다. mock 결과와 SQL adapter 결과의 의미를 같은 provider contract로 유지한다.
- migration 및 concurrent CAS 테스트는 합성 데이터와 ephemeral PostgreSQL만 사용하며 실제 Supabase project/JWT/PostgREST/API는 연결하지 않는다.

- PR #13 Actions #50615060475에서 Node 57/57, Chromium 14/14, Vite build, RLS 13/13, invitation RPC 13/13, migration assertions 6/6, concurrent CAS, mutation probe/rollback 모두 PASS. Public ubuntu-latest standard runner만 사용.

- Final latest-main Actions #50615581549 for commit a6418100a4ff50946e8f117a3211347240b11e08: build/database-rls success, Node 57/57, Chromium 14/14, RLS 13/13, invitation RPC 13/13, migration assertions 6/6, concurrent CAS and mutation probe/rollback PASS. Public ubuntu-latest standard runners only.


## 원자적 매물 RPC CI 검증 (2026-12-20)
- PostgreSQL 16 ephemeral CI service에 migration 004와 atomic create/update/delete RPC 테스트를 추가. public GitHub Actions `ubuntu-latest` standard runner만 사용.
- 테스트는 synthetic auth.users, offices, memberships, listings 및 test-only trigger만 사용한다. 실제 Supabase 프로젝트/Auth JWT/PostgREST/external API/실고객 데이터는 연결하지 않는다.
- 동일 요청 키 동시성은 두 psql session으로 실제 overlap을 만들고 unique ledger key wait/replay를 검증한다. 유료 DB, 외부 concurrency service, Larger runner는 사용하지 않는다.
- PR Actions #50620436378 success: Node 58/58, Chromium 14/14, Vite build, RLS 13/13, invitation RPC 13/13, atomic RPC 12 assertions, concurrent idempotency, version CAS, mutation probe/rollback PASS.
- Ledger는 성공 결과를 보존하기 위해 현재 cleanup/retention job을 두지 않는다. 운영 연결 전 보존 기간과 중복 방지 보장 기간을 함께 고려한 안전한 정리 정책을 설계해야 한다.
- 실제 Supabase 연결은 $0 비용, 무료 한도, 보안 및 사용자 승인 전 금지. Browser provider/JWT transport는 미구현으로 유지.

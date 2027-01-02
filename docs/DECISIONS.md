# 결정 기록

주요 설계·제품 결정을 날짜순으로 기록한다. 결정이 바뀌면 기존 기록을 삭제하지 않고 새 항목을 추가한다.

## 2026-12-20 — 공개 저장소 기반 검증 개발
- **상태:** 채택
- **결정:** 초기 검증 단계는 useformotor10/real-estate-office Public 저장소에서 진행한다.
- **맥락:** GitHub 기반 협업과 공개 저장소 표준 러너를 무료 테스트에 활용한다.
- **영향:** 공개 저장소에는 합성 데이터와 공개 가능한 코드만 둔다. 공개 이력은 나중에 Private으로 바꿔도 이미 복사된 내용을 회수하지 못한다. 제품화 전 보안·라이선스·이력 검토가 필요하다.

## 2026-12-20 — 브라우저/클라우드 기반 작업
- **상태:** 채택
- **결정:** 사용자 PC/로컬 파일 접근이나 로컬 설치를 요구하지 않는다. 저장소 작업, 빌드, 자동 테스트는 GitHub 및 클라우드 환경에서 수행한다.
- **영향:** Codespaces는 선택적 편집환경일 뿐 필수 실행환경이 아니다. 무료 quota를 아끼기 위해 GitHub Actions public runner를 기본으로 한다.

## 2026-12-20 — $0 고정 비용 정책
- **상태:** 채택
- **결정:** 개발·테스트·배포·운영에 유료 플랜/유료 API/유료 애드온을 사용하지 않는다. 무료 한도 초과 시 유료로 넘어가지 않고 중단하거나 대체한다.
- **맥락:** 사용자는 유료 결제를 절대 하지 않으며 무료 범위에서 충분히 테스트하기를 원한다.
- **영향:** 사용량이 늘면 기능/테스트 빈도/데이터 보존을 무료 한도에 맞춰 최적화한다. 무료 플랜의 백업·가용성 한계는 제품 위험으로 공개한다.

## 2026-12-20 — 외부인 연락 금지
- **상태:** 채택
- **결정:** AI는 업체·기관·고객·외부인에게 연락하거나 문의하지 않는다. 공개된 공식 문서 조사 및 API 사용 조건 검토는 허용하되 사람에게 연락하지 않는다.
- **영향:** 제휴/API 권한 확인은 공개 문서로 가능한 범위까지만 한다. 외부 승인이 필요한 기능은 mock/수동 단계로 남긴다.

## 2026-12-20 — 무료 테스트 자동화
- **상태:** 채택
- **결정:** 합성 데이터 기반 단위/통합/브라우저 테스트를 GitHub Actions 공개 저장소 표준 러너에서 실행한다. 반복 권한 테스트는 mock fixture/임시 DB를 우선한다.
- **영향:** 실제 Supabase Free 프로젝트는 생성/연결하지 않는다. 실제 연결은 $0 한도·보안 검토·명시적 승인 전 금지하고 CI는 임시 PostgreSQL로만 검증한다.

## 2026-12-20 — AI 협업 운영 프로토콜
- **상태:** 채택
- **결정:** AGENTS.md 및 docs/AGENT-WORKFLOW.md를 저장소 협업 규칙으로 사용한다.
- **한계:** 이 규칙은 AI 기반 모델 자체를 재학습하거나 자동으로 영구 변경하지 않는다. 각 작업 환경/대화에서 문서를 다시 읽어야 적용된다.

## 2026-12-20 — 매물 데이터의 1차 영속성
- **상태:** 채택(검증 단계 한정)
- **결정:** 매물 데이터 변경사항을 브라우저 localStorage에 저장한다.
- **영향:** 같은 브라우저의 같은 기기에서만 유지된다. 직원 간 공유, 서버 백업, 접근통제, 다중 기기 동기화는 제공하지 않는다. 실데이터 운영에는 사용할 수 없으며 인증/RLS 저장으로 교체해야 한다.


## 2026-12-20 — Chromium 단일 브라우저 E2E
- **상태:** 채택
- **결정:** Playwright `@playwright/test` 버전을 고정하고 GitHub Actions 공개 저장소 표준 `ubuntu-latest` runner에서 Chromium headless만 설치·실행한다. production build를 preview 서버로 띄워 실제 앱 UI를 테스트한다.
- **맥락:** Node 도메인 단위 테스트만으로는 React 화면 연결, 페이지 전환, localStorage 저장/복원, 브라우저 저장 실패 경고를 검증할 수 없다.
- **영향:** 브라우저 E2E는 한 종류의 브라우저로 범위를 제한해 실행 시간과 설치 용량을 줄인다. 테스트 중 로컬 preview 주소 외 외부 네트워크 요청을 차단한다. 공개 저장소 표준 runner를 사용하며 Larger runner 및 유료 외부 브라우저 서비스는 사용하지 않는다.

## 2026-12-20 — verified-email 사무소 초대 RPC
- **상태:** DB migration 및 임시 PostgreSQL CI 검증 구현. 실제 Supabase 연결/앱 UI는 미구현.
- **결정:** owner는 manager/agent, manager는 agent만 초대한다. 초대는 7일 만료 UUID이며 verified Auth 이메일이 일치할 때 한 번만 수락 가능하다. 취소 및 사무소별 조회를 서버에서 검사한다.
- **맥락:** 클라이언트가 office_members에 직접 INSERT하지 않고 제한된 SECURITY DEFINER RPC를 통해서만 membership을 변경한다.
- **영향:** public schema에 최소 RPC만 노출하고 private helper schema는 비노출 유지. 이메일 자동 발송은 하지 않으며 관리자가 UUID를 직접 전달한다. 실제 Auth/PostgREST/세션/브라우저 연결은 후속 검증이 필요하다.


## 2026-12-20 — 브라우저 Auth mock 경계와 구현 선택
- 맥락: 실제 Supabase 프로젝트 연결 및 계정/비용 조건 확인은 보류하면서 직원 로그인·사무소 선택·초대 UI 흐름을 먼저 개발해야 함.
- 선택: 메모리 전용 createMockAuthAdapter()를 만들고 UI는 이를 통해서만 세션/사무소/초대 작업 수행. 합성 @example.test 계정만 허용하고 테스트 전용 데모 비밀번호를 고정.
- 권한: owner는 manager/agent, manager는 agent만 초대/취소 가능, agent는 관리 불가. 멤버십 없는 사무소 선택 거부. 초대 수락은 인증된 합성 이메일 일치 및 1회 사용을 검사.
- 대안: 실제 Supabase Auth 연결, 외부 이메일, localStorage 기반 세션은 이번 범위에서 제외. 메모리 세션은 새로고침 시 사라지므로 실서비스 인증을 가장하지 않음.
- 영향: 브라우저 화면과 역할별 흐름을 외부 네트워크/비용 없이 자동 검증할 수 있으나 실제 Auth/JWT/PostgREST/RPC 및 서버 공유 저장소는 미구현으로 남음.


## 2026-12-20 — 앱 전체 인증 보호와 비동기 adapter 계약
- **상태:** main 병합 및 CI 검증 완료(PR #5, merge commit `001ca47af31be798fc57152052e71e032d1c0c3b`).
- **맥락:** 이전 로그인 UI는 직원/권한 메뉴에만 존재해 매물·고객 등 업무 화면이 로그인 없이 노출되는 구조였다. 단일 office mock은 멀티 사무소 사용자와 사무소별 매물 범위를 검증하지 못했다.
- **결정:** React 앱 진입점에 공통 mock session gate를 두고 세션이 없거나 만료되면 업무 셸 전체를 렌더링하지 않는다. 세션 TTL은 15분이며 로그아웃/만료 시 메모리 상태를 초기화한다.
- **복수 사무소:** `multi-office@example.test`는 해운대 agent와 수영 manager 멤버십을 갖는 합성 사용자로 fixture한다. 선택된 사무소의 role/context와 매물 목록이 함께 전환된다.
- **adapter:** Auth provider와 listing repository를 별도 주입 경계로 분리한다. UI가 Supabase SDK에 직접 의존하지 않도록 하고 listing repository는 비동기 list/create/update/remove 계약을 사용해 추후 RPC 기반 adapter로 교체 가능하게 한다.
- **저장 범위:** 현재는 officeId별 localStorage namespace를 쓰는 mock repository뿐이다. 이는 보안 경계가 아니며 실고객/실운영 데이터에 사용하지 않는다. 실제 격리는 서버 인증과 RLS가 담당해야 한다.
- **대안/제외:** 이번 단계에서 실제 Supabase 프로젝트/Auth/JWT/PostgREST, 이메일 발송, 외부 API, server-side listing CRUD를 연결하지 않는다. $0 비용 및 사용자 승인 조건을 유지한다.
- **영향:** 로그인 전 업무 화면 노출을 막고 mock 환경에서 office switch/data-scope 회귀를 자동 테스트할 수 있다. 실서비스 수준의 보안/동기화 완료를 의미하지 않는다.


## 2026-12-20 — 매물 저장용 mock RPC 계약과 충돌 제어
- **상태:** mock 구현 및 자동 테스트 추가. PR/main CI 검증 결과는 WORKLOG에 기록.
- **맥락:** 기존 async listing repository는 office-scoped async CRUD만 제공했고, CRUD 재요청·동시 수정·지연 응답·저장 실패 재시도 의미가 명확하지 않았다.
- **결정:** UI와 저장 구현 사이에 `list/create/update/remove` async repository 계약을 둔다. 현재 구현은 procedure 기반 mock RPC adapter로 연결하며 실제 endpoint나 vendor SDK는 사용하지 않는다.
- **무결성:** create/update/delete 요청에는 idempotency key를 사용한다. 각 매물에는 version을 두고 update/delete는 expectedVersion을 검사해 낡은 쓰기를 CONFLICT로 거부한다. 실패한 요청은 성공 cache에 기록하지 않아 같은 요청 키로 안전하게 재시도할 수 있다.
- **비동기 경계:** officeId를 각 RPC 요청에 명시하고 UI는 응답 시점의 active office와 요청 office가 일치할 때만 결과를 반영한다. office 전환 전 요청의 늦은 응답은 새 office 상태를 덮지 않는다.
- **저장/실행:** mock adapter는 localStorage를 테스트용 persistence로만 사용한다. GitHub Actions 공개 `ubuntu-latest` 표준 runner에서 Node/Chromium 및 기존 임시 PostgreSQL 보안 테스트를 실행한다.
- **대안/제외:** 실제 Supabase 프로젝트, JWT, PostgREST, 외부 API, 유료 서비스/runner는 연결하지 않는다. 브라우저 mock은 server-side authorization, RLS, cross-device sync를 대체하지 않는다.
- **영향:** 서버 연결 전 단계에서 retry/conflict/idempotency/office isolation 계약을 회귀 테스트로 고정한다. 실제 server adapter 구현 시 같은 계약을 구현하되 서버에서 권한·버전 검사를 강제해야 한다.


## 2026-12-20 — Mock RPC CRUD adapter main 반영 및 검증
- **상태:** mock simulator와 UI integration main 반영, 자동 검증 성공. 실제 서버 연동은 보류.
- **결정:** 매물 화면은 async listing repository의 list/create/update/remove만 호출한다. mock 구현은 명시적 procedure dispatcher로 list/create/update/delete를 처리한다.
- **무결성:** create/update/delete 요청은 idempotency key를 지원하며 update/delete는 expectedVersion을 검사한다. stale version은 conflict로 거부한다. 상태 변경은 허용 상태 검증을 거쳐 매물 version을 증가시킨다.
- **실패 처리:** 저장 실패는 UI 변경을 확정하지 않고 오류를 남겨 재시도할 수 있게 한다. office 전환 전 시작한 요청의 늦은 응답은 active office 확인 후 UI 적용에서 제외한다.
- **검증:** main Actions #50603164821에서 Node 42/42, Chromium 13/13, RLS 13/13, invitation RPC 13/13, mutation probe/rollback PASS.
- **한계:** localStorage-backed mock은 RPC semantics와 UI 경계를 시험하는 simulator이지 server persistence/security가 아니다. 실제 Auth/JWT/PostgREST/RLS enforcement와 multi-device sync는 미검증.


## 2026-12-20 — SQL contract parity 및 실제 서버 adapter 차단 기준
- **상태:** mock parity/SQL catalog 자동 검증 완료. 실제 server adapter는 차단 상태.
- **결정:** 현재 listings CRUD는 SQL에 정의된 public.listings 테이블의 PostgREST 작업으로 모델링한다. 존재하지 않는 listings_create/update/delete SQL RPC를 호출한다고 가정하지 않는다. 초대는 create_office/invite_office_member/accept_office_invitation/revoke_office_invitation RPC descriptor로 signature와 반환형을 고정한다.
- **권한:** SQL RLS와 동일하게 owner/manager는 자기 사무소 매물 관리, agent는 본인 assigned_user_id 매물 생성/수정, agent delete 금지. mock principal/membership은 합성 테스트 전용이며 실제 보안 판단은 서버 JWT auth.uid()와 RLS가 수행해야 한다.
- **데이터 매핑:** UI status 광고중/검토중/광고중지를 SQL active/review/paused로 매핑. UI listing ID는 listing_code, DB PK는 UUID. 직원 display name은 assigned_user_id UUID와 별도 매핑이 필요.
- **무결성:** mock은 payload-bound idempotency key와 version conflict를 검증한다. 실제 SQL에는 durable idempotency key 저장소/unique constraint와 integer version column이 없으며 listing_code도 nullable/non-unique다. updated_at trigger는 있지만 server-side CAS 및 중복 요청 영속성은 별도 구현 필요.
- **Auth gap:** SQL create_office는 있으나 현재 Auth provider contract에는 createOffice가 없다. invite/accept/revoke mock 반환형은 SQL UUID/UUID/boolean과 다르다. 실제 provider adapter에 result normalization 필요.
- **대안/제외:** 실제 Supabase project/JWT/PostgREST/외부 API를 연결하지 않는다. $0, 공개 ubuntu-latest standard runner, 합성 데이터만 사용한다.
- **검증:** PR #11 Actions #50605879461에서 Node 55/55, Chromium 14/14, RLS 13/13, invitation RPC 13/13, adapter SQL contract, mutation probe/rollback, build 모두 PASS.


## 2026-12-20 — PR #11 merge 및 최신 main Actions 완료
- PR #11 squash merge 완료. Code main `0d516a30444671d24ca7641a1843bb7c17aabafc`.
- [Actions #50606294871](https://github.com/useformotor10/real-estate-office/actions/runs/50606294871): build/database-rls success. Node 55/55, Chromium 14/14, RLS 13/13, invitation RPC 13/13, adapter SQL contract, mutation probe/rollback PASS.
- 실제 server adapter는 여전히 blocked. schema/auth identity gaps 해소와 사용자 승인 전 실제 Supabase/JWT/PostgREST 연결하지 않음.


## 2026-12-20 — 서버 adapter 사전 migration 설계
- **상태:** PR #13 squash merge 및 임시 PostgreSQL CI 검증 완료. 실제 server adapter 활성화는 계속 보류.
- **listing_code:** 사람에게 보이는 코드는 사무소별로 unique하도록 UNIQUE(office_id, listing_code)를 채택. 기존 null/blank/duplicate 데이터는 LEGACY-<uuid>로 deterministic backfill 후 NOT NULL을 강제한다. 사무소 간 같은 코드 재사용은 허용한다.
- **동시성:** version bigint를 authoritative compare-and-swap token으로 사용. 모든 UPDATE trigger가 version을 증가시키며 adapter는 expected version 조건으로 mutation하고 0 rows를 conflict로 처리한다. updated_at은 timestamp/정렬 목적.
- **idempotency:** private schema에 office+actor+request UUID unique ledger를 둔다. request operation/hash/result/state를 저장하며 client grants는 없다. 실제 매물 mutation과 ledger insert/result를 하나의 transaction으로 감싸는 RPC wrapper가 추가되기 전에는 end-to-end idempotency가 완료된 것으로 보지 않는다.
- **staff identity:** display_name은 UI label, assigned_user_id는 office_members.user_id UUID. 사무소 내 정규화 display name unique 및 membership FK로 모호한 이름 매핑을 방지한다.
- **Auth contract:** provider에 createOffice를 필수 메서드로 추가. SQL raw UUID/boolean은 {officeId}, {invitationId}, {revoked}로 normalize한다. mock provider도 같은 의미의 결과를 반환한다.
- **검증:** PR Actions #50615060475에서 Node 57/57, Chromium 14/14, RLS 13/13, invitation RPC 13/13, migration assertions 6/6, concurrent CAS, mutation probe/rollback 및 build PASS. PR #13 merge commit 90316730af031dafbc247dff50563743fae6b7ab. 실제 Supabase/Auth JWT/PostgREST는 연결하지 않는다.


## 2026-12-20 — 원자적 매물 변경과 durable idempotency RPC
- **상태:** PR #16 main 병합 및 임시 PostgreSQL CI 검증 완료. 실제 Auth/provider transport는 미구현.
- **결정:** 브라우저가 public.listings에 직접 INSERT/UPDATE/DELETE 하지 않도록 authenticated DML 권한을 revoke하고 create_listing_idempotent/update_listing_idempotent/delete_listing_idempotent RPC만 mutation entry point로 둔다. SELECT는 기존 RLS 정책 아래 허용한다.
- **원자성:** 각 public RPC는 SECURITY DEFINER + empty search_path + row_security=off로 private helper를 호출한다. helper는 auth.uid()에서 actor를 얻고 office_members row를 FOR SHARE로 잠가 role/membership을 검증한 후 mutation과 private ledger completed response를 같은 transaction에서 기록한다.
- **Idempotency:** unique scope (office_id, actor_user_id, request_key), operation/office/request JSONB SHA-256 hash. 동일 키+동일 payload는 저장된 응답을 반환, 다른 payload는 SQLSTATE 22023. unique insert conflict가 concurrent 동일 키 요청을 직렬화한다. transaction rollback 시 ledger pending row도 사라져 동일 key retry가 가능하다.
- **Concurrency:** update/delete는 target listing을 office scope로 FOR UPDATE 잠근 후 expected version을 비교한다. stale version은 SQLSTATE 40001 / LISTING_VERSION_CONFLICT로 반환한다.
- **Authorization:** owner/manager는 자기 사무소 내 CRUD, agent는 본인 assigned_user_id UUID로 create/update만 가능. agent는 재배정/delete 불가. agent replay도 현재 assignment를 재검증해 권한이 철회된 캐시 응답 반환을 차단한다.
- **데이터 경계:** 직원 이름은 UI label일 뿐 identity가 아니다. assigned_user_id는 office_members.user_id UUID를 전달한다. display-name mapping은 migration 003의 office_member_profiles에서 관리.
- **대안:** 클라이언트 측 ledger/cache나 여러 PostgREST table requests는 mutation+ledger atomicity를 보장하지 못하므로 선택하지 않았다. SECURITY DEFINER public RPC를 단일 transaction boundary로 채택했다.
- **검증:** PR Actions #50620436378 — Node 58/58, Chromium 14/14, Vite build, RLS 13/13, invitation RPC 13/13, atomic RPC 12 assertions, concurrent same-key two-session test, version CAS, mutation probe/rollback PASS. Merge commit 4dbcf1d44a375555b311df374123583f1e8b3f6f.
- **영향/미해결:** actual Supabase Auth/JWT/PostgREST/browser provider 연결은 하지 않았다. Ledger retention/cleanup 정책이 없어 무기한 보존 시 저장소 증가 위험이 있다. 실제 provider 활성화 전 payload contract, retention, Auth transport를 별도 검증한다.
- **비용/보안:** 합성 데이터, ephemeral PostgreSQL, 공개 ubuntu-latest standard runner, $0. 실제 Supabase/JWT/PostgREST/external API, Larger runner, 사용자 PC/로컬 접근, 외부 연락은 없음.


## 2026-12-26 — POC 우선 전환 및 운영 보안 확장 동결
- **상태:** 채택
- **맥락:** 고객에게 실제로 보여줄 수 있는 앱 POC와 고객·상담 업무 흐름이 미완성인 상태에서 운영급 Auth/JWT/provider 및 ledger 운영 정책이 선행되며 제품 검증이 지연될 위험이 커졌다.
- **결정:** POC 단계에서는 신규 운영 보안 확장을 동결한다. 이미 구현된 PostgreSQL/RLS/SQL CI와 기존 회귀 테스트는 제거하거나 약화하지 않고 유지한다. 개발 우선순위를 실제 앱의 $0 배포, 고객 등록/검색, 고객별 상담 기록/후속 일정, 모바일 업무 흐름으로 전환한다.
- **경계:** 합성 데이터만 사용하며 실고객 정보, 실제 전화·문자 발송, 외부 API, service_role/비밀키, 실제 Supabase/Auth/JWT/PostgREST 연결은 사용하지 않는다. 로그인 및 고객 저장은 POC mock/localStorage이며 다중 기기 공유·백업·운영 보안을 제공하지 않는다는 사실을 UI에 표시한다.
- **배포 선택:** 공개 저장소의 GitHub Pages + GitHub Actions를 우선 시도한다. 공개 저장소 표준 runner와 GitHub Pages 무료 제공 범위만 사용하며 과금 가능성이 있으면 중단한다. 실제 URL은 Actions 배포 성공과 HTTP 접근 확인 전까지 미확인으로 취급한다.
- **분리:** 기존 Issue #2는 public/status.html 상황판 배포 전용으로 유지한다. 앱 자체 배포 및 고객·상담 POC는 Issue #24로 분리한다.
- **재평가 조건:** 실제 고객정보/실제 업무 운영 또는 서버 공유 저장을 시작하기 전 운영급 인증·권한·백업·개인정보 보호 검토를 재개한다.


## 2027-01-02 — 지도 공급자 평가 및 기본 엔진 결정
- **상태:** 제품 방향 결정. 실제 지도 SDK/API 연동은 미구현.
- **결정:** 국내 부동산 중개 업무의 기본 지도 후보는 네이버 지도로 선정한다. 카카오맵은 대체 공급자/외부 앱 열기 후보, Google Maps는 해외 확장 시 재평가한다.
- **근거:** 네이버는 국내 주소·매물 위치 확인, 동적 지도·마커/오버레이, 파노라마 거리뷰를 한 공급자 생태계에서 구성할 수 있어 국내 현장 업무 흐름에 적합하다. 카카오는 국내 주소·장소 검색과 SDK가 강점이며, 구글은 글로벌 장소 데이터와 Street View에 강점이 있다.
- **구조:** 공급자 adapter를 분리하고 REAL OFFICE 자체 매물의 주소/좌표/ID를 자체 데이터로 관리한다. 지도 마커 선택은 매물 상세 및 고객 관심/상담 이력으로 이어지도록 설계한다.
- **비용/보안:** $0 원칙 유지. 계정별 무료량과 대표 계정 조건을 확인하기 전 실 API 호출 금지. 무료량 초과·과금 위험 시 요청 중단. Client Secret 등 서버 비밀키를 브라우저 코드나 저장소에 노출하지 않는다. 합성 데이터만 사용.
- **검증 전제:** NCP Maps 현재 가격·무료량·약관, 거리뷰 모듈, GitHub Pages 도메인/referrer 설정, 사용량 hard limit을 실제 계정 조건으로 재확인한다.
- **추적:** Issue #52. 이 결정은 실제 지도 연결 완료를 뜻하지 않는다.

## 2027-01-02 — API-free 지도 시작 및 Google Maps 비필수 결정
- **상태:** 채택
- **맥락:** 국내 부동산 중개 업무에서 지도 연동은 유용하지만 $0 고정 제약과 계정/키 발급 부담이 존재한다.
- **결정:** 첫 단계는 API 키 없이 네이버 지도 외부 링크를 여는 방식으로 제공한다. 매물/고객/상담 데이터는 REAL OFFICE에 보관하고 지도 표시/현장 확인은 네이버 지도 앱·웹으로 넘긴다. 내부 인터랙티브 지도, 마커, 자동 Geocoding, 앱 내 거리뷰는 별도 승인/비용 검토 단계.
- **공급자:** 네이버 우선, 카카오 대체 후보, Google은 국내 POC에 불필요하며 해외 확장/특정 기능 필요 시 재평가.
- **사용량 표현:** Dynamic Map은 지도 이용, Geocoding은 주소 변환, Directions는 길찾기 요청처럼 실제 업무 행위로 설명한다. API 카운터를 지도 확대/마커 개수와 동일시하지 않는다.
- **제약:** Naver 무료량은 대표 계정 조건이며 여러 Application이 공유. Kakao 무료량은 앱 활성화 조건. Google은 서비스별 월 무료량 이후 종량 과금. 무료량 초과 자동 과금은 금지.
- **근거 및 상세 수치:** docs/MAP-USAGE-AND-API-FREE-PLAN.md 및 공식 가격/쿼터 링크 참조.

## 2027-01-02 — API 키 없는 네이버 지도 검색 링크 1차 구현
- **상태:** PR #53 구현 완료, CI 검증 대기.
- **결정:** API/SDK 키 발급을 기다리지 않고 매물 목록과 고객 상세 관심 매물에 네이버 지도 검색 외부 링크를 먼저 제공한다.
- **입력 우선순위:** 유효한 주소 → 주소가 없을 때 유효한 위도·경도 쌍 → 둘 다 없으면 링크 비노출 및 안내. 좌표 값은 위도 -90~90, 경도 -180~180 범위 확인.
- **보안/비용:** HTTPS Naver Maps URL만 생성, 새 탭에 noopener/noreferrer, 외부 API 요청·키·결제·사용량 호출 없음.
- **제한:** POC에 좌표 입력 UI는 아직 없음. 좌표 fallback은 데이터에 좌표가 존재할 때만 동작하며, 실제 Naver Map search UI의 좌표 문자열 처리 여부는 원격 확인 전이다.
- **검증:** Node helper test + Playwright listing/customer/mobile test 추가. GitHub Actions 결과 및 Pages smoke 확인 전 완료/배포로 표시하지 않는다.

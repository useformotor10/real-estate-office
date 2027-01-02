## 2027-01-02 — 선택적 매물 좌표 입력 PR #54 병합 및 공개 배포 완료
- 시작 main 993417bb2653a3cd6f9cc107dd85d0f0ee349b50, Issue #52 open 확인. PR #54 feat/listing-coordinate-input 생성.
- 구현 파일: src/App.jsx(등록/수정 폼), src/listings.js(좌표 정규화/검증), src/style.css(모바일 폼 스타일). 좌표 없는 기존 데이터는 null 호환. 주소가 있으면 주소 우선, 없으면 위도/경도 검색어.
- 테스트 파일: tests/listings.test.js, tests/mapLinks.test.js, tests/e2e/listings.spec.js, tests/e2e/customer-detail-interest-history.spec.js. 공개 smoke scripts/pages-smoke.mjs에도 좌표 전용 매물 등록→고객 관심 매물 연결→모바일 링크 검증 추가.
- 운영 문서: docs/STATUS.md, docs/WORKLOG.md, docs/CONVERSATION-PROTOCOL.md, public/status.html.
- 디버깅 기록: 초기 E2E 21/22에서 openListings helper가 모바일 viewport의 숨겨진 메뉴를 클릭해 timeout. 화면 전환 순서를 고쳐 E2E 22/22 통과. 후속 문서 커밋 이후 최신 PR CI #53295935434도 성공.
- PR #54 squash merge SHA 55fbc0c0c2f69a32df7f48e5368f2fab42eb7a82.
- 최종 main CI #53296088915 success: Node 89/89, Vite build, Chromium E2E 22/22, PostgreSQL RLS 13/13, invitation/authorization 13/13, adapter contract, migration 6, atomic RPC 12, idempotency concurrency, CAS, mutation probe/rollback 모두 성공.
- Pages deploy #53296088918 success. Remote smoke #53296183804 success: root/status HTTP 200, mobile first render/nav focus, 좌표 전용 매물 저장·검색 링크·모바일 폼, 고객 관심 매물 좌표 링크 mobile visibility, customer-consultation-follow-up timeline/complete/reload restore, desktop app/status render.
- Issue #52는 SDK/내부 지도/마커/Geocoding/로드뷰가 남아 있어 open 유지. 이번 범위는 API-free coordinate storage + Naver search link.
- API 키/SDK/Naver Cloud/유료 서비스/실제 외부 지도 요청 없음. DB/RLS SQL 변경 없음. 합성 데이터만, 사용자 PC/로컬 접근 없음, 외부 연락 없음.

# 작업 기록

## 2027-01-02 — 선택적 매물 좌표 입력 및 고객 관심 링크 연결 (PR #54, 검증 대기)
- 시작 main `993417bb2653a3cd6f9cc107dd85d0f0ee349b50`, Issue #52 open 확인. 기존 `src/mapLinks.js`는 주소 우선·좌표 fallback을 지원했지만 매물 등록/수정 폼에서 좌표를 입력/저장할 수 없었음.
- `src/App.jsx`: 매물 등록/수정 폼에 선택적 위도·경도 입력 추가, 편집 시 기존 좌표 복원. 주소 없이 좌표만 저장 가능. 모바일 화면에서 입력 필드 폭/표시 검증.
- `src/listings.js`: 좌표 pair 정규화 및 범위 검증. 위도 -90~90, 경도 -180~180, 둘 다 입력/둘 다 공란 조건. 잘못된 숫자·범위 초과·한쪽 누락 거부. 좌표 미보유 구형 레코드는 null로 안전하게 정규화.
- `tests/listings.test.js`, `tests/mapLinks.test.js`, `tests/e2e/listings.spec.js`, `tests/e2e/customer-detail-interest-history.spec.js`: 좌표 전용 등록/수정/저장, 주소 우선, 좌표 누락/오류, 고객 관심 매물 링크, 390px 모바일 UI 및 기존 상담 타임라인 회귀 추가.
- `scripts/pages-smoke.mjs`: 배포 후 좌표 전용 매물 등록, 모바일 폼, 고객 관심 매물 링크 및 모바일 가시성까지 확인하도록 확장. 외부 지도 URL은 실제 호출하지 않고 href만 검증.
- `docs/STATUS.md`, `public/status.html`, `docs/CONVERSATION-PROTOCOL.md` 갱신. Issue #52 PR #54 연결.
- 첫 PR CI #53295710159: database-rls 성공, Node 테스트 및 production build 성공. Chromium E2E 21/22에서 좌표 입력 테스트가 모바일 viewport로 전환한 뒤 숨겨진 모바일 내비게이션을 데스크톱용 openListings helper로 클릭하려 해 timeout. 앱 결함이 아닌 테스트 순서 오류를 로그에서 확인. 로그인/매물 화면 진입 후 모바일 viewport로 전환하도록 테스트를 수정.
- 코드/테스트/문서 변경은 PR #54 `https://github.com/useformotor10/real-estate-office/pull/54`에 있음. 수정 후 최신 CI/merge/Pages/smoke 결과는 별도 확인한다.
- DB schema, RLS SQL, 실제 Supabase/Auth/JWT/PostgREST, SDK/API, Naver Cloud 계정/키, 유료 서비스 변경 없음. 합성 데이터만 사용.



## 2026-12-20 — POC 초기 업로드 및 운영 규칙 구축
- 저장소: useformotor10/real-estate-office (main, Public).
- 초기 화면: 업무 대시보드, 샘플 매물 목록, 검색/필터, 매물 추가, 내부 상태 변경.
- 데이터: 브라우저 localStorage 기반 검증용 저장. 서버 공유 저장소가 아니다.
- 미구현: 인증, 서버 영구 저장, 직원 권한, 고객관리, 문자, 지도/로드뷰, 건축물대장, 네이버 부동산 연동.
- 초기 검증: GitHub Actions CI를 통한 Vite 빌드. 실제 기능/브라우저 테스트는 별도 추가 필요.

## 2026-12-20 — 매물 데이터 브라우저 저장 기능
- 구현: localStorage에서 매물 데이터를 읽고 변경 시 저장. 저장 실패 예외 처리.
- 제한: 서버 동기화, 다중 직원 공유, 서버 백업, 인증, RLS는 미구현.

## 2026-12-20 — 대화창 상황판 및 인계 체계
- 사용자 요구: 모든 개발 대화에 다음 작업 적용, 새 대화용 복사, 웹 상황판 확인, 현재 진행상황 표시.
- 추가 파일: docs/CONVERSATION-PROTOCOL.md, docs/STATUS.md, public/status.html.
- 실제 배포 URL은 아직 없음.

## 2026-12-20 — Supabase 사무소 격리 및 RLS 기반 1차 구현
- 추가 파일: supabase/migrations/20261220000100_office_rls.sql, supabase/tests/RLS-TEST-PLAN.md.
- 구현: 사무소 멤버십 확인 함수, 역할 기반 매물 정책, 사무소 생성 RPC. office_members 직접 쓰기는 초대 흐름 전까지 차단.
- 테스트 계획: 13개 허용/거부 시나리오.
- 보안 재검토: SECURITY DEFINER 함수는 비노출 private 스키마, 빈 search_path, 명시적 GRANT/REVOKE 적용.
- 제한: Supabase 적용 및 DB 테스트 미실시.

## 2026-12-20 — 무료 전용·브라우저 우선 운영 제약 확정
- 사용자 지시: 로컬 접근과 외부인 연락은 하지 않으며 유료 결제는 절대 하지 않는다. 나머지 계획·기술 선택·효율 개선은 AI가 자율 수행한다. 매너리즘을 피하고 큰 그림을 유지하며 무료 테스트를 충분히 확보한다.
- 저장소 사전 확인: Public main, 최신 커밋 4ae19a09df971d072be79a8cad01b1f0cf67db3e; 해당 커밋 GitHub Actions CI success 확인.
- 운영 규칙: AGENTS.md 및 docs/CONVERSATION-PROTOCOL.md에 $0 비용, 사용자 PC/로컬 접근 금지, 외부인 연락 금지, 무료 한도 초과 시 중단, 자율 실행 및 반복 루프 제한 반영.
- 제품 큰 그림과 우선순위: docs/STATUS.md를 무료 테스트 기반 → 업무 UI → 인증/RLS → 고객/상담 → 검증된 외부연동 순으로 재정렬.
- 테스트 전략: 공개 저장소 표준 GitHub Actions runner와 합성 데이터 자동 테스트를 기본으로 한다. Supabase Free는 통합 테스트에 제한적으로 사용하고 실제 발송/유료 API를 호출하지 않는다.
- 근거: GitHub Codespaces quota, GitHub Actions public runner billing, Cloudflare Pages limits, Supabase Free pricing/project pausing 공식 문서.
- 미완료: 기능/브라우저 자동 테스트 확장, RLS 실행 검증, 웹 배포 URL 확보.


## 2026-12-20 — 무료 자동 검증으로 이슈 선행조건 재설계
- GitHub 이슈 #1 제목/범위를 사용자 개입형 Supabase 연결 선행 방식에서 임시 PostgreSQL + 합성 fixture 기반 GitHub Actions 자동 검증 우선으로 변경.
- 목적: 사용자의 로컬 환경 접근, 로컬 DB 설치, 외부 연락 없이 RLS 13개 시나리오를 CI에서 반복 검증할 수 있도록 선행 작업을 재구성.
- Supabase Free는 실제 호환성 확인에 필요한 선택적 통합 단계로 후순위화. 유료 플랜/과금 초과는 금지.
- 이슈: https://github.com/useformotor10/real-estate-office/issues/1


## 2026-12-20 — 임시 PostgreSQL 기반 RLS 자동 테스트 구현
- 최신 저장소 확인: main, Public, 작업 시작 커밋 4626543f3eddc0c0c9b99352b4cb92153ca65c3c. 열린 이슈 #1(사무소 권한/데이터 격리), #2(상황판 배포) 확인.
- 기존 `supabase/schema.sql`, `supabase/migrations/20261220000100_office_rls.sql`, `supabase/tests/RLS-TEST-PLAN.md`를 검토.
- 추가: `supabase/tests/ci-bootstrap.sql` — 임시 PostgreSQL에서만 사용하는 anon/authenticated 역할, auth.users, request.jwt.claim.sub 기반 auth.uid() shim.
- 추가: `supabase/tests/rls_ci_test.sql` — A-owner, A-manager, A-agent, peer agent, B-owner, outsider와 사무소 A/B 합성 fixture, RLS-01~13 실행형 assertion.
- 변경: `.github/workflows/ci.yml`에 별도 database-rls job 추가. PostgreSQL 16 서비스에서 bootstrap → schema → migration → 테스트 실행. psql ON_ERROR_STOP=1로 실패 시 job 실패.
- 변경: `supabase/tests/RLS-TEST-PLAN.md`를 실제 CI 실행 순서, 테스트 사용자, 13개 시나리오, Supabase shim의 범위/한계에 맞게 갱신.
- 검증 성공: [GitHub Actions run #50586289382](https://github.com/useformotor10/real-estate-office/actions/runs/50586289382)에서 `database-rls`와 `build` 두 job 모두 success. RLS-01~13 PASS 로그와 Vite production build success 확인.
- 미실시: 이 실행은 Supabase Auth/PostgREST 전체 스택 및 실제 Supabase 프로젝트 적용 검증이 아님. 실프로젝트 연결, 실제 고객 데이터 사용, 유료 서비스는 하지 않음.
- 비용/접근: GitHub 공개 저장소 표준 runner와 일회성 CI PostgreSQL 서비스만 사용. 사용자 PC/로컬 환경 접근 및 외부인 연락 없음.

- 최초 CI 검증 완료: [GitHub Actions run #50586223058](https://github.com/useformotor10/real-estate-office/actions/runs/50586223058)에서 `database-rls`와 `build` 두 job 모두 success. PostgreSQL bootstrap, base schema, RLS migration, RLS-01~13 각각 PASS 로그 및 production build 성공 확인.
- 검증 범위: GitHub Actions 임시 PostgreSQL 16의 SQL 권한/RLS 정책. 실제 Supabase 프로젝트, Auth 서버, PostgREST/API 설정 검증은 포함하지 않음.


## 2026-12-20 — RLS 정책 변조 감지(mutation probe) 추가
- 작업 시작 시 GitHub main: \`2c6420d870a9d29d8e647700339e2c498c02cec0\`. AGENTS.md, 대화 운영 규칙, 무료 전용 전략, 기존 RLS 테스트/CI, 상황판, 이슈 #1/#2 재확인.
- 추가: \`supabase/tests/rls_mutation_probe.sql\`. 기존 합성 fixture를 재사용해 테스트 transaction 안에서만 \`public.listings\` SELECT 정책을 임시 완화하고 B-owner가 A 사무소 매물을 조회하는지 검사. 노출은 고유 marker \`MUTATION_PROBE_EXPECTED_FAILURE\`로 식별하며, 노출되지 않으면 \`MUTATION_PROBE_NOT_DETECTED\`로 실패.
- 변경: \`.github/workflows/ci.yml\`. 13개 정상 테스트 뒤 mutation probe 실행. psql exit code 0과 예상 실패/rollback/완료 marker를 모두 요구해 임의 SQL 오류를 mutation 탐지 성공으로 오인하지 않음.
- 변경: RLS 테스트 계획, STATUS, WORKLOG, public 상황판. migration은 수정하지 않음.
- 테스트 트랜잭션을 명시적으로 ROLLBACK하고 pg_policies에서 임시 정책이 제거됐는지 검증.
- 사용자 PC/로컬 환경, 실데이터, 실제 Supabase 프로젝트, 외부인 연락, 유료 서비스 사용 없음.
- 신규 mutation probe CI 실제 결과는 구현 반영 후 Actions에서 확인하여 추가 기록.

- 실제 실행 성공: [GitHub Actions run #50587269636](https://github.com/useformotor10/real-estate-office/actions/runs/50587269636), commit `80ca791877cfaeedcefaedb1d6a9340c6e2e650f`. `database-rls`와 `build` job 모두 success. `Run 13 RLS allow/deny scenarios`와 `Verify RLS tests detect weakened cross-office policy` step 모두 success.
- Mutation probe 성공 판정은 단순 비정상 종료가 아니라 psql exit code 0 + `MUTATION_PROBE_EXPECTED_FAILURE:` + `MUTATION_PROBE_ROLLBACK_CONFIRMED` + `MUTATION_PROBE_PASS` 세 marker가 모두 존재하는 경우에만 성립한다. Actions step success로 이 조건들이 실제 실행에서 충족됨을 확인.
- 정책 완화는 transaction 내에서만 수행됐고 rollback 후 `pg_policies`에 임시 정책이 남지 않는지 검사하도록 구성. RLS migration 파일은 변경하지 않음.


## 2026-12-20 — 매물 CRUD·검색·필터 앱 로직 자동 테스트
- 시작 시 최신 GitHub main `e7c9679f65a2105c96cd1f684d112fc3ae1131e2` 및 AGENTS.md, CONVERSATION-PROTOCOL.md, STATUS.md, WORKLOG.md, FREE-ONLY-STRATEGY.md, CI, App.jsx, package.json, 열린 이슈 #1/#2 확인.
- `src/listings.js` 추가: 매물 등록/수정/상태 변경/삭제, 검색 및 상태 필터를 순수 도메인 함수로 분리. 입력값 정규화와 필수값/유형/거래유형/길이/ID 중복/존재 여부를 검증하고 기존 객체를 변경하지 않도록 구현.
- `tests/listings.test.js` 추가: Node 내장 `node:test` 기반 합성 fixture 21개 테스트. CRUD, 입력 검증, 검색 필드, 상태 필터, 조합 검색, 빈 결과, 불변성 검사 포함.
- `src/App.jsx` 수정: 목록에서 매물 수정/삭제 UI 제공, 삭제 확인, 저장 시 입력 오류 표시, 기존 상태 보존, 검색/필터를 공통 도메인 로직에 연결. 데이터 저장은 기존 localStorage 한정이며 서버 동기화는 아님.
- `src/style.css` 수정: 행별 수정/삭제 액션 및 폼 오류 스타일 추가.
- `package.json`에 `npm test` 스크립트 추가. `.github/workflows/ci.yml`의 build job에서 앱 테스트 실행 후 production build. 기존 PostgreSQL RLS 13개 테스트와 mutation probe는 별도 `database-rls` job에서 유지.
- 최종 구현 커밋: `cb517bcee65fc8873d1b9532fefb2c436eda9104`.
- 실제 검증 성공: [GitHub Actions run #50590323548](https://github.com/useformotor10/real-estate-office/actions/runs/50590323548) — `build`와 `database-rls` 모두 success. `App-level listing workflow tests`, `Production build`, PostgreSQL RLS 13개, RLS mutation probe 모두 success.
- 이 단계의 테스트는 앱 도메인 로직 테스트이며 실제 브라우저에서의 UI 자동 상호작용 테스트는 아직 미실시. localStorage 저장/복원 및 저장 실패 UI 테스트도 후속 이슈 #3으로 남김.
- 비용/접근: Node 내장 테스트만 사용, 신규 외부 테스트 의존성/유료 서비스 없음. 공개 저장소 표준 GitHub-hosted runner만 사용. 합성 데이터만 사용했고 사용자 PC/로컬 접근·외부 연락 없음.


## 2026-12-20 — Playwright 브라우저 E2E 및 localStorage 오류 검증
- 시작 시 GitHub main `739b10305cb9adbdc59905b1d8f6f670415ec29b`, AGENTS.md, CONVERSATION-PROTOCOL.md, STATUS.md, WORKLOG.md, FREE-ONLY-STRATEGY.md, DECISIONS.md, package/CI/App/test 코드와 열린 이슈 #1~#3 확인.
- 결정: 실제 배포 대신 production build를 GitHub Actions 임시 preview 서버로 실행하고, 공개 저장소 표준 `ubuntu-latest` runner에서 Playwright 1.66.0 + Chromium 한 종류만 설치/실행. 별도 유료 서비스나 상시 브라우저 인프라 없음.
- 추가: `playwright.config.js`, `tests/e2e/listings.spec.js`, `@playwright/test` 고정 버전 및 `npm run test:e2e`.
- E2E 1: 합성 매물 등록 → 수정 → 상태 변경 → localStorage 저장 → 새로고침 복원 → 검색/필터 조합 → 삭제 확인까지 실제 Chromium UI에서 수행.
- E2E 2: 공백만 있는 매물명 제출 시 앱 검증 오류가 표시되고 입력창이 유지되는지 확인.
- E2E 3: 테스트에서만 Storage.setItem을 quota 오류로 대체해 저장 실패 경고를 확인하고, 새로고침 후 미저장 매물이 복원되지 않는지 확인.
- 앱 개선: 저장 실패 시 어느 페이지에서도 확인할 수 있는 `role=alert` 경고 추가. 검색/상태 필터에 명시적 접근성 이름을 추가하고 매물 폼을 접근성 dialog로 표시.
- 외부 요청 차단: E2E는 로컬 preview 주소 이외의 모든 네트워크 요청을 abort하여 폰트/외부 API/분석 요청에 의존하지 않음.
- CI 통합: 기존 build job에 Chromium 설치 및 E2E step 추가. 기존 `database-rls` job은 분리 유지.
- 첫 실행 [Actions #50590827693](https://github.com/useformotor10/real-estate-office/actions/runs/50590827693)은 2/3 통과, 주 업무 흐름은 새로고침 후 앱이 기본 홈으로 돌아가는 UI 동작을 테스트가 고려하지 않아 검색 입력을 찾지 못해 실패. 실제 오류를 확인하고 새로고침 후 매물 관리 페이지로 다시 이동하도록 테스트를 보정.
- 수정 커밋 `1e1cd4cb5580935abbae2345cdb17da0f863a96f` 후 [Actions #50590982616](https://github.com/useformotor10/real-estate-office/actions/runs/50590982616)에서 `build`와 `database-rls` 모두 success. 브라우저 E2E 3/3 PASS, 기존 도메인 테스트 21개, production build, RLS 13개 및 mutation probe도 success.
- 미실시: 모바일 viewport의 UI 조작/접근성 테스트, 실제 Supabase Auth/PostgREST 통합, 실프로젝트 적용, 실제 서버 저장/다중 기기 동기화. 앱 데이터는 localStorage 한정.
- 비용/접근: `ubuntu-latest` 표준 GitHub-hosted runner만 사용. Public repo 표준 runner는 무료라는 GitHub 공식 정책 확인. Larger runner/유료 API/외부 서비스/사용자 PC/로컬 환경/외부인 연락/실고객 데이터 사용 없음.

- 최종 운영 문서/상황판 갱신 커밋 `64be110a0c96a0c83c9012e9c9cb0afd40933547`도 [GitHub Actions #50591121347](https://github.com/useformotor10/real-estate-office/actions/runs/50591121347)에서 `build` 및 `database-rls` 모두 success. 로그에서 브라우저 E2E 3/3 PASS 재확인.


## 2026-12-20 — 모바일 매물 UI·키보드 접근성 브라우저 검증
- 시작 시 최신 main 182a5c2a4d04d4ca5a3b9f3b612a6fd575c740b9 확인. AGENTS.md, docs/CONVERSATION-PROTOCOL.md, STATUS.md, WORKLOG.md, FREE-ONLY-STRATEGY.md, DECISIONS.md, package/CI/App/CSS/기존 E2E 및 열린 이슈 #1~#3 재검토.
- 앱 개선: 매물 목록 가로 스크롤 컨테이너에 role=region, 한국어 accessible name, tabIndex=0 적용. 키보드 포커스 표시를 위해 :focus-visible 스타일 추가.
- Playwright 모바일 E2E 1개 추가: Chromium 390×844 viewport에서 합성 매물 검색/조회, 가로 overflow와 End 키 스크롤, 상태 변경, 상태/수정/삭제 접근성 이름, Enter 키 수정/저장/삭제, 폼 Tab 키 이동 검증.
- CI는 기존 build job의 Chromium E2E 단계에서 새 테스트도 실행하므로 실패 시 job 실패. 기존 21개 도메인 테스트, 3개 E2E, PostgreSQL RLS 13개 및 mutation probe workflow 변경 없음.
- 비용/접근: Public repo ubuntu-latest 표준 runner와 기존 Chromium만 사용. Larger runner, 유료 서비스, 외부 호스트 요청, 사용자 PC/로컬 접근, 외부 연락, 실고객 데이터 사용 없음.
- 실제 Actions 결과는 최종 main commit 실행 후 아래에 기록.
- 한계: viewport 에뮬레이션 기반 자동 검증이며 실제 모바일 기기/스크린리더 인증은 하지 않음.


- 모바일 검증 디버깅 기록: 첫 실행 [#50591788540](https://github.com/useformotor10/real-estate-office/actions/runs/50591788540)과 후속 [#50591954197](https://github.com/useformotor10/real-estate-office/actions/runs/50591954197)에서 모바일 사이드바가 기본 상태로 화면 밖에 숨겨져 있는 점을 발견. 테스트가 실제 모바일 메뉴 버튼을 먼저 열도록 바꾸고, 메뉴 버튼에 한국어 accessible name, aria-expanded, aria-controls를 추가.
- 다음 실행 [#50592178922](https://github.com/useformotor10/real-estate-office/actions/runs/50592178922)에서 수정 후 제목이 기존 검색어와 일치하지 않아 목록에서 제외되는 테스트 조건 오류를 발견. 합성 수정 매물명에 검색어를 유지하도록 수정.
- 최종 모바일 기능 커밋 `178c009fc5f29e097091a7c3b972c1142814b0a5`의 [Actions #50592280642](https://github.com/useformotor10/real-estate-office/actions/runs/50592280642) 성공. build/database-rls 모두 success, 앱 도메인 테스트 21개, production build, Chromium E2E 4/4(모바일 포함), RLS 13개와 mutation probe 통과.
- 모바일 E2E 성공 로그: 매물 전체 흐름, 공백 입력 검증, localStorage 저장 실패 UX, 모바일 viewport 업무 흐름 각각 PASS. 모바일 테스트는 Chromium 390×844 viewport 시뮬레이션이며 실제 단말/스크린리더 검증은 아님.

## 2026-12-20 — 인증·직원 초대·공유 저장 보안 기반
- 시작 시 최신 main `2c6e1d671c52dfba306b7cc68ecb3f6c13481124` 확인. AGENTS.md, 대화 프로토콜, STATUS/WORKLOG/FREE-ONLY/DECISIONS, schema/RLS/CI 및 열린 이슈 #1/#2 재검토.
- Migration `supabase/migrations/20261220000200_office_invitations.sql`: `office_invitations` RLS, public office creation wrapper, invite/accept/revoke RPC. SECURITY DEFINER, 빈 search_path, schema-qualified references, authenticated-only EXECUTE. 초대 테이블 직접 쓰기 차단.
- verified Auth email 일치, 7일 만료, 1회 수락, 취소, 사무소 scope, owner/manager/agent 초대 권한을 서버 함수로 강제.
- CI Auth shim에 합성 email/email_confirmed_at 추가. `supabase/tests/office_invitation_ci_test.sql`에 사무소 생성 및 초대 권한·verified email·1회성·만료·취소·office isolation·직접 쓰기 차단·anon 차단 시나리오 13개 추가.
- `supabase/tests/AUTH-AND-SHARED-DATA-DESIGN.md`와 RLS 테스트 계획 추가. CI는 기존 도메인 21개, Chromium E2E 4개, RLS 13개, mutation probe를 보존.
- 미구현/미검증: 실제 Supabase 프로젝트, Auth/PostgREST/JWT, 브라우저 로그인/세션, 초대 이메일 전송, 매물 서버 저장/다중 기기 동기화. 실제 고객 데이터는 계속 금지.
- 비용/접근: 임시 PostgreSQL 16 + 공개 `ubuntu-latest` runner만 사용. 유료 API/서비스/runner/Larger runner 없음. 사용자 PC/로컬 접근·외부인 연락 없음.
- 최종 Actions 결과는 최신 main 커밋에서 확인 후 기록.

- 최종 문서 포함 main 커밋 `44b8cef2b0de4cdab2ba0d481818b9cd0f50191f`의 [GitHub Actions #50593450668](https://github.com/useformotor10/real-estate-office/actions/runs/50593450668) 최종 success 확인. 두 job 모두 success. build: 기존 도메인 테스트 21개, production build, Chromium E2E 4/4. database-rls: 기존 RLS 13개, 신규 INV-01~INV-13 13개, mutation probe 예상 노출/rollback/pass marker 확인.


## 2026-12-20 — 브라우저 인증·사무소·직원 초대 mock 흐름
- 작업 시작 시 main 0ac31401b13b06da90ba866f2af408de5db7820d 재확인. 운영 규칙, 상태/작업/무료 전략/결정 문서, 기존 Auth/RLS 설계, App/스타일/Playwright/CI, 열린 이슈 #1~#3 재확인.
- 브랜치 feature/mock-auth-office-invites 및 PR #4 생성.
- src/auth.js: 메모리 전용 Auth 어댑터. 합성 계정 로그인/로그아웃, 사무소 멤버십/선택, 직원/초대 목록, 역할 기반 초대 생성/수락/취소 및 이메일 일치/1회 수락 검사.
- src/AuthWorkspace.jsx: 직원 및 권한 화면에 로그인/로그아웃, 사무소 선택, 직원 목록, 초대 생성/수락/취소 UI 연결. mock 전용임을 명시하고 실제 계정 사용 금지 안내.
- tests/auth.test.js: 세션, 사무소 접근, owner/manager/agent 권한, 이메일 일치 및 초대 수락 시나리오.
- tests/e2e/auth.spec.js: Chromium에서 로그인/로그아웃, 직원 초대/취소, 역할별 UI 제한, 사무소별 목록 격리 확인. 기존 E2E 외부 호스트 차단 규칙 유지.
- 테스트/문서/상황판/이슈 업데이트 및 CI 결과는 PR 검증 후 최종 기록한다.
- 제한: 실제 Supabase Auth/JWT/PostgREST/RPC, 자동 이메일, 서버 저장, cross-device sync는 미구현. 실제 Supabase 프로젝트 생성/연결 없음.


## 2026-12-20 — mock Auth UI CI 통과 및 main 반영
- PR #4에서 첫 실행의 이메일 정규식 escape 오류, 다음 실행의 초대 역할 select 접근성 이름 오류를 CI 로그로 확인하고 수정했다. 실패 원인을 수정한 뒤 재실행했다.
- 최종 PR 검증: [Actions #50596627073](https://github.com/useformotor10/real-estate-office/actions/runs/50596627073) — build/database-rls 모두 success.
- build: Node 테스트 25/25, Vite production build success, Playwright Chromium E2E 8/8 success.
- database-rls: 기존 RLS 13/13, 초대/권한 RPC INV-01~INV-13 13/13, mutation probe 예상 노출 탐지 및 rollback success.
- E2E에는 owner 초대 생성/취소, manager agent 전용 권한, agent 초대 관리 UI 제한, 멤버십 없는 사무소 접근 제한, 초대 대상 합성 계정의 이메일 일치 수락 시나리오가 포함된다.
- PR #4 squash merge 완료. main merge commit: `533b9ee7e00622f44b651f83e568f97b27abe23`.
- 사용자 비용 $0, 공개 저장소 표준 runner, 합성 데이터, 외부 호스트 차단 유지. 실제 Supabase 프로젝트/Auth/PostgREST/이메일 발송/서버 매물 CRUD는 미연결.
- main push 후속 Actions 실행 및 최종 main SHA는 확인 후 별도 기록한다.


- main merge commit `533b9ee7e00622f44b651f83e568f97b27abe23`의 Actions #50596735742 이후 문서/상황판 갱신을 포함한 main commit `afba4fd257c7963fbbe7edc686f816cfd8988aed`도 [Actions #50596799428](https://github.com/useformotor10/real-estate-office/actions/runs/50596799428)에서 build/database-rls 모두 success. main push 최종 검증 완료.


## 2026-12-20 — 앱 전체 mock 인증 보호 및 복수 사무소 데이터 격리
- 작업 시작 main `65d1aad21e942fa27d7ff5124087f6de2c50854e` 재확인. AGENTS.md, CONVERSATION-PROTOCOL.md, STATUS.md, WORKLOG.md, FREE-ONLY-STRATEGY.md, DECISIONS.md, AGENT-WORKFLOW.md, 기존 Auth/RLS/초대 설계, React 화면/Playwright/CI 및 열린 이슈 #1~#3 재확인.
- PR #5 브랜치 `feature/app-auth-office-isolation`에서 작업. 미인증 상태에선 업무 React 셸 전체 대신 로그인 UI만 렌더링. 업무 홈·매물·고객·상담/문자·지도·광고·직원/권한 전체에 공통 세션 gate 적용.
- 로그아웃/15분 세션 만료 시 메모리 session/context/office 목록 제거 및 로그인으로 복귀. 잘못된 합성 계정/비밀번호 거부. 세션 만료는 UI 수동 테스트 버튼과 provider API로 테스트 가능.
- `multi-office@example.test` 합성 계정에 해운대 agent, 수영 manager membership 추가. office 선택에 따라 역할 및 매물 fixture가 바뀌는지 검증.
- `src/repositories/listingRepository.js`: 사무소별 namespace `real-office:listings:v1:<officeId>`, 사무소별 seed fixture, 비동기 list/save 계약. office ID 미등록 시 거부.
- `src/providers/contracts.js`: Auth provider 및 listing repository method contract 검증. UI는 concrete mock 또는 vendor SDK를 직접 호출하지 않고 주입된 provider/repository에 의존.
- Node tests 추가: invalid credentials, session expiry, no-session denial, multi-office membership/role switching, repository isolation, provider contract.
- Chromium E2E 추가: unauthenticated route gate, invalid account/password, logout lockout, manager/agent authorization, multi-office listing switch, session expiry, invitation acceptance. 기존 매물 E2E는 로그인 이후 수행하고 사무소별 storage key로 업데이트.
- 모든 테스트 외부 호스트 차단 유지. 실제 Supabase 프로젝트/Auth/JWT/PostgREST/RPC/메일/API 연결 및 실고객 데이터 없음. GitHub Actions 공개 ubuntu-latest 표준 runner만 사용.
- PR: https://github.com/useformotor10/real-estate-office/pull/5. Actions #50600972016 결과는 진행 중으로, 최종 검증 후 추가 기록.

## 2026-12-20 — PR #5 최종 자동 검증 성공 및 회귀 수정
- 첫 PR 실행 #50600972016: Node 30/30, Vite build, PostgreSQL RLS/초대 RPC/mutation probe는 success. E2E에서 global logout 버튼 중복 locator, 사용자 이름 고정 표시, reload 후 mock session 소멸에 대한 재로그인 누락을 발견해 UI/테스트를 수정.
- 다음 실행 #50601229243: Node 31/31, build, DB/RLS는 success. E2E에서 office select option 노드는 브라우저 접근성상 visible 요소가 아니므로 선택 값 assertion으로 교체. 또한 아직 사무소 membership이 없는 초대 대상 계정은 기존 getContext()가 실패해 초대 수락 화면에 진입하지 못하는 문제를 발견.
- 제품 수정: membership이 없는 verified 합성 계정도 로그인한 뒤 업무 앱은 계속 차단된 상태에서 초대 ID 수락 화면만 접근하도록 onboarding 경로 추가. 초대 수락 후에만 사무소 context 및 업무 앱을 제공.
- 최종 검증 [Actions #50601434288](https://github.com/useformotor10/real-estate-office/actions/runs/50601434288), commit `7025a9e2df7eea991cd02757b8036a40e0fed1e5`: build/database-rls 모두 success.
- 최종 결과: Node 31/31, Chromium E2E 11/11, PostgreSQL RLS 13/13, invitation/authorization RPC 13/13, mutation probe/rollback PASS.
- E2E는 미인증 차단, invalid account/password, logout, session expiry, manager/agent UI 권한, multi-office membership/role/listing data switch, invite-only onboarding 및 verified synthetic invitation acceptance, 기존 매물 CRUD/storage/mobile 흐름 포함.
- PR #5는 main 반영 전. 실제 Supabase 프로젝트/Auth/JWT/PostgREST/이메일/서버 CRUD/다중 기기 동기화는 미연결. 비용 $0, 합성 데이터, public ubuntu-latest standard runners only, 외부 네트워크 차단 유지.


## 2026-12-20 — PR #5 main 병합 및 merge commit CI 성공
- PR #5 squash merge 완료. main merge commit: `001ca47af31be798fc57152052e71e032d1c0c3b`.
- main push [Actions #50601687436](https://github.com/useformotor10/real-estate-office/actions/runs/50601687436) 완료: build/database-rls 모두 success.
- main CI에서도 Node 31/31, Vite production build, Chromium E2E 11/11, PostgreSQL RLS 13/13, 초대/권한 RPC 13/13, mutation probe/rollback 확인.
- 이슈 #1은 실제 Supabase Auth/RPC, 서버 매물 CRUD, 다중 기기 동기화가 남아 open 유지. 비용/데이터/외부 연락 제약 유지.


## 2026-12-20 — mock RPC adapter 및 매물 CRUD 신뢰성 검증
- 작업 시작 시 최신 main `f491d161e03d57882ce249e30cc133c2c3825573`와 Public 저장소 상태 확인. AGENTS.md, CONVERSATION-PROTOCOL.md, STATUS/WORKLOG/FREE-ONLY-STRATEGY/DECISIONS, 이슈 #1~#3, Auth/repository 계약, App, 기존 Node/Chromium 테스트, CI 재확인.
- 작업 브랜치: `feature/mock-rpc-listing-crud`.
- `src/repositories/mockListingRpc.js` 추가: mock procedure dispatcher, 사무소별 합성 seed/state, list/create/update/delete, version token, idempotency cache, delay/failure injection, storage error propagation.
- `src/repositories/listingRepository.js`와 `src/providers/contracts.js`를 비동기 CRUD 계약으로 정리. UI는 저장 adapter를 통해서만 변경 요청.
- `src/App.jsx`: 매물 CRUD/status를 async repository로 전환. 이전 사무소에서 시작된 비동기 mutation 응답은 최신 active office와 일치하지 않으면 UI에 적용하지 않음.
- Node 합성 테스트 `tests/repositories.test.js`: 생성·수정·삭제, duplicate request, duplicate ID, optimistic concurrency conflict, fail/retry, quota/storage failure, latency, multi-office scope, stale response isolation, concurrent office mutations.
- Chromium E2E `tests/e2e/mock-rpc.spec.js`: RPC-backed UI CRUD 및 office switch. 기존 storage failure E2E는 일회 실패 후 재시도 및 reload 복원 시나리오로 개선.
- 기존 RLS migration, RLS test 13개, invitation RPC test 13개, mutation probe 파일/로직은 수정하지 않음. CI workflow의 runner는 계속 공개 `ubuntu-latest` 표준 runner.
- 제한: mock RPC는 localStorage 기반 simulator이며 실제 RPC endpoint나 서버 보안이 아니다. 실제 Supabase project/Auth/JWT/PostgREST/외부 API는 미연결. 실제 고객 데이터 없음.
- PR/Actions 및 main 검증 결과는 확인 후 추가 기록.

- PR #6 브랜치 콘텐츠 API push를 통해 CI 실행을 트리거하고, 결과를 확인한 뒤 최종 기록한다.


## 2026-12-20 — PR #6 초기 main CI 회귀 수정
- PR #6 main Actions #50602716017에서 Node 42개 중 3개 실패 확인. 신규 mock RPC CRUD 테스트 11개는 통과했고, 기존 repository contract 테스트 2개가 폐기된 list/save API를 호출했으며 provider contract 테스트 1개가 이전 mode 문자열을 기대했다.
- 기존 테스트를 새 list/create/update/remove contract로 이관하고 mode assertion을 mock-rpc로 정합화.
- 브라우저 저장 검증은 배열 저장 포맷에서 mock RPC envelope(items/revision)으로 변경된 점을 반영. office seed는 읽기만으로 localStorage에 강제 저장하지 않으므로 E2E는 사무소 전환 후 UI 결과를 직접 검증하도록 조정.
- 후속 main Actions 재실행으로 Node/Chromium/기존 RLS·초대 RPC·mutation probe를 다시 검증한다.


## 2026-12-20 — UI의 구형 저장 경로 제거 및 RPC CRUD 연결
- PR #6 main Actions #50602716017에서 Node 42개 중 39개 통과, 3개 실패를 확인. 이후 PR #7 main Actions #50602839417에서 Node/production build/database-rls는 통과했으나 Chromium 13개 중 3개 실패를 확인했다.
- 실패 원인: App.jsx가 여전히 이전 동기 domain/local state + repository.save effect를 사용하고 있어 새 mock RPC repository의 create/update/remove procedure가 UI에서 호출되지 않았다. 이에 따라 저장 envelope 검증과 실패 재시도 E2E가 예상한 실제 저장 동작을 보지 못했다.
- App.jsx를 async repository.create/update/remove 경로로 교체. 저장 성공 결과만 UI 상태에 반영하고, 저장 실패 시 폼 오류를 유지해 재시도 가능하게 함. update/delete는 item.version을 expectedVersion으로 전달한다.
- 사무소 전환 중 이전 요청이 완료되는 경우를 방지하기 위해 active office ref를 확인한 뒤에만 UI 상태를 갱신한다. 이전 office의 late mutation response는 버린다.
- 다음 PR에서 Chromium 전체 13개 회귀와 Node/RLS/초대 RPC/mutation probe를 다시 실행하고 결과를 기록한다.


## 2026-12-20 — 매물 상태 변경 RPC 회귀 수정
- PR #8 main Actions #50603013253에서 Node 42개와 production build 통과, Chromium 13개 중 11개 통과를 확인. 남은 2개는 매물 상태 변경 후 mock RPC 저장 값이 기존 상태로 남는 회귀였다.
- 원인: 기존 domain updateListing은 editable fields만 정규화하므로 RPC adapter가 status patch를 updateListing에만 전달하면 상태 필드가 적용되지 않았다.
- mock RPC update procedure에서 status patch를 별도 changeListingStatus 검증/적용하도록 수정하고 version 증가를 유지. Node CRUD 테스트에 상태 변경 및 version 증가 assertion을 추가.
- 최종 main Actions에서 기존 13개 E2E 전체, Node, RLS, 초대 RPC, mutation probe 재검증.


## 2026-12-20 — mock RPC CRUD 최종 main 검증 완료
- PR #6 mock RPC adapter, PR #7 legacy test 계약 이관, PR #8 UI async CRUD 연결, PR #9 status patch 수정 모두 squash merge 완료.
- 최종 코드 main commit: `a16e4f2808db2ba6eca062dd9cb4865f5aab36ee`.
- 최종 code main Actions [#50603164821](https://github.com/useformotor10/real-estate-office/actions/runs/50603164821): build/database-rls 모두 success.
- Node: 42/42 PASS. Chromium E2E: 13/13 PASS. Vite production build PASS.
- PostgreSQL 16: RLS 13/13, invitation/authorization RPC 13/13, mutation probe의 cross-office 노출 탐지 + rollback PASS.
- 최종 검증 과정에서 발견한 회귀를 모두 수정: 기존 save contract 테스트를 CRUD contract로 갱신, App UI를 async RPC repository에 연결, status patch가 updateListing의 editable-field 정규화에서 누락되지 않도록 changeListingStatus를 별도 적용.
- UI 저장은 서버 응답(mock procedure 결과) 성공 후에만 확정. 실패 시 폼 오류가 남고 재시도 가능. office switch 후 이전 office 요청의 늦은 응답은 active office ref로 차단.
- 기존 RLS migration, RLS SQL 13개, invitation RPC SQL 13개, mutation probe SQL 변경 없음.
- 다음 문서/status PR은 이번 최종 검증 사실과 실제 서버 미연결 경계를 반영한다.


## 2026-12-20 — SQL contract parity 및 server adapter readiness (PR #11)
- 작업 시작 시 최신 main `a0dda120477e984196dce58c3c2e63d1848be611`, AGENTS.md, CONVERSATION-PROTOCOL.md, STATUS/WORKLOG/FREE-ONLY-STRATEGY/DECISIONS, 이슈 #1~#3 및 관련 SQL/Auth/repository/CI 파일을 재확인.
- PR #11에 `src/repositories/sqlContract.js` 추가: SQL row encode/decode, UI↔DB status/deal 매핑, Auth RPC signature descriptors, RLS 권한 matrix, server readiness blockers.
- mock RPC에 실제 synthetic office membership/role 검증 추가. agent는 본인 assignedUserId 매물만 create/update, delete 불가. owner/manager는 office scope CRUD. UI는 같은 role matrix를 표시하고 principal을 요청별 고정 전달.
- 저장 retry 시 같은 payload면 같은 idempotency key 유지. 동일 key의 payload 변경은 거부. commit 이후 응답 유실 시 retry를 테스트하고, adapter 인스턴스가 재시작되면 idempotency cache가 사라지는 한계도 테스트로 고정.
- SQL codec는 UI ID를 listing_code로, DB PK를 UUID로 분리. deal/status mapping 및 assigned_user_id/created_by UUID 필수. UI 미지원 draft/closed 상태는 조용히 변환하지 않고 거부.
- `supabase/tests/adapter_contract_ci_test.sql`를 추가하고 CI에서 기존 RLS/초대 테스트 후 실행. listing columns, grants, RLS policy names, status check, invitation table RLS, Auth RPC signatures/grants, listing RPC 미존재 여부를 read-only 검사.
- 기존 RLS migration, RLS SQL 13개, office invitation SQL 13개, mutation probe는 변경하지 않음.
- PR #11 초기 실행 #50605786629에서 기존 legacy repository fixture가 principal 없이 두 사무소를 읽어 Node 54/55로 실패. fixture를 명시적 합성 office principal로 변경한 후 수정 실행.
- PR #11 최종 head `e8da50bfb70a5729f7a6ba252f881d7d6f2e4672`, Actions [#50605879461](https://github.com/useformotor10/real-estate-office/actions/runs/50605879461): build/database-rls 모두 success.
- Node 55/55, Chromium 14/14, Vite build PASS. PostgreSQL RLS 13/13, invitation/authorization RPC 13/13, adapter contract PASS, mutation probe/rollback PASS.
- 실제 서버 adapter는 아직 미구현. SQL에는 durable idempotency table/key constraint와 listing_code unique가 없고, updated_at trigger만 있어 integer version token과 다르다. display name→assigned_user_id UUID 매핑, Auth provider createOffice/result shape gap, verified JWT/auth.uid() 연동도 남아 있음.
- 실제 Supabase/JWT/PostgREST/외부 API/실고객 데이터 미사용. 공개 ubuntu-latest 표준 runner만 사용. $0, 로컬 접근 금지, 외부 연락 금지 유지.
- PR #11 squash merge 완료. 최종 main commit `0d516a30444671d24ca7641a1843bb7c17aabafc`의 [Actions #50606294871](https://github.com/useformotor10/real-estate-office/actions/runs/50606294871)에서 build/database-rls 모두 success.
- 최종 main push 로그: Node 55/55, Chromium E2E 14/14, Vite production build PASS, PostgreSQL RLS 13/13, invitation/authorization RPC 13/13, adapter SQL contract PASS, mutation probe/rollback PASS.
- PR #11 squash merge 결과 및 issue #1 업데이트 완료. 이슈 #1은 실제 서버 adapter blockers가 남아 open 유지.


## 2026-12-20 — SQL migration prerequisites 및 동시성 설계 (PR 진행 중)
- 작업 시작 시 최신 main d44c60f7b5f60aa32fcb47e383c7e80f10a65933 확인. AGENTS.md, CONVERSATION-PROTOCOL.md, STATUS, WORKLOG, FREE-ONLY-STRATEGY, DECISIONS, issue #1~#3 및 schema/RLS/invitation/adapter contract/CI를 재검토.
- supabase/migrations/20261220000300_server_adapter_prerequisites.sql 추가.
  - 기존 listing_code의 NULL/공백/사무소 내 중복을 deterministic legacy code로 보정하고 NOT NULL 및 UNIQUE(office_id, listing_code) 적용.
  - version bigint 및 UPDATE trigger로 매 수정 시 version +1. PostgREST adapter는 id=... AND version=expectedVersion 조건부 쓰기와 0-row conflict 처리가 필요.
  - private.listing_request_deduplication에 office+actor+request UUID unique key, operation, SHA-256 payload hash, pending/completed 및 JSON result 저장. 직접 client grants 없음.
  - office_member_profiles는 display label을 membership UUID와 연결하며 사무소 내 normalized label unique. RLS read scope와 본인 display name RPC 적용.
- server_adapter_migration_ci_test.sql는 backfill, null/duplicate 제약, office-scoped code, version increment/stale update, idempotency key collision/hash mismatch non-overwrite, private grants, profile UUID resolution/duplicate label/RLS를 검증하도록 작성.
- server_adapter_concurrency_ci.sh는 임시 PostgreSQL에서 두 psql 세션을 실제 겹쳐 실행하여 첫 writer commit 후 stale writer가 0 rows를 갱신하는지 검사.
- src/providers/contracts.js, src/auth.js, tests/auth.test.js에 createOffice method 및 mock office creation을 반영. src/repositories/sqlContract.js에 SQL RPC scalar result normalizer 추가하고 tests/server-contract.test.js 확장.
- .github/workflows/ci.yml에 신규 migration 및 CAS test를 추가. 기존 RLS-13, invitation-13, mutation probe 단계는 그대로 유지.
- PR CI [Actions #50615060475](https://github.com/useformotor10/real-estate-office/actions/runs/50615060475) 성공: Node 57/57, Chromium 14/14, Vite build PASS. PostgreSQL RLS 13/13, invitation RPC 13/13, migration assertions 6/6, concurrent CAS PASS, mutation probe/rollback PASS.
- 초기 PR 실행 #50614961452는 legacy seed 추가 전 코드로 backfill assertion이 실패했다. CI에 합성 중복/blank legacy seed를 추가하고 PR #13을 재검증해 #50615060475에서 전체 통과. 실패를 숨기지 않고 재현/수정했다.
- PR #13 squash merge 완료, code main merge commit 90316730af031dafbc247dff50563743fae6b7ab.
- PR #14 squash merge 후 latest main SHA a6418100a4ff50946e8f117a3211347240b11e08. 최종 main Actions #50615581549 build/database-rls 모두 success.
- 최종 main 로그: Node 57/57, Chromium 14/14, Vite build PASS, RLS 13/13, invitation RPC 13/13, migration assertions 6/6, concurrent CAS, mutation probe/rollback PASS.
- 경계: durable ledger schema는 준비하지만, listing mutation과 ledger 기록을 동일 transaction으로 수행하는 실제 RPC wrapper는 아직 구현하지 않았다. 따라서 완전한 server idempotency 또는 실제 adapter 준비 완료로 표현하지 않는다.
- 실제 Supabase project/Auth JWT/PostgREST/외부 API는 연결하지 않음. 공개 ubuntu-latest standard runner + ephemeral PostgreSQL, 합성 데이터, $0 정책 유지.


## 2026-12-20 — 원자적 매물 idempotency RPC 구현 및 검증 (PR #16)
- 작업 시작 시 main `111a7a5e9b0b68f5c63e18af7de1f8512e2e79da`를 재확인하고 AGENTS.md, CONVERSATION-PROTOCOL.md, STATUS, WORKLOG, FREE-ONLY-STRATEGY, DECISIONS, 이슈 #1~#3 및 RLS/초대/사전 migration/CI 코드를 다시 읽었다.
- `supabase/migrations/20261220000400_atomic_listing_idempotency_rpc.sql` 추가.
  - public authenticated-only SECURITY DEFINER RPC 3개: create_listing_idempotent, update_listing_idempotent, delete_listing_idempotent.
  - `auth.uid()` 기반 actor identity 및 office_members membership/role 검사. membership row를 FOR SHARE로 잠가 권한 변경 race 방지.
  - private helper는 empty search_path + row_security=off, private hash/helper/ledger 직접 execute/read/write 권한 없음.
  - request key scope는 (office_id, actor_user_id, request_key), payload는 operation/office/request를 포함한 canonical JSONB SHA-256 hash.
  - unique conflict를 이용해 동일 키 동시 요청을 직렬화. 완료 ledger는 원본 JSONB 응답 반환, payload hash 불일치는 SQLSTATE 22023.
  - listing mutation과 ledger completion을 한 function transaction에 포함. mutation 실패 시 pending ledger도 rollback.
  - update/delete는 office-scoped listing row FOR UPDATE + expected version 검사. agent는 self-assigned create/update only, reassign/delete 금지. replay 시 agent의 현재 assignment도 재검증.
  - authenticated direct INSERT/UPDATE/DELETE on public.listings 권한 revoke, SELECT는 RLS 유지해 wrapper 우회 방지.
- `supabase/tests/atomic_listing_rpc_ci_test.sql` 신규 12 assertions: create replay, payload mismatch, rollback/no ledger + same-key retry, CAS conflict, agent assignment/peer/update/delete restrictions, stale agent replay denial, manager update/delete replay, cross-office and unauthenticated denial, completed ledger.
- `supabase/tests/server_adapter_idempotency_concurrency_ci.sh` 신규: test-only BEFORE INSERT delay trigger와 pg_stat_activity barrier로 두 psql session이 실제 겹치게 하고 동일 응답/매물 1개/완료 ledger 1개 확인.
- `.github/workflows/ci.yml`에서 migration 004 적용 및 atomic RPC/동시 idempotency 테스트 추가. 기존 RLS 13, invitation RPC 13, legacy migration/CAS, mutation probe 순서는 유지.
- `src/repositories/sqlContract.js`에 atomic mutation RPC names/atomicity/readiness를 기록. 이는 SQL contract/readiness이며 실제 Supabase provider나 browser transport 구현을 의미하지 않는다.
- 초기 CI에서 Node contract 테스트의 동적 regex escaping 오류, PL/pgSQL response variable ambiguity, rollback assertion 순서, peer fixture 대상, shell heredoc dollar quote 확장 오류를 발견했다. 각 원인을 고쳐 재실행했으며 실패한 실행을 성공으로 집계하지 않았다.
- 최종 PR Actions [#50620436378](https://github.com/useformotor10/real-estate-office/actions/runs/50620436378): build/database-rls 모두 success. Node 58/58, Chromium 14/14, Vite production build PASS, RLS 13/13, invitation RPC 13/13, migration 6/6, atomic RPC 12 assertions PASS, same-key concurrent two-session PASS, version CAS PASS, mutation probe/rollback PASS.
- PR #16 squash merge 완료. Merge commit `4dbcf1d44a375555b311df374123583f1e8b3f6f`. 최신 main push Actions #50620581519는 docs PR 반영 후 최종 재확인한다.
- 남은 위험/차단: 실제 Supabase Auth/JWT/auth.uid() transport, provider/PostgREST adapter, end-to-end app repository integration은 미구현. Ledger retention/cleanup policy도 미정이며 무기한 보존 시 테이블 증가 위험이 있다.
- 실제 Supabase project/JWT/PostgREST/external API 연결 없음. 합성 data, $0, public ubuntu-latest standard runner only. no Larger runner, local/user PC access, or external contact.


## 2026-12-21 — Atomic listing RPC adapter contract (PR #19)
- 작업 시작 전 main/PR #19/SQL migration/CI workflow/STATUS/WORKLOG 및 이슈 #1을 재확인.
- `src/repositories/atomicListingRpcContract.js` 추가: create/update/delete procedure 이름과 named args 직렬화, UI status/deal→SQL 값 매핑, office/request/listing UUID 및 expectedVersion 검증, client actor/created_by 미전달, operation별 JSONB result decoder.
- `tests/server-contract.test.js`에 RPC signature/argument, actor identity 경계, invalid key/version/field/status, result operation/deletion shape 테스트 추가.
- PR #19 Actions [#50627697169](https://github.com/useformotor10/real-estate-office/actions/runs/50627697169): build와 database-rls 모두 success. database-rls에서 RLS, invitation RPC, adapter SQL contract, legacy migration, atomic RPC authorization/idempotency/rollback, concurrent same-key serialization, CAS, mutation probe 단계 모두 success. build에서 npm test, production build, Chromium E2E 단계 모두 success.
- PR #19 squash merge 완료. main merge commit `df81975476b15c0c623a936f5c3ce97bdd7ae700`.
- 검증 한계: 위 Actions는 PR head SHA `791b2c83ebbdef5e44b88281a7eab332cd7e5c00`의 성공 결과. merge 후 main push run은 현재 조회되지 않아 main push CI 성공으로 별도 주장하지 않는다.
- 실제 Supabase project/Auth/JWT/PostgREST/provider transport 및 실고객 데이터는 사용하지 않음. $0, 합성 fixture, 공개 ubuntu-latest 표준 runner 정책 유지.
- 후속: serializer를 listing repository adapter orchestration과 연결하는 순수 계약 계층(요청 키 안정성, payload hash 충돌 경계, network failure retry semantics, server row→domain decode)을 합성 fixture로 추가. 이후 ledger retention policy 설계. 실제 provider 연결은 사용자 승인 전 금지.


## 2026-12-21 — Atomic SQL RPC Repository adapter orchestration (PR #20/#21)
- PR #19 serializer 이후 기존 listing repository method contract와 SQL RPC 간 vendor-neutral orchestration 구현.
- `src/repositories/atomicListingRpcRepository.js`: injected RPC client + office-scoped row reader 기반 list/create/update/remove. Supabase SDK import/네트워크 세션 구현은 없음.
- UI public listing_code를 raw SQL row의 DB UUID로 resolve하고 expectedVersion을 RPC에 전달. SQL decoder가 listing_code, serverId, status/deal, assignee, version을 UI domain model로 복원.
- 담당자 표시명→membership UUID resolver를 주입하도록 하고, 알 수 없는 담당자 이름은 mutation 전에 거부. principal/role은 client args로 전달하지 않음.
- 기존 UI의 opaque idempotency key를 office-scoped SHA-256 deterministic UUIDv8로 정규화. response loss 후 동일 key 재시도에서 같은 server request key가 유지되는 합성 시나리오 검증.
- cross-office query/RPC response 차단 테스트 추가. SQL RPC 결과를 읽은 뒤 UI repository contract가 기대하는 listing 배열을 반환.
- PR #20 초기 CI #50709738555 success(Node 64/64, Chromium 14/14, DB/RLS/atomic RPC 모두 pass). assignee resolver safety check 보완 후 PR #21 head CI [#50709857865](https://github.com/useformotor10/real-estate-office/actions/runs/50709857865) 재검증 success: Node 64/64, Chromium 14/14, Vite build, PostgreSQL RLS/invitation/atomic RPC/rollback/concurrency/CAS/mutation probe pass.
- PR #21 squash merge 완료. main merge commit `c33affbc50bd557c6d151ff7556c92b48dab5e5f`. PR #20은 중복 검증 PR로 닫았고 merge하지 않음.
- main push Actions [#50709962617](https://github.com/useformotor10/real-estate-office/actions/runs/50709962617) 최종 success: Node 64/64, Chromium E2E 14/14, Vite production build, PostgreSQL RLS/invitation/atomic RPC/rollback/concurrency/CAS/mutation probe 모두 통과.
- 실제 Supabase/JWT/PostgREST/provider/실고객 데이터 미사용. $0, 합성 fixture, 공개 standard runner만 사용.


## 2026-12-24 — Mock/Atomic Repository shared contract parity (PR #22)
- 시작 전 최신 main `22c3086ceaaffec4c6d266c5a55df3515df6df00`, AGENTS.md, CONVERSATION-PROTOCOL.md, STATUS/WORKLOG, repository implementations, existing tests, open P1 issue #1을 확인.
- `tests/repository-parity.test.js` 추가. 동일 시나리오 함수가 mock-rpc 및 atomic-sql-rpc 구현에 동일 적용되도록 작성.
- 검증: list/create/update/remove collection 계약, 동일 create key replay의 단일 row 보장, payload mismatch idempotency 충돌, 동일 update replay의 version 중복 증가 방지, stale version conflict, delete 후 list에서 제거.
- Atomic RPC fixture는 serializer/response/ledger orchestration의 synthetic contract simulator로 한정. 실제 PostgreSQL/RLS/atomic mutation 동작은 별도 database-rls job에서 계속 검증.
- PR #22: https://github.com/useformotor10/real-estate-office/pull/22. squash merge commit `1c3aed1c0a7a0f475933b0d03db4e7f9eff637e1`.
- PR Actions [#51547794645](https://github.com/useformotor10/real-estate-office/actions/runs/51547794645): build/database-rls success. Node 66/66, Vite production build, Chromium E2E 14/14, PostgreSQL RLS 13, invitation/authorization RPC 13, migration assertions, atomic RPC authorization/idempotency/rollback, concurrent same-key serialization, CAS, mutation probe all success.
- 제한: PR CI는 실제 Supabase Auth/JWT/PostgREST/provider transport나 실제 project를 검증하지 않음. 임시 PostgreSQL 16 + synthetic Auth shim, 합성 데이터만 사용.
- docs/STATUS.md, docs/WORKLOG.md, public/status.html, Issue #1에 결과 반영.
- 후속: idempotency ledger retention/cleanup policy 및 중복 방지 보장기간을 설계·테스트. 실제 provider 연결은 명시적 승인 전 금지.


## 2026-12-25 — 대화창 버튼·GitHub 기록 누락 감사
- 사용자 지적에 따라 이전 프로젝트 대화 맥락과 최신 main을 대조했다.
- 과거 사용자 요구 확인: 매 프로젝트 대화에 상황판, 사이트 접속, 새 대화용 복사, 다음 작업 적용 버튼을 표시하고, 화면 위→아래 순서는 상황판 → 사이트 접속 → 복사 → 다음 작업 적용. 짧은 요구도 GitHub에 기록하고 다음 대화에서 누락하지 않도록 요청했다.
- 기존 기록 확인: AGENTS.md의 대화창 규칙, docs/CONVERSATION-PROTOCOL.md의 응답 순서, 2026-12-20 WORKLOG의 상황판/인계 체계 기록이 존재한다. 따라서 최초 요구사항을 GitHub에 전혀 기록하지 않았다는 주장은 사실이 아니다.
- 실제 누락/미준수: 최근 대화 응답에서 네 버튼을 실제 동작하는 형태로 일관되게 제공하지 않았다. 문서화와 실행을 혼동했다.
- 기록 누락: PR #22 이후 2026-12-25에 발생한 사용자 지적 및 이번 감사 결과가 WORKLOG에 없었다. 이번 항목으로 추가한다.
- STATUS.md 기준일이 2026-12-20으로 오래되어 2026-12-24 main 변경 이후의 감사 결과를 반영하지 못했다. 기준일을 2026-12-25로 갱신하고 감사 섹션을 추가했다.
- 현재 main 기준 최근 커밋은 32b554ed3e0346228bd49b37db7a7f6a161df76a (2026-12-24); PR #22 parity 작업은 WORKLOG/STATUS/public 상황판 및 Issue #1에 기록되어 있다.
- 열린 이슈 검색에서는 별도 대화창 버튼 구현/준수 이슈를 찾지 못했다. Issue #2는 실제 웹 상황판 배포/자동 갱신 이슈이며 ChatGPT 응답 버튼과는 구분한다.
- 사이트 배포 URL은 확인되지 않아 미배포로 유지한다.
- CI는 ChatGPT 응답 UI 버튼의 존재/순서/동작을 자동 검증하지 않는다. 문서 보강은 준수 의무를 명확히 하지만 자동 보증은 아니다.
- 이번 변경: AGENTS.md 및 CONVERSATION-PROTOCOL.md에 실제 버튼별 동작/순서/미배포 fallback/매 대화 세션 기록 규칙을 명시하고, STATUS.md 및 public/status.html에 감사 결과를 반영한다.
- 검증 범위: GitHub main 문서·최근 커밋·열린 이슈를 확인. 앱 배포, ChatGPT 버튼의 플랫폼 실행, 신규 CI 실행은 검증하지 않았다.
- 다음: PR 검토/병합 후 main 최신 상태와 CI를 확인하고, 이후 매 프로젝트 응답마다 네 버튼과 WORKLOG 기록을 적용한다.


## 2026-12-26 — POC 우선 전환, 고객·상담 흐름 및 앱 배포 작업
- 사용자 요청: 재귀개선 모방을 상시 적용하고, POC 완성보다 보안 작업이 선행되어 지연되는 문제를 바로잡는다. 기존 RLS/SQL CI는 유지하고 신규 운영 보안 확장은 동결하며 실제 앱 무료 배포와 고객·상담 흐름을 우선한다.
- 시작 시점 확인: latest main `5cd4c26e056ebd9852123475c9405685d70fd085` (2026-12-25, PR #23 merge); 시작 시점 열린 이슈 #1(사무소 공유 데이터/접근통제), #2(상황판 배포); 열린 PR 없음. 작업 중 신규 이슈 #24를 생성했다.
- 운영 문서 검토: AGENTS.md, docs/CONVERSATION-PROTOCOL.md, docs/STATUS.md, docs/DECISIONS.md, docs/WORKLOG.md, docs/RESEARCH-BASELINE.md, README.md, package.json, CI workflow 및 앱 라우팅/기존 E2E를 확인했다.
- 우선순위 결정: 운영급 신규 보안 확장은 POC 단계에서 동결한다. 기존 PostgreSQL 16/RLS/초대/atomic SQL RPC/동시성 CI와 기존 회귀 테스트는 유지한다. 실제 Auth/JWT/PostgREST/서버 저장/ledger retention은 실서비스 전환 단계로 이동한다.
- 새 Issue #24 생성: 실제 앱 POC 무료 배포 및 고객·상담 업무 흐름. 기존 Issue #2(상황판 배포)와 목적/완료 기준을 분리했다.
- 코드 변경: 사무소별 localStorage namespace를 사용하는 합성 고객 등록/검색/목록 및 고객별 상담 기록/후속 연락일 UI 추가. 고객명/유형/상담내용 검증과 검색·상담 도메인 테스트 추가. 사무소 전환 시 workspace state remount를 적용해 이전 사무소 UI state가 남지 않도록 했다.
- E2E 추가: 고객 등록 → 연락처 검색 → 상담 기록 → 후속 연락 예정일 → 새로고침/재로그인 후 복원 흐름을 Playwright에 추가.
- 무료 배포 구성: GitHub Pages Actions workflow 추가, 저장소 경로 base를 빌드 인자로 분리해 기존 CI의 root preview 경로를 깨뜨리지 않도록 구성. Pages configure-pages, artifact upload, deploy-pages 사용. 배포 URL은 실제 workflow 성공/접근 확인 전까지 미배포로 표시한다.
- 제약: $0, 합성 데이터, 사용자 PC/로컬 접근 없음, 외부인 연락 없음, 실제 고객정보/실제 발송/외부 API/실제 Supabase 연결 없음.
- 현재 검증 상태: 작업 브랜치에서 파일/설정 반영 중. 이 WORKLOG 작성 시점에는 PR CI 및 GitHub Pages 배포 실행 전이므로 테스트 통과/배포 성공을 주장하지 않는다.
- 다음: PR 생성 후 build/Node/Chromium/PostgreSQL RLS/atomic RPC CI 결과 확인, 실패 수정, main merge 후 Pages workflow 성공 및 실제 공개 URL HTTP 확인. #2 상황판 배포와 앱 #24 배포는 계속 분리한다.


## PR #25 검증 결과 보강 (2026-12-26)
- 첫 Playwright 실행에서 고객 업무 테스트가 동일한 '상담 기록' 부분 문자열을 가진 상단/고객별 버튼을 동시에 찾아 strict-mode 오류로 실패했다. UI는 정상 동작했으며 테스트 locator를 exact match로 좁혀 수정했다.
- 수정된 head `4caefadcbef92b3ace485cf81376b365bf1c565b`의 GitHub Actions run #51864707177에서 build/database-rls 두 job 모두 success.
- build: Node 테스트 70/70 PASS, Vite production build PASS, Chromium Playwright E2E 15/15 PASS (신규 고객 등록→검색→상담→후속 일정→새로고침 복원 포함).
- database-rls: 기존 RLS 13개, 초대/권한 RPC 13개, migration assertions 6개, atomic listing RPC 12개, 동시 idempotency, version CAS, mutation probe/rollback 모두 success.
- 검증 링크: https://github.com/useformotor10/real-estate-office/actions/runs/51864707177
- PR #25는 검증된 head 기준 merge 전이며, Pages 배포 workflow는 main 반영 후 실행된다. 실제 앱 URL은 배포 성공/HTTP 확인 전까지 미확정.


## PR #25 main 반영 및 첫 Pages 배포 시도
- PR #25 squash merge 완료: `8dea02120370de3692193030ae1e18d589938de5`. PR CI #51864896093 success: Node 70/70, Vite production build, Chromium E2E 15/15, PostgreSQL RLS/초대/atomic RPC/동시성/CAS/mutation probe 모두 success.
- main push CI #51865009851 실행 중 확인 단계. GitHub Pages workflow #51865009830은 npm install 성공 후 `actions/configure-pages@v5`에서 Pages site가 아직 활성화되지 않아 실패(404); 앱 artifact/deploy 단계는 실행되지 않았다.
- 원인에 맞춰 별도 fix branch `fix/enable-github-pages-site`에서 configure-pages `enablement: true`를 추가해 Pages site 자동 활성화를 시도한다. 이 설정은 유료 서비스를 추가하지 않으며 Pages workflow에 필요한 GitHub Pages 권한을 사용한다.
- 배포 URL은 실제 Pages deployment success와 HTTP 접근 확인 전까지 공개/완료로 표시하지 않는다.


## 2026-12-26 — GitHub Pages 활성화 권한 차단 확인
- PR #26 squash merge 완료: `af59401213dbcfcf641eae2b51c508fe893c40be`. PR CI #51865125288 build/database-rls 모두 success.
- main push CI #51865235281 실행 확인 중. Pages deploy run #51865235252에서 npm install success, configure-pages `enablement: true`도 시도했으나 GitHub API가 `Resource not accessible by integration`으로 Pages site 생성 거부. build/artifact/deploy 단계는 실행되지 않음.
- 원인: 연결된 GitHub App/통합에는 Pages site 생성 권한이 없어 자동 활성화 불가. workflow 코드 결함이 아니라 저장소 Pages 초기 활성화 권한 문제다.
- 사용자 1회 설정 필요: 저장소 Settings → Pages → Build and deployment → Source를 GitHub Actions로 지정. 이 설정 이후 main push 또는 workflow_dispatch로 재배포를 시도한다.
- 사용자 PC/로컬 접근이나 외부인 연락 없이 가능한 범위는 여기까지다. 실제 공개 URL은 deployment success 및 HTTP 접근 확인 전까지 미배포로 유지한다.

- 대화 운영 프로토콜도 정정: 실제 앱 미배포 시 사이트 접속 버튼은 앱 배포 이슈 #24를 열고, 상황판 배포 이슈 #2와 혼동하지 않도록 명시했다.


## 2026-12-26 — 이번 세션 최종 main/배포 상태
- PR #27 문서 정리 squash merge 완료: `7cbd7b8df470c6c4ae5f6445e424eab1f55de79e`. PR #27 최신 head CI #51865365523 build/database-rls success.
- 최종 main push CI #51865482358 success: Node/Chromium E2E/production build 및 PostgreSQL RLS/초대/atomic RPC/동시성/CAS/mutation probe 전부 success.
- 최종 Pages deploy run #51865482354는 configure-pages 단계에서 실패. 로그 원인: GitHub App 통합이 Pages site 생성 API에서 `Resource not accessible by integration` 반환. 코드/빌드 실패가 아니라 저장소 설정 권한 차단이며 deploy artifact 단계까지 도달하지 못함.
- 현재 main SHA `7cbd7b8df470c6c4ae5f6445e424eab1f55de79e`. PR #25(앱 고객/상담 기능), #26(Pages enablement), #27(배포 권한 차단 문서) 모두 merge. 열린 PR 없음.
- 실제 앱 URL은 미확인/미배포. 사용자가 GitHub 저장소 Settings → Pages → Build and deployment → Source에서 GitHub Actions를 1회 지정해야 한다. 이후 workflow_dispatch 또는 main push로 재시도 가능.
- 기존 #2는 상황판 배포, #24는 앱 POC 배포/고객상담, #1은 RLS/공유 데이터 후속. POC 단계에서 신규 운영 보안 확장은 동결하고 기존 RLS/SQL CI는 유지한다.


## 2026-12-26 — 고객·매물 연결 / 광고 상태·이력 구현 세션
- 시작 기준 main `6132bd27056ae27d5150ceaa873d7ecc5841aa5c`; 열린 이슈 #1/#2/#24, 열린 PR 없음. 기존 운영 문서와 고객/매물/광고 UI·도메인 코드 및 CI workflow를 확인.
- Pages 상태: GitHub 저장소 API `has_pages=false`. 기존 Pages workflow run #51865748162는 Configure GitHub Pages 단계에서 실패했고 build/artifact/deploy는 skip. 사용자 Settings → Pages → Build and deployment → Source = GitHub Actions 설정 전에는 재시도하지 않음.
- main CI run #51865748132 success. 기존 RLS/SQL workflow 변경하지 않음.
- 신규 브랜치 `feat/customer-listing-ad-history`.
- `src/customerListingLinks.js` 및 UI: 사무소별 고객-매물 연결 key, 유효 고객/매물만 연결 허용, 중복 방지, 연결 삭제, 오래된 참조 필터링.
- `src/advertising.js` 및 UI: 매물별 광고 준비/광고중/광고중지/종료 상태, 상태 변경 from/to·메모·시각 history, 동일 상태 no-op, 사무소별 저장.
- `src/App.jsx` 고객 관리 화면에 연결 UI, 광고 관리 화면에 상태/이력 전용 UI 연결. 외부 플랫폼 게시/결제/문자 등 외부 호출 없음.
- 테스트 추가: Node 도메인 6개, Playwright E2E 1개. E2E는 합성 매물 생성→테스트 고객 연결→광고 상태 변경/메모→새로고침 후 복원까지 검증하도록 구성.
- `docs/STATUS.md` 고객/상담 기능의 잘못된 미구현 표기를 기존 PR #25 검증 사실에 맞게 수정하고 새 기능을 PR CI 대기 상태로 표시. 상황판 `public/status.html` 정합성 갱신은 이어서 반영 예정.
- 현재는 브랜치 작업/PR CI 전 상태이며 테스트 통과, PR merge, 배포 성공을 주장하지 않음. 비용 $0, 합성 데이터, 사용자 PC/로컬 접근 없음, 외부 연락 없음.


## 2026-12-26 — PR #29 CI 실패 원인 수정
- PR #29 최신 head `6da2f925d854d42028b5a8a83dfc547fc1763e5f`, Actions #51867019147 및 이전 #51866984612를 재확인.
- 최신 run: Node 76/76 PASS, Vite build FAIL. 로그 원인 `src/CustomerListingLinks.jsx:16`의 배열 literal 내부에 실제 개행이 아닌 `\\n` 문자열이 들어간 잘못된 escape.
- 이전 run: Node 76/76 PASS, Vite build PASS, Chromium E2E 15/16 PASS. 신규 E2E는 30초 timeout. 테스트가 기대한 광고 workspace heading을 못 찾은 원인은 App.jsx 조건부 렌더링 순서: 광고 관리가 매물 관리 목록 분기에 먼저 포함되어 AdWorkspace 분기에 도달하지 못함.
- RLS/SQL: 두 run 모두 database-rls job success. 기존 13 RLS, invitation/authorization RPC, atomic listing RPC, same-key concurrency, CAS, mutation probe/rollback 유지 통과.
- 수정 사항: CustomerListingLinks seed array의 literal escape 제거, App.jsx에서 매물 관리와 광고 관리 렌더 분기 분리, Playwright에서 매물 등록 dialog 종료 및 새 매물 목록 표시를 확인한 뒤 고객 연결 진행.
- docs/STATUS.md 및 public/status.html에 실패 원인·수정·재검증 대기 상태 반영. WORKLOG에 이번 세션 진단/수정 기록.
- 수정 브랜치에서 새 Actions 결과는 아직 확인 전. PR merge하지 않음. Pages `has_pages=false`이므로 사용자가 Settings → Pages → Build and deployment → Source = GitHub Actions 설정 전 deploy workflow 재실행 금지.
- $0, 합성 데이터, 기존 RLS/SQL CI 유지, 신규 운영 보안 확장 동결, 사용자 PC/로컬 접근 금지, 외부 연락 없음.

## 2026-12-26 — PR #29 E2E locator 수정
- head `bbf07470a03cdcefdfe938e865602a4507d61f84`의 Actions #51913562899 확인: Node 76/76 PASS, Vite build PASS, Chromium E2E 15/16 PASS, database-rls success.
- E2E는 고객-매물 연결 UI에서 동적 매물 option 선택 시 Playwright `selectOption({ label: /.../ })`를 사용해 실패. 로그: `options[0].label: expected string, got object`. UI/도메인 결함이 아닌 테스트 API 사용 오류.
- 테스트를 option locator의 텍스트 검색 → 실제 option value 획득 → `selectOption(value)` 순서로 변경.
- 수정 head `a1af16598b0f10ccd870e7c631b69141321e8cfc`의 Actions #51913698841 queued 확인. 이후 STATUS/public status/WORKLOG 수정까지 포함하는 최신 head의 CI를 확인한 뒤 merge 판단.
- PR #29 미병합. main SHA `6132bd27056ae27d5150ceaa873d7ecc5841aa5c` 유지. Pages `has_pages=false`, 설정 전 deploy 재시도 금지.
## 2026-12-26 — PR #29 고객 연결 E2E strict locator 수정
- head `5385dc3a6873b6543b583fd81283c637e8c6f3c8` Actions #51913776019: Node 76/76 PASS, production build PASS, Chromium E2E 15/16 PASS, database-rls PASS.
- 실패 로그: `getByText('테스트 고객 A')`가 option과 저장된 link-row 내 bold element 2개를 찾아 strict mode violation. 연결 저장은 완료됐으며 검증 locator가 모호했음.
- 수정: 고객명과 매물명 검증을 `.link-row`로 scope하고 고객명 exact match. reload 복원 검증도 `.customer-listing-links .link-row`로 scope.
- 다음 head 전체 CI를 재확인하고 Node/Chromium/build/RLS 모두 성공할 때만 PR #29를 squash merge한다. main은 `6132bd27056ae27d5150ceaa873d7ecc5841aa5c` 유지.
## 2026-12-26 — PR #29 고객-매물 연결 / 광고 상태·이력 main 반영
- PR #29 `https://github.com/useformotor10/real-estate-office/pull/29`를 squash merge. merge commit 및 main code SHA `deb5f8da81f8b3879f1399887c954d8b5a1e0d8b`.
- 최종 PR head `dbfabc068e8a342b580d38bd8653b1200b1e5998`; Actions #51913944347 success. Node 76/76, Vite production build PASS, Chromium E2E 16/16 PASS, database-rls PASS.
- CI 실패 원인과 수정 이력: 첫 head의 literal `\\n` 문법 오류 수정, App에서 광고 관리가 매물 목록 조건에 가려지는 routing 오류 수정, Playwright RegExp label API 오류 수정, 고객명 strict locator를 저장된 link-row로 scope한 뒤 최종 E2E 통과.
- 고객-매물 연결: office-scoped localStorage, 유효한 customer/listing 참조 확인, duplicate prevention, link removal, stale reference filtering. 광고 상태/이력: 광고 준비/광고중/광고중지/종료, from/to, note, changedAt append history, same-status no-op, office-scoped localStorage.
- 신규 E2E는 합성 매물 생성, 테스트 고객 연결, 광고 상태 전환/메모, reload 후 link/history 복원까지 수행. 고객 등록/상담 기능은 기존 PR #25 main 기능을 유지.
- PostgreSQL database-rls: 기존 RLS 13/13, invitation/authorization RPC 13/13, adapter contract, migration 6 assertions, atomic listing RPC 12 assertions, same-key two-session idempotency, concurrent CAS, mutation probe/rollback 모두 success.
- main push Actions #51914069902 success: build/database-rls 두 job 모두 success. Node 76/76, Chromium 16/16, production build, 기존 RLS/SQL 검증 통과.
- Pages: 저장소 API `has_pages=false`. merge에 따른 자동 main-push Pages run #51914069898은 configure-pages에서 `Resource not accessible by integration`으로 실패. build/artifact/deploy는 skip. 수동 dispatch/rerun 없음. 사용자 Settings → Pages → Build and deployment → Source = GitHub Actions 설정 전 추가 배포 재시도 금지.
- 실제 앱 URL/HTTP 접속 미확인. $0, 합성 데이터만, 사용자 PC/로컬 접근 없음, 외부 연락 없음, 신규 운영 보안 확장 동결 유지.
## 2026-12-27 — Pages 설정 상태 재확인 및 PR #30 보류
- 세션 시작 시 최신 main, 열린 PR/이슈, 최근 Actions, STATUS/WORKLOG를 확인.
- main SHA `deb5f8da81f8b3879f1399887c954d8b5a1e0d8b`; open PR #30 1건(`docs: finalize PR 29 merge and validation status`), open issues #1/#2/#24.
- 저장소 API `has_pages=false`, `homepage=null`. Pages Source가 GitHub Actions로 설정 완료됐다고 확인할 수 없음.
- PR #30은 open, head `444cdbd44be7170feef71b8a8e221393626eba7a`, 기존 PR CI #51914261139 success. 사용자 설정 조건이 충족되지 않아 PR #30 검토/병합 보류.
- 최근 main CI #51914069902 success. 이전 자동 Pages workflow #51914069898은 Configure GitHub Pages 단계에서 `Resource not accessible by integration`으로 실패. 이 세션에서 배포 workflow 재실행 및 앱 URL HTTP 검증은 수행하지 않음.
- 다음 작업은 사용자가 Settings → Pages → Build and deployment → Source = GitHub Actions 설정한 뒤 `has_pages=true`를 재확인하는 것. 그때만 PR #30 검토·병합, 자동 Pages 배포 확인, 실제 URL HTTP 요청을 진행.
- 제약 유지: $0, 합성 데이터만, 사용자 PC/로컬 접근 금지, 외부 연락 금지, 기존 RLS/SQL CI 유지, 신규 운영 보안 확장 동결.

- PR #30의 2026-12-27 설정 확인 기록 반영 head `047e41f67b53ca50ba62189f1f6d6636c05ebc14`, Actions #52083637292 success: Node 76/76, Chromium E2E 16/16, Vite production build, database-rls success.
- PostgreSQL 로그에서 기존 RLS/초대 권한, migration assertions, atomic RPC ATOMIC-01~12, same-key concurrent idempotency, concurrent CAS, mutation probe/rollback 성공 확인.
- PR #30 CI는 통과했지만 Pages `has_pages=false`이므로 PR 검토/병합 및 deploy 재시도는 보류.

## 2026-12-27 — PR #30 최신 CI 검증 및 Pages 설정 재확인
- 세션 시작 기준 저장소 상태를 재확인: main `deb5f8da81f8b3879f1399887c954d8b5a1e0d8b`; open PR #30 1건, open issues #1/#2/#24. 최근 Actions와 main/PR 문서 상태를 확인했다.
- PR #30 head `246cc01199233bce67528dd93669aa71b1236df4`, Actions #52083774894 완료 및 success. build job: Node 76/76, Vite production build, Chromium Playwright E2E 16/16 PASS. database-rls job: 기존 RLS 13/13, invitation/authorization RPC 13/13, adapter contract, migration assertions, atomic listing RPC ATOMIC-01~12, same-key concurrent idempotency, concurrent CAS, mutation probe 및 rollback PASS.
- 저장소 API를 CI 확인 후 재조회: `has_pages=false`, `homepage=null`. 사용자 Settings → Pages → Build and deployment → Source = GitHub Actions 설정은 아직 확인되지 않았다.
- 사용자가 명시한 조건에 따라 PR #30은 검토/승인/병합하지 않았고, Pages deploy workflow도 dispatch/rerun하지 않았다. main SHA는 변경 없음. 앱 URL 및 HTTP 검증은 수행하지 않았다.
- 최신 상태 기록은 PR 브랜치 `docs/pr29-final-status`의 STATUS/WORKLOG/public status에 반영한다. 이 문서 기록 변경은 PR head를 갱신하므로 새 CI가 다시 실행된다. 이 PR은 여전히 미병합이며 Pages 설정 확인 전에는 merge하지 않는다.
- 제약: 비용 $0, 합성 데이터만, 사용자 PC/로컬 접근 금지, 외부 연락 금지, 기존 RLS/SQL CI 유지, 신규 운영 보안 확장 동결.

## 2026-12-27 — PR #30 최신 및 중간 head CI 검증 / Pages 설정 대기
- 세션 시작 시 최신 main, PR/이슈, 최근 Actions, STATUS/WORKLOG 확인. main `deb5f8da81f8b3879f1399887c954d8b5a1e0d8b`; PR #30 open head `d8fd4861f3098e47fe333102afc592a5a17c628f`; open issues #1/#2/#24.
- 최신 head Actions #52084567821 완료 `success`. build job: Node 76/76, Vite production build, Playwright Chromium 16/16. database-rls job: RLS 13/13, invitation/authorization 13/13, adapter contract, migration assertions, atomic listing RPC ATOMIC-01~12, same-key idempotency, concurrent CAS, mutation probe/rollback 모두 성공.
- 중간 head `6f756840991d6af640e38e8cf23222194ce20cdd` Actions #52084558453도 `success`로 완료. Node 76/76, Vite build, Chromium 16/16, database-rls 단계 성공. 이 결과는 중간 head CI임을 구분해 기록.
- 저장소 API 최종 재확인 `has_pages=false`, `homepage=null`. 사용자 Pages Source 설정 확인 불가. 조건에 따라 PR #30 검토/승인/병합 및 Pages 배포 workflow 재실행은 하지 않음. main SHA 불변. 앱 URL HTTP 접속 미확인.
- 최신 세션 기록을 PR 브랜치 STATUS/WORKLOG/public status에 단일 문서 커밋으로 추가. 이 기록 커밋은 PR head와 CI를 새로 발생시키므로 새 head CI 결과는 별도 확인 필요.
- 제약: $0, 합성 데이터만, 사용자 PC/로컬 접근 금지, 외부 연락 금지, 기존 RLS/SQL CI 유지, 신규 운영 보안 확장 동결.

## 2026-12-27 — PR #30 최신 head CI 및 Pages 설정 확인
- 세션 시작 시 main, 열린 이슈/PR, 최근 Actions, STATUS/WORKLOG를 확인했다. main은 `deb5f8da81f8b3879f1399887c954d8b5a1e0d8b`, PR #30 head는 `ffa006a888c87ece2c36e4c01e604f7e0483a846`, 열린 이슈는 #1/#2/#24다.
- Actions #52086150489는 해당 head SHA에 대해 완료 `success`. build와 database-rls 두 job 모두 성공했다. build의 Node setup/test, Vite production build, Chromium 설치 및 browser UI/storage E2E 단계가 모두 성공했다. job metadata에는 Node/Chromium 테스트 건수가 포함되지 않아 숫자는 기록하지 않았다.
- database-rls의 PostgreSQL schema/RLS, 기존 13개 RLS allow/deny, invitation/authorization RPC, adapter contract, prerequisite migration, atomic listing RPC 권한·idempotency·rollback, 동시 idempotency, concurrent CAS, RLS mutation probe 단계가 모두 success.
- 저장소 API에서 `has_pages=false`, `homepage=null` 재확인. 명시된 gate에 따라 PR #30 diff review/merge 및 Pages deploy dispatch/rerun을 하지 않았다. main 변경 없음. 실제 앱 URL/HTTP 확인도 하지 않았다.
- 최신 Actions는 #52086150489 success이며, #52084567821(최신 이전 head)과 #52084558453(중간 head)도 각각 success로 구분 유지.
- STATUS/WORKLOG/public status를 PR 브랜치에서 함께 갱신한다. 문서 커밋은 PR head를 바꾸어 새 CI를 발생시키므로 해당 새 head CI는 별도 확인 대상이다.
- 운영 제약: $0, 합성 데이터만, 사용자 PC 접근 금지, 외부 연락 금지, 기존 RLS/SQL CI 유지, 신규 운영 보안 확장 동결.


## 2026-12-27 — REAL OFFICE PR #30 병합 및 GitHub Pages 배포
- 세션 시작 시 요청한 main CI #52087532046과 Pages deploy #52087532132 최신 상태를 확인. 두 workflow 모두 completed/success.
- PR #30 `docs: finalize PR 29 merge and validation status`를 최신 head CI success 확인 후 squash merge. merge/main SHA `490598d9d39998a9403f81029102784e17074992`.
- main CI build job 로그 직접 확인: Node tests 76/76, Vite production build 성공, Playwright Chromium 16/16. 세부 E2E: 인증/권한/사무소 분리, 고객 등록·검색·상담 이력·후속 일정, 매물 CRUD·검색/필터, 고객-매물 연결과 광고 상태/이력 저장·복원, 모바일 매물 사용성, mock RPC CRUD/사무소 격리.
- database-rls 로그 확인: RLS 13/13, invitation/authorization 13/13, adapter contract, server adapter migration 6 assertions, atomic listing RPC ATOMIC-01~12, 동일 요청 키 동시성, CAS, mutation probe 및 rollback 모두 성공.
- Pages deploy 로그 확인: Configure GitHub Pages success, Vite build with repository base path success, artifact upload success, deploy-pages action reported success. Workflow environment URL: https://useformotor10.github.io/real-estate-office/ .
- 외부 HTTP 확인 시도: web fetch에서 해당 Pages URL이 accessible하지 않았고 실행 컨테이너의 DNS resolution도 실패. 이는 사이트 장애를 증명하는 HTTP status가 아니므로, 배포 성공은 기록하되 외부 HTTP status/실제 화면 smoke test는 미검증으로 남김. 추측으로 HTTP 200 또는 정상 화면을 주장하지 않음.
- STATUS.md 및 public/status.html에 최신 배포/CI/검증 범위/한계/후속 작업을 반영.
- 제약 유지: 비용 $0, 합성 데이터만, 사용자 PC/로컬 접근 및 외부 연락 없음, 기존 RLS/SQL CI 유지, 신규 운영 보안 확장 동결. localStorage POC를 서버 동기화·백업 가능한 서비스로 표현하지 않음.


## 2026-12-27 — 공개 Pages 원격 smoke test 및 고객 후속 일정 UX (PR #31)
- 시작 시 기준 main `da9bfefec6720669f43480c60b5550a6b778ce6a`, STATUS/WORKLOG/CONVERSATION-PROTOCOL, 열린 이슈 #1/#2/#24, open PR 0건, 최근 main CI #52088402006 및 Pages deploy #52088401999를 확인.
- main CI: Node 76/76, Vite production build, Chromium E2E 16/16, PostgreSQL RLS 13/13, invitation/authorization RPC 13/13, adapter contract, migration assertions 6개, atomic listing RPC 12 assertions, same-key concurrency, CAS, mutation probe/rollback success.
- Pages 배포 workflow는 configure/build/artifact/deploy 성공을 보고했으나, web fetch 환경에서 앱 및 /status.html URL이 접근 불가로 반환되어 HTTP status/브라우저 렌더링을 검증하지 못함. 이는 서비스 장애의 HTTP 증거가 아니므로 미검증으로 기록.
- PR #31에서 GitHub Actions 공개 runner 기반 원격 smoke workflow 추가: deploy workflow 성공 후 실제 앱과 /status.html HTTP status/content-type/body marker 검사, Chromium 390×844 첫 렌더/합성 로그인/고객 등록/상담/후속 일정 저장/새로고침 복원/매물 화면/상황판 렌더링 확인. 별도 수동 workflow_dispatch도 제공. 외부 서비스 호출은 Pages host 외 차단.
- 고객 관리 UX 개선: 고객/오늘 연락/기한 경과 요약, 우선순위 후속 연락 목록 및 고객 상세 바로가기, 검색 결과와 선택 상세의 동기화, 상담 최신순 정렬, 오늘/기한 경과/예정 구분. localStorage/mock 경계는 그대로 유지.
- Node/E2E 검증 추가: 고객 등록/검색/상담/후속 연락 queue/검색 결과 없음 및 복구/새로고침 복원. 기존 PostgreSQL RLS/SQL CI workflow 및 migrations는 수정하지 않음.
- 변경 파일: `src/CustomerWorkspace.jsx`, `src/CustomerWorkspace.css`, `tests/e2e/customers.spec.js`, `scripts/pages-smoke.mjs`, `.github/workflows/pages-smoke.yml`, `package.json`, 이후 문서/상황판.
- PR #31: https://github.com/useformotor10/real-estate-office/pull/31 (head `4b64b80bf9768dfd3ad004b31803bd3148e91357`). PR CI, merge, Pages deploy 및 remote smoke 결과는 별도 확인 후 추가 기록.
- 제약 유지: $0, 합성 데이터만, 사용자 PC/로컬 접근 없음, 외부 연락 없음. 실제 Supabase/Auth/JWT/서버 동기화 및 실고객 데이터 사용 없음.


### PR #31 첫 CI 실패 원인 및 수정
- 최초 PR run #52089112091: Node 테스트 및 Vite build success, database-rls job 전체 success. Chromium E2E 16개 중 15개 통과.
- 실패는 신규 고객 상담 테스트 locator의 strict mode violation. 상담 내용 텍스트가 고객 상세 상담 본문과 후속 연락 큐의 요약 텍스트에 동시에 표시되어 exact=false locator가 2개 요소를 찾음.
- 제품 동작/저장 오류가 아니라 테스트 selector 모호성으로 판정. 상담 본문 검증을 `getByText(..., { exact: true })`로 한정해 수정.
- 기존 RLS/SQL CI는 수정하지 않았으며 동일 시나리오 재검증 대기. 첫 실패를 숨기지 않고 이력으로 남김.


### PR #31 E2E 재검증 2차 실패 원인 및 수정
- PR run #52089287503: Node test, smoke script syntax, Vite build success. database-rls 전체 단계 success. Chromium E2E는 16개 중 15개 통과.
- 두 번째 실패는 새 기능에서 후속 연락 큐도 고객명을 포함하므로, 새로고침 후 `getByRole('button', { name: /고객명/ })`가 고객 목록 버튼과 후속 연락 큐 버튼을 동시에 찾은 strict mode violation.
- 제품 UI 동작은 정상. 고객 목록 영역 `.customer-list`로 locator 범위를 제한하고, 원격 smoke script도 동일하게 고객 목록 내에서 선택하도록 수정.
- 고객 본문/큐 텍스트 중복도 exact match로 처리. 다음 최신 head CI에서 재검증.


### 후속 연락 완료 처리까지 업무 흐름 확장
- 고객 후속 일정은 단순 조회만으로는 실제 업무 큐로 쓰기 어려워 완료 처리 기능을 추가했다.
- `completeConsultationFollowUp` 도메인 함수는 존재하는 상담/후속 일정만 완료할 수 있고, 완료 시각을 저장하며 중복 완료 요청은 기존 완료 시각을 보존한다.
- 고객 화면의 후속 연락 큐에서 완료 처리 버튼을 제공하고, 완료 항목은 미완료 큐/오늘/기한 경과 집계에서 제외한다. 고객별 상담 이력에는 완료된 후속 연락 상태를 남긴다.
- Node 테스트에서 정상 완료, 원본 불변, 중복 완료 idempotency, 없는 상담/미등록 일정 거부를 검증. Playwright E2E와 공개 Pages smoke script도 완료 처리 및 새로고침 후 복원까지 검증하도록 확장.
- 기존 매물 CRUD/고객-매물 연결/광고 상태 기능 및 PostgreSQL RLS/SQL CI는 변경하지 않는다.


### PR #31 후속 연락 완료 기능 첫 빌드 실패 및 수정
- run #52089594860에서 Node tests 77/77 success, smoke script syntax check success, PostgreSQL RLS/SQL 검증 진행 중이었으나 Vite build에서 실패.
- 원인: 후속 완료 handler 삽입 시 newline escape가 실제 줄바꿈이 아닌 문자 그대로 `\\n`으로 들어가 `src/CustomerWorkspace.jsx`의 invalid Unicode escape가 발생.
- 해당 구간을 정상 JavaScript 줄바꿈으로 수정. UI/도메인 로직 오류가 아니라 파일 생성 과정의 문자열 escape 오류. 최신 head CI 재실행 대기.


### PR #31 후속 완료 E2E 첫 실행 실패 및 수정
- run #52089675351: Node 77/77, smoke script syntax, Vite production build success. PostgreSQL RLS/SQL job 전체 success. Chromium E2E 시작 시 신규 고객 테스트 파일에 실제 줄바꿈 대신 literal `\\n` 문자열이 삽입된 SyntaxError로 중단.
- 원인: 테스트 파일 assertion 추가 시 문자열 newline escape가 코드에 남은 편집 오류. 제품 로직 및 도메인 테스트는 통과.
- 고객 E2E 전체를 실제 줄바꿈으로 다시 정리해 고객 등록/검색/상담/후속 일정/완료 처리/검색 복구/새로고침 후 완료 상태 보존을 한 흐름으로 검증하도록 수정. 최신 head CI 재실행 대기.


## 2026-12-27 — PR #31 병합 및 공개 Pages HTTP 확인
- PR #31 squash merge: https://github.com/useformotor10/real-estate-office/pull/31. Merge/main SHA `cca682a691a2571577c8008f4b996d4c6dd51aed`.
- main CI #52089986856 success: Node 77/77, Vite production build, Chromium E2E 16/16, PostgreSQL RLS 13/13, invitation/authorization 13/13, adapter contract, migration assertions 6개, atomic listing RPC 12 assertions, same-key concurrency, CAS, mutation probe/rollback success.
- Pages deploy #52089986814 success: configure Pages, repository-base build, artifact upload, deploy-pages all success.
- Public runner remote smoke #52090070222: `https://useformotor10.github.io/real-estate-office/` HTTP 200 `text/html; charset=utf-8`; `/status.html` HTTP 200 same content-type. Chromium mobile viewport app first render success.
- Smoke interaction failed at mobile customer navigation click: element was visible but outside mobile viewport. Root cause is horizontal/mobile navigation viewport behavior in test, not HTTP availability or initial app render. The test stopped before customer workflow.
- PR #32 `fix/pages-smoke-viewport-and-status`: after verifying mobile first render, switch to 1440×900 desktop viewport before interactive customer/consultation/listing flows. This retains mobile render evidence and removes offscreen menu click as a false negative.
- PR #31 customer UX: customer and due/overdue summary, follow-up queue, customer detail jump, search selection consistency, consultation newest-first, idempotent follow-up completion and timestamp persistence.
- Constraints maintained: $0, synthetic data only, no user PC/local access, no external contact, no actual customer records, no new paid service. Existing PostgreSQL RLS/SQL CI unchanged.


## 2026-12-27 — PR #32 병합 후 Pages smoke viewport 순서 재확인
- PR #32 squash merge: `dd7215b8befbd81af071f507e0d7b20c7304feea`.
- main CI #52090437062 success: Node 77/77, Vite build, Chromium E2E 16/16, PostgreSQL RLS 13/13, invitation/authorization 13/13, atomic RPC/concurrency/CAS/rollback success.
- Pages deploy #52090436982 success.
- Remote smoke #52090516663에서 앱 root 및 /status.html 모두 HTTP 200 / text/html, Chromium mobile app first render success.
- Full browser interaction은 같은 고객 메뉴 offscreen click에서 다시 timeout. 원인 재분석 결과 PR #32가 viewport 변경을 고객 메뉴 click 다음에 삽입해 순서가 잘못되었음. desktop viewport 변경은 login 후이면서 고객 메뉴 click 전이어야 함.
- PR #33에서 viewport 전환을 올바른 위치로 이동하고 문서/상황판에 정확한 결과를 기록. HTTP 성공과 브라우저 업무 흐름 성공을 별도 상태로 관리.


## 2026-12-27 — 공개 Pages 원격 HTTP 및 브라우저 업무 흐름 최종 성공
- PR #33 squash merge: `ad263866683fdf3e6774a9bbef6d51dcccab6b33`.
- main CI #52090866315 success: Node 77/77, Vite production build, Chromium E2E 16/16, PostgreSQL RLS 13/13, invitation/authorization RPC 13/13, adapter contract, migration assertions 6, atomic RPC 12, same-key concurrency, CAS, mutation probe/rollback 모두 success.
- Pages deploy #52090866372 success.
- 공개 runner 원격 smoke #52090948487 success. Logs:
  - `PASS HTTP 200` app root and `/status.html`, both `text/html; charset=utf-8`.
  - mobile viewport app first render.
  - desktop viewport: customer registration, consultation, follow-up save/completion, reload restore.
  - listing workspace route.
  - desktop app first render and status page render.
- 첫 smoke 실패 #52090070222는 mobile nav offscreen, 두 번째 #52090516663은 viewport 전환 위치가 click 뒤에 배치된 test-order error. 두 원인을 수정한 후 #52090948487에서 full smoke success. 제품 장애로 오판하지 않고 각 실패 원인을 기록.
- PR #31 customer workflow completion, PR #32/33 remote smoke test corrections all merged. Main docs/status page now updated with final evidence.
- Issue #2 actual Pages deployment/HTTP/browser status complete; Issue #24 app POC customer/consultation workflow complete. Issue #1 remains open for actual Auth/JWT/PostgREST/server-side persistence work.
- Constraints: $0, synthetic data only, no user PC/local access, no external contact, no actual customer data. Existing RLS/SQL CI unchanged.


### 문서 SHA 표기 정정
- PR #34는 docs/STATUS.md, docs/WORKLOG.md, public/status.html만 변경한 문서 전용 merge(`140c6118522f6b1adbdf117e1cfc788f2f366b16`)였다.
- 상황판에 적힌 `ad263866683fdf3e6774a9bbef6d51dcccab6b33`는 앱 코드 릴리스 SHA이므로 "최신 main SHA"가 아닌 "앱 코드 릴리스 SHA"로 명확히 표기하고, 문서 전용 merge SHA를 별도 병기한다.
- 기능 코드와 배포 산출물은 변경하지 않는다.


## 2027-01-02 — 모바일 내비게이션 및 고객-매물 연결 POC 개선

### 시작 시점 확인
- 사용자가 지정한 main `0f73b7e3ce89110f01aefc08e29effbdf2bfb766`를 기준으로 latest main, `docs/STATUS.md`, `docs/WORKLOG.md`, `docs/CONVERSATION-PROTOCOL.md`, AGENTS.md, issue #1, open PRs 및 Actions를 확인했다.
- 시작 main CI #52091972435 및 Pages deploy #52091972469 모두 success. Issue #1은 실제 Auth/JWT/PostgREST/server persistence 범위로 open, 당시 open PR 없음.
- 사용자 제약 유지: $0, 합성 데이터만, 사용자 PC/로컬 접근 없음, 외부 연락 없음, 실제 Supabase/Auth/JWT/유료 서비스 미연결.

### PR #36 — 모바일 메뉴와 고객-매물 흐름
- PR: https://github.com/useformotor10/real-estate-office/pull/36
- main merge SHA: `7f80f6c74735107ee1230994debc12eb42c231a7`.
- 구현: mobile drawer 닫힘 시 aria-hidden/inert, open focus to close control, Escape close, Tab/Shift+Tab focus trap, close/navigation 후 trigger focus restore, active nav aria-current, 44px touch targets, drawer scroll/safe-area, mobile topbar 정리.
- 고객-매물: CustomerWorkspace 저장 시 officeId와 고객 배열을 custom event로 발행하고 CustomerListingLinks가 즉시 선택 목록을 동기화. 연결 저장/삭제 결과 role=status, duplicate/storage errors role=alert, 오래된 브라우저 crypto.randomUUID 미지원 fallback.
- 첫 CI #53207301929: 신규 E2E 파일에 duplicate const declaration이 남아 syntax failure. 테스트 파일 전체를 재작성.
- CI #53207416826: Node 77/77, Vite success, RLS/SQL success, E2E 16/18. 실패 1은 모바일 업무 홈 dashboard grid가 min-content로 638px까지 확장되는 실제 horizontal overflow, 다른 1은 select option의 `title · id`를 row의 title-only text와 비교한 테스트 assertion mismatch.
- CI #53207615837: title assertion 수정 후에도 dashboard overflow가 남아 E2E 17/18. DOM bounds로 `.listing-panel` 624px width와 grid overflow 원인을 확인.
- 수정: mobile `.section-grid`를 `minmax(0,1fr)`, panel `min-width:0`, table wrapper `max-width:100%`로 제한. 최종 PR CI #53207769383 success: Node 77/77, Vite, Chromium E2E 18/18, PostgreSQL RLS/SQL success.
- main CI #53207918883 (run #259) success, Pages deploy #53207918896 (run #20) success.
- 최초 원격 smoke #53208018871 (run #6) success: 앱/상황판 HTTP 200 및 기존 모바일 첫 렌더/고객/상담/후속/매물/상황판 검증. 새 모바일 menu/link 흐름은 원격 script에 추가 검증하기 위해 PR #37로 확장.

### PR #37 — 공개 Pages smoke 확장
- PR: https://github.com/useformotor10/real-estate-office/pull/37
- merge SHA 및 main app code head: `ebc404781b201ca2bd25ad87159bec3e540dc364`.
- `scripts/pages-smoke.mjs`에 모바일 메뉴 focus/Escape/focus restore 및 새 고객의 즉시 매물 연결/새로고침 복원 검증을 추가.
- PR CI #53208160277 success: Node 77/77, Vite build, Chromium E2E 18/18, 기존 PostgreSQL RLS/SQL success.
- main CI #53208305651 (run #261) success: Node 77/77, Vite, Chromium E2E 18/18, PostgreSQL RLS 13/13, invitation/authorization 13/13, adapter contract, migration assertions 6, atomic RPC 12, same-key concurrency, CAS, mutation probe/rollback success.
- Pages deploy #53208305590 (run #21) success.
- Remote Pages smoke #53208397608 (run #7) success:
  - 앱 root 및 `/status.html` HTTP 200, content-type `text/html; charset=utf-8`
  - 모바일 앱 첫 렌더, 메뉴 열기/close focus/Escape/focus restore
  - 새 고객 등록 직후 기존 합성 매물과 연결, 새로고침 후 연결 복원
  - 상담 기록, 후속 연락 완료 및 새로고침 복원, 매물 관리 화면, 데스크톱 앱과 상황판 렌더
- 관련 이슈: #1에 POC 개선 및 CI success를 댓글로 기록. 실제 Auth/JWT/PostgREST/server storage는 미연결이며 #1 open 유지. #2와 #24는 완료 상태 유지.
- No DB schema/RLS/SQL changes. Existing security/SQL CI preserved. No paid service, external API, real customer data, local PC access, or external contact.

### 다음 단계
- POC 업무 UX 우선: 고객 상세에서 연결 매물과 상담을 한눈에 볼 수 있게 context를 정리하고, 고객별 관심 매물 상태/이력 흐름을 검토한다.
- 실제 Auth/JWT/PostgREST/server sync는 사용자 비용/보안/권한 검토 전까지 진행하지 않는다.


## 2027-01-02 — 고객 상세 관심 매물·연결 이력 POC 개선 및 공개 배포 검증

### 시작 시점 확인
- main SHA `3a261d0dbe3cb0bc08fabbd2f96cd2187a799923` 확인. docs/STATUS.md, docs/WORKLOG.md, docs/CONVERSATION-PROTOCOL.md, AGENTS.md, 열린 Issue #1, 열린 PR 목록 및 최신 Actions 확인.
- Issue #1은 실제 Auth/JWT/PostgREST/서버 저장 경계가 남아 open. 시작 시 열린 PR 없음. $0, 합성 데이터만, 사용자 PC/로컬 접근 없음, 외부 연락 없음, 실제 Auth/JWT/유료 서비스 미연결 제약 재확인.
- 기존 화면 구조에서 고객 상세는 상담 이력만 표시하고 연결 매물은 별도 패널에 있어 업무 맥락이 분리됨. 연결 레코드는 고객/매물 ID와 생성 시각만 있어 관심 상태 전이 및 종료 이력이 없음.

### PR #39 — 고객 상세 관심 매물·연결 이력
- PR: https://github.com/useformotor10/real-estate-office/pull/39
- feature merge SHA: `c059525c4fbf4f46e66e2308101d5220540f3c12`.
- 구현: 고객 상세에 연결 매물명·유형·거래·가격·주소, 현재 관심 상태, 상태 변경 타임라인 추가. 상담 이력과 같은 고객 상세 화면에서 조회.
- 상태: 관심, 문의, 방문 예정, 검토 중, 보류, 계약 완료, 관심 종료.
- 새 연결은 관심 상태와 최초 이력 생성. 상태 변경은 from/to/note/timestamp를 immutable history array에 append. 관심 종료는 연결을 물리 삭제하지 않고 endedAt과 상태 이력으로 보존하며, 상세에서 재전환 가능.
- 고객 상세와 고객·매물 관리 패널 간 office-scoped custom event 동기화. 기존 데이터는 status/history 누락 시 legacy fallback으로 읽음. DB schema/RLS/SQL은 변경하지 않음.
- Node domain test 추가, Chromium E2E 추가: 상담 생성 → 고객 매물 연결 → 관심 상태 변경 두 번 → 이력/상담 함께 확인 → reload 후 상태/이력 복원.
- 초기 CI #53210241843 실패: CustomerWorkspace의 신규 useEffect import 누락으로 고객 화면 렌더 실패. 이후 React import 수정.
- 후속 CI #53210577300: Node 78/78, Vite success, Chromium 18/19. 새로고침 후 고객 목록 기본 선택이 첫 seed 고객으로 초기화되는데 테스트가 신규 고객 상세를 선택하지 않고 이력 표시를 단언한 테스트 전제 오류. 고객을 다시 선택하도록 수정.
- CI #53210779527 최종 success: Node 78/78, Vite production build, Chromium E2E 19/19, PostgreSQL RLS/SQL success.
- PR #39 squash merge 완료. Main feature SHA `c059525c4fbf4f46e66e2308101d5220540f3c12`.

### PR #40 — 공개 Pages smoke 복원 검증 수정
- PR: https://github.com/useformotor10/real-estate-office/pull/40
- PR #39 merge 후 main CI #53210908443 success: Node 78/78, Vite, Chromium 19/19, PostgreSQL RLS 13/13, invitation/authorization 13/13, adapter contract, migration assertions 6, atomic RPC 12, same-key concurrency, CAS, mutation probe/rollback success.
- Pages deploy #53210908433 success. 첫 remote smoke #53210971462에서 앱과 /status.html HTTP 200, 모바일 메뉴, 고객-매물 연결 및 관심 상태 변경 이력까지 통과. 마지막 reload assertion에서 Playwright `expect` import 누락 ReferenceError 발견.
- PR #40에서 `scripts/pages-smoke.mjs` import를 `{ chromium, expect }`로 수정. PR CI #53211118078 success: Node 78/78, Vite, Chromium 19/19, PostgreSQL RLS/SQL success.
- PR #40 squash merge 완료, merge SHA `8b19011af2b078cc2a5416f053ae217587349a64`.

### 최종 main·배포·원격 검증
- Main CI #53211240333 success: Node 78/78, Vite production build, Chromium E2E 19/19, PostgreSQL RLS 13/13, invitation/authorization 13/13, adapter contract, migration assertions 6, atomic RPC 12, same-key concurrency, CAS, mutation probe/rollback success.
- Pages deploy #53211240256 success.
- 최종 공개 remote Chromium smoke #53211300272 success:
  - app root / /status.html HTTP 200, content-type text/html; charset=utf-8
  - mobile initial render and navigation focus/Escape/focus return
  - customer-listing link creation and interest status transitions 관심 → 방문 예정 → 검토 중
  - customer registration, consultation, follow-up completion, interest history reload restore
  - listing workspace, desktop app, status page render
- Latest main before this documentation PR: `8b19011af2b078cc2a5416f053ae217587349a64`. Feature app code SHA: `c059525c4fbf4f46e66e2308101d5220540f3c12`.
- App URL: https://useformotor10.github.io/real-estate-office/ ; status: https://useformotor10.github.io/real-estate-office/status.html
- Constraints maintained: $0, synthetic data only, no user PC/local access, no external contact, no real customer data, no actual Auth/JWT/PostgREST or paid service. Existing PostgreSQL RLS/SQL CI preserved; no database policy/schema changes.
- Issue #1 remains open for actual Auth/JWT/PostgREST/server persistence. Issues #2 and #24 remain closed. Next POC priority: unify customer consultation and interest listing changes into a time-ordered customer workflow timeline.



### PR #41 문서·상황판 병합 및 최종 공개 배포 확인
- PR #41: https://github.com/useformotor10/real-estate-office/pull/41. docs/STATUS.md, docs/WORKLOG.md, public/status.html 갱신. PR CI #53211742416 success.
- PR #41 merge SHA 및 해당 시점 main: `b57efd14102e5b5882a2c3034d64cacfa4bbcdd6`.
- 문서 merge 후 main CI #53211869404 success: Node 78/78, Vite, Chromium E2E 19/19, PostgreSQL RLS 13/13, invitation/authorization 13/13, adapter contract, migration assertions 6, atomic RPC 12, concurrency/CAS, mutation probe/rollback success.
- 문서/상황판 Pages deploy #53211869352 success.
- 문서/상황판까지 배포한 최종 remote smoke #53211928148 success: 앱 root와 /status.html HTTP 200; 모바일 첫 렌더·메뉴 포커스/Escape/복귀; 고객-매물 관심 상태 이력; 상담/후속 연락 완료와 새로고침 복원; 매물 화면; 데스크톱 앱 및 상황판 렌더.
- PR #41 merge 이후 열린 PR 없음. Issue #1 open 유지, #2/#24 closed.


## 2027-01-02 — 고객 상담·후속 연락·관심 매물 통합 활동 타임라인

### 시작 시점 점검 및 범위
- 시작 main SHA `31a45e787788adf769c6c3c0e385b0a2db38512a` 확인. docs/STATUS.md, docs/WORKLOG.md, docs/CONVERSATION-PROTOCOL.md, AGENTS.md, Issue #1, 열린 PR 및 최신 Actions를 확인.
- Issue #1은 실제 Auth/JWT/PostgREST/서버 저장 경계가 남아 open. 시작 시 열린 PR 없음.
- 기존 고객 상세에는 관심 매물 상태/변경 이력과 상담 이력이 각각 별도 섹션으로 존재. 후속 연락은 상담 객체의 예정일/완료 시각으로 관리되지만 세 종류의 이벤트를 통합해 시간순으로 비교할 수 없었음.
- $0, 합성 데이터만, 사용자 PC/로컬 접근 없음, 외부 연락 없음, 실제 Auth/JWT/PostgREST/유료 서비스 미연결. DB schema/RLS/SQL 변경 없이 기존 PostgreSQL CI 유지.

### PR #43 — 통합 고객 활동 타임라인 구현
- PR: https://github.com/useformotor10/real-estate-office/pull/43. Feature merge SHA: `fabf2d0d9bf8a266d4fabc0c90efd163222d31e2`.
- 신규 `src/customerTimeline.js`: 상담 기록, 후속 연락 예약, 후속 연락 완료, 관심 매물 연결, 관심 상태 변경 이벤트를 normalize하고 실제 발생 시각 기준 최신순 정렬.
- 후속 연락 예약 이벤트는 상담에서 일정이 등록된 시각을 활동 시각으로 사용하고, 실제 예정일은 설명으로 표시. 완료 이벤트는 followUpCompletedAt을 기준으로 표시.
- 관심 매물 최초 연결과 이후 상태 전이를 history entry별 이벤트로 전개하고 매물명을 이벤트 설명에 포함. legacy history가 없으면 기존 link.createdAt/status로 연결 이벤트를 보완. 유효하지 않은 timestamp는 표시하지 않고, 누락된 listing ref는 '매물 정보 없음'으로 안전하게 표시.
- CustomerWorkspace는 현재 관심 상태 컨트롤을 '관심 매물 현황'에 유지하고, 변경 이력/상담/후속 연락은 '고객 활동 타임라인'으로 통합.
- Node 테스트 3개 추가: 이벤트 정렬/후속 일정·완료 이벤트/매물 상태 전이, legacy fallback, 잘못된 timestamp·누락 매물.
- Chromium E2E 기존 19개 중 신규 상세 흐름 테스트 보강: 상담 → 관심 매물 연결 → 상태 2회 변경 → 후속 완료 → 새로고침 후 복원.
- 초기 PR CI #53269607837: Node 81/81, Vite 성공, Chromium 16/19. 기존 3개 E2E가 제거된 별도 상담/매물 이력 텍스트를 기대해 실패.
- PR CI #53269882645: 18/19. 남은 고객 E2E의 새로고침 이후 후속 완료 assertion이 이전 개별 상담 라벨을 기대한 것을 발견.
- 기존 E2E 3개(customer detail, customer follow-up, mobile customer-listing)를 타임라인 event locator 기반으로 변경. PR CI #53270044109 success: Node 81/81, Vite, Chromium 19/19, PostgreSQL RLS/SQL success.
- PR #43 squash merge. Main CI #53270182265 success; Pages deploy #53270182291 success.

### PR #44/#45/#46 — 공개 Pages smoke 정합성 수정
- 첫 remote smoke #53270281837은 앱/상황판 HTTP 200, 모바일 내비게이션까지 통과했으나 구형 '후속 연락 예정' 표시를 찾는 assertion에서 실패.
- PR #44: 후속 예약 표시를 timeline event 기준으로 변경. PR CI #53270532870 success. 병합 후 main SHA `55e5d26592dfe0e528622bf1528b8afdef13e984`.
- Remote smoke #53270710311은 통합 타임라인 렌더/상담/예약/매물 상태 이벤트를 확인한 뒤, 상태 이벤트 2개에 단일 strict locator waitFor를 사용한 오류를 발견.
- PR #45: 이벤트 개수 2개를 toHaveCount로 검증. PR CI #53270839907 success. 병합 후 main SHA `0f9dc448663afed5110f44a1ab8c35cdf1bb2507`.
- Remote smoke #53271042393은 HTTP 200, 모바일 메뉴, 통합 타임라인 상담/후속 예약/매물 상태까지 통과했으나 후속 완료 직후 남아 있던 구형 라벨 assertion을 발견.
- PR #46: 후속 완료 직후 assertion도 timeline follow-up-completed event 기준으로 변경. PR CI #53271244020 success. 병합 후 main SHA `c415cf9b21918d3b4da5eb988fb236a5f08fe974`.

### 최종 main·배포·원격 검증
- 최종 main CI #53271400821 success: Node 81/81, Vite production build, Chromium E2E 19/19, PostgreSQL RLS 13/13, invitation/authorization 13/13, adapter contract, migration assertions 6, atomic RPC 12, same-key concurrency, CAS, mutation probe/rollback success.
- Pages deploy #53271400734 success.
- 최종 원격 smoke #53271488006 success:
  - app root 및 /status.html HTTP 200, content-type text/html; charset=utf-8
  - mobile first render, nav focus/Escape/focus return
  - customer registration, consultation, follow-up schedule/completion, listing connection/status changes all visible in unified timeline
  - reload restores consultation, completed follow-up and listing history
  - listing workspace, desktop app, status page render
- PR #43/#44/#45/#46 모두 merged. 열린 PR 없음. Issue #1 open; #2/#24 closed.
- App URL: https://useformotor10.github.io/real-estate-office/ ; status: https://useformotor10.github.io/real-estate-office/status.html
- 제약 유지: $0, 합성 데이터만, 사용자 PC/로컬 접근 없음, 외부 연락 없음, 실제 Auth/JWT/PostgREST/유료 서비스 미연결. DB/RLS/SQL 변경 없음.
- 다음 POC: 상담 등록 시 특정 관심 매물을 선택 연결하고 상담·후속 연락 큐에서 해당 매물명과 현재 관심 상태를 함께 보여 상담 주제와 매물 맥락을 식별하도록 개선.



## 2027-01-02 — 상담 등록 관심 매물 연결 및 후속 연락 맥락 POC

### 시작 시점 점검
- 사용자가 지정한 main `bcd60b1c1dcd635eb073b487bb88fea7fbf0ce86` 확인. docs/STATUS.md, docs/WORKLOG.md, docs/CONVERSATION-PROTOCOL.md, AGENTS.md, Issue #1, 열린 PR 및 최신 Actions를 확인.
- 기존 고객 업무 흐름: 고객별 관심 매물은 별도 연결 패널에서 관리하고 상담/후속 연락 레코드에는 매물 참조가 없어 상담 주제와 매물 맥락이 분리됨.
- 범위: 상담 등록 시 고객에게 이미 연결된 관심 매물 중 하나를 선택하고, 상담 타임라인/후속 연락 큐에 매물명과 현재 상태를 표시. $0, 합성 데이터만, 사용자 PC/로컬 접근 없음, 외부 연락 없음, 실제 Auth/JWT/PostgREST/유료 서비스 미연결. DB schema/RLS/SQL 변경 없이 기존 PostgreSQL CI 유지.

### PR #48 — 상담 관심 매물 연결
- PR: https://github.com/useformotor10/real-estate-office/pull/48. Feature merge SHA: `ae9cfc2f2adb361868336f6e44b3b1e778d36380`.
- `src/customers.js`: createConsultation이 선택 listingId를 상담 객체에 보존하고, 제공된 실제 listing ID 집합에 포함되지 않은 참조는 거부. listingId가 없는 기존 상담은 기존 구조대로 유지.
- `src/CustomerWorkspace.jsx`: 상담 등록 폼에 '관심 매물 (선택)'을 추가. 선택 고객에게 연결된 활성 관심 매물만 제공하고, 고객 변경/상담 폼 재열기 시 이전 선택을 초기화. 기존 고객 연결이 없어도 상담 등록 가능.
- `src/customerTimeline.js`: 상담/후속 예약/후속 완료 이벤트 설명에 연결 매물명과 현재 관심 상태를 추가. 매물 참조가 없거나 누락된 경우 안전한 fallback 유지.
- 후속 연락 큐에 매물명/현재 관심 상태 표시. 연결 매물이 없는 기존 상담은 '연결 매물 없음'으로 표시.
- Node 도메인 테스트에서 유효 listing ID 보존 및 무효 listing ID 거부를 확인. Chromium E2E에서 고객 생성 → 기존 관심 매물 연결 → 상담 시 매물 선택 → 타임라인/후속 큐 확인 → 후속 완료 → 새로고침 복원을 검증.
- PR #48 CI #53282533822 success: Node 81/81, Vite production build, Chromium E2E 19/19, PostgreSQL RLS/SQL success. 초기 E2E 18/19는 enriched timeline의 exact text assertion 오류였고, 이벤트 locator 기반 포함 검사로 수정 후 전체 통과.
- PR #48 squash merge 후 main CI #53282643079 success, Pages deploy #53282643061 success.

### PR #49 — 공개 Pages smoke 표현 정합성 수정
- 첫 원격 smoke #53282714747: 앱 root 및 /status.html HTTP 200, 모바일 첫 렌더/내비게이션 포커스 검증 통과. 상담 이벤트 텍스트에 매물 맥락이 추가된 것을 반영하지 못한 exact text assertion에서 실패.
- PR #49: https://github.com/useformotor10/real-estate-office/pull/49. 이벤트 locator의 포함 검사로 저장 직후/새로고침 이후 assertion을 수정하고, 고객 선택 뒤 locator 사용 순서를 조정. 테스트 스크립트만 변경.
- PR #49 CI #53282975491 success. PR #49 squash merge SHA 및 최종 main: `7c5d2dca55dc8bcf675908acc1b155d563a80b94`.

### 최종 main·배포·원격 검증
- 최종 main CI #53283091716 success: Node 81/81, Vite production build, Chromium E2E 19/19, PostgreSQL RLS 13/13, invitation/authorization 13/13, adapter contract, migration assertions, atomic RPC 12, same-key concurrency, CAS, mutation probe/rollback success.
- Pages deploy #53283091669 success.
- 최종 공개 Pages remote smoke #53283153958 success:
  - 앱 root와 /status.html HTTP 200, content-type text/html; charset=utf-8
  - 모바일 앱 첫 렌더, 내비게이션 focus/Escape/focus return
  - 합성 고객 등록 및 관심 매물 연결, 상담 등록 시 관심 매물 선택
  - 통합 타임라인의 상담/후속 예약/매물 이력 및 후속 연락 큐의 매물 맥락 표시
  - 후속 연락 완료 및 새로고침 후 상담/완료/관심 매물 상태 복원
  - 매물 workspace, 데스크톱 앱, 공개 상황판 렌더
- PR #48/#49 모두 merged. Issue #1 open 유지(실제 Auth/JWT/PostgREST/server persistence 후속), #2/#24 closed.
- App URL: https://useformotor10.github.io/real-estate-office/ ; status: https://useformotor10.github.io/real-estate-office/status.html
- 제약 유지: $0, 합성 데이터만, 사용자 PC/로컬 접근 없음, 외부 연락 없음, 실제 Auth/JWT/PostgREST/유료 서비스 미연결. DB schema/RLS/SQL 변경 없음.
- 다음 우선순위: 고객 타임라인 기간/유형 필터 및 모바일 가독성 개선. 실제 서비스 전환은 Issue #1 비용/보안/권한 검토 후 별도 승인.


## 2027-01-02 — 문서/상황판 PR #50 최종 배포 및 SHA 구분
- PR #50 문서/상황판 병합 SHA: `12b654010333bafa79b5ec3b125096e884a9a175`. docs/STATUS.md, docs/WORKLOG.md, public/status.html 반영.
- PR #50 main CI #53283490562 success; Pages deploy #53283490560 success; 문서 반영 후 공개 Pages smoke #53283593148 success.
- 문서 배포 후 앱 root 및 /status.html HTTP 200, text/html; charset=utf-8. Chromium 모바일 첫 렌더/메뉴 focus/Escape/focus return, 상담-매물 통합 타임라인, 후속 연락 완료/새로고침 복원, 매물 workspace, 데스크톱 앱/상황판 렌더 통과.
- SHA 의미 혼동 방지: 기능 코드 main SHA는 PR #49 포함 `7c5d2dca55dc8bcf675908acc1b155d563a80b94`, PR #50 문서/상황판 merge SHA는 `12b654010333bafa79b5ec3b125096e884a9a175`. 이후 문서 변경은 기능 코드 SHA와 분리해 표기.


## 2027-01-02 — 지도 공급자 비교 및 제품 결정 기록
- 사용자 질문에 따라 네이버 지도, 카카오맵, Google Maps를 국내 부동산 중개 업무 기준으로 비교했다.
- 결론: 네이버 지도 1순위(국내 매물 위치/주소/거리뷰), 카카오 2순위(국내 대체 공급자), Google 3순위(글로벌 확장 후보). 동시 다중 지도 엔진 도입은 보류하고 provider adapter 구조를 채택한다.
- 지도 마커 → 매물 상세 → 고객 관심 매물/상담 이력 연결을 향후 업무 흐름으로 정의했다.
- 비용·보안 경계: $0, 무료량 초과 금지, 계정별 무료량/대표 계정 조건 재확인, 키 미설정 시 실제 API 호출 금지, 비밀키 저장소/브라우저 노출 금지, 합성 데이터만.
- 실제 지도 SDK/API 연결은 아직 구현하거나 검증하지 않았다. 후속 추적 이슈: https://github.com/useformotor10/real-estate-office/issues/52
- 공식 참고: https://www.ncloud.com/product/applicationService/maps · https://navermaps.github.io/maps.js.ncp/docs/tutorial-2-panorama.html · https://apis.map.kakao.com/ · https://mapsplatform.google.com/pricing/

## 2027-01-02 — 지도 API 사용량·API-free 범위·대화창 버튼 의미 명확화
- 사용자 요청: API 사용량을 토큰이 아닌 실제 사용 행동(지도 몇 번 열기/주소 몇 건 변환 등)으로 설명, 관련 기술 판단을 매번 GitHub에 기록, '버튼'은 앱 버튼이 아니라 ChatGPT 대화창 버튼임을 명확히 함.
- 공식 문서 재확인: Naver 대표 계정 무료량 Dynamic Map 월 6,000,000, Geocoding/Static Map 월 3,000,000, Directions 5 월 60,000. Kakao 웹 SDK 일 300,000, 지도 REST 일부 일 100,000, 최초 활성화 앱 제한. Google Dynamic Maps 월 10,000, Street View SKU별 10,000/5,000. 단위는 각 서비스별 공식 카운터 기준이며 UI 동작과 1:1 대응을 과장하지 않음.
- 결정: Google Maps는 국내 POC 필수 아님. API 없이 네이버 지도 외부 링크를 열 수 있으므로 이를 먼저 구현한다. 앱 내부 지도/마커/자동 주소→좌표/내장 거리뷰는 API 키와 무료량 hard limit 검증 이후.
- ChatGPT 응답 제어 버튼 4종(상황판, 사이트 접속, 다음 대화 복사, 다음 작업 적용)을 앱 내부 UI와 구별해 정의.
- 문서: docs/MAP-USAGE-AND-API-FREE-PLAN.md 추가. docs/STATUS.md, docs/DECISIONS.md, docs/CONVERSATION-PROTOCOL.md, public/status.html 반영.
- 이번 변경은 문서/기준만이며 앱 코드, 지도 API, 사용자 계정 설정, 배포는 변경하지 않음. PR #53에 반영하고 CI/Pages 결과는 별도 확인.

## 2027-01-02 — 네이버 지도 API-free 외부 링크 구현
- 시작 상태 확인: main `46e965dad3d27ce748ac68e5d2094fe1f5fb7d6c`; PR #53 open/mergeable, docs-only였던 지도 공급자 평가 PR에 기능을 함께 포함. AGENTS.md, STATUS, WORKLOG, CONVERSATION-PROTOCOL, package scripts, App/CustomerWorkspace/기존 listing/customer E2E를 확인.
- 구현: `src/mapLinks.js` 공통 URL helper. 유효 주소를 우선하고 주소가 없으면 유효한 위도/경도 쌍을 검증해 좌표 문자열 검색 URL을 생성. 주소와 좌표가 모두 없거나 좌표 범위를 벗어나면 null.
- UI: 매물 목록 행에 '지도 열기', 고객 상세의 관심 매물 카드에 '네이버 지도 열기'. 위치가 없으면 disabled 안내 문구만 표시. HTTPS 새 탭 + noopener/noreferrer.
- 테스트 추가: `tests/mapLinks.test.js` 4개 케이스, `tests/e2e/listings.spec.js` 지도 링크 속성 및 위치 누락 UI, `tests/e2e/customer-detail-interest-history.spec.js` 고객 관심 매물 링크 및 390px 모바일 viewport 가시성.
- 스타일: `src/style.css`, `src/CustomerWorkspace.css`에 링크 가독성/키보드 focus-visible 처리.
- 기존 고객/상담/후속 연락/타임라인 및 RLS SQL은 수정하지 않음. npm test/build/Playwright는 GitHub Actions CI에서 실행 예정; 현재 결과는 pending이므로 통과 주장 금지.
- API 호출/SDK/키/네이버 클라우드 계정 불필요. $0 유지, 합성 데이터만. 지도 링크 URL 자체는 Naver search page로 향하며 외부 네트워크 테스트는 기존 E2E host allowlist 때문에 수행하지 않음. 좌표 입력 UI는 아직 미구현.
- GitHub branch: `docs/map-provider-evaluation-issue-52`; PR #53. Pages deploy and public smoke not run/verified for this branch. Merge/deploy remains pending CI.

## 2027-01-02 — 네이버 지도 API-free 링크 POC 구현·수정·배포 검증
- main 시작 SHA `46e965dad3d27ce748ac68e5d2094fe1f5fb7d6c`, PR #53 문서 전용 상태 및 관련 코드/테스트/AGENTS 확인.
- 코드: `src/mapLinks.js` URL helper 추가. `src/App.jsx` 매물 목록, `src/CustomerWorkspace.jsx` 고객 상세 관심 매물에 링크. `src/style.css`, `src/CustomerWorkspace.css` 링크 스타일과 focus-visible. `tests/mapLinks.test.js` 4개 helper 테스트, listing/customer E2E 보강.
- 첫 CI에서 JSX accessible-label의 닫는 중괄호 누락이 발견되어 build 실패. Actions 로그에서 정확한 오류 위치를 확인하고 `src/CustomerWorkspace.jsx`를 수정. 수정 SHA `be2e83d80e24b7c02db3181d20d9b066903a93a7`에서 build/database-rls 모두 성공.
- PR #53 squash merge SHA/main SHA `76ccfaa53c1ba156f9483c211bfb6533cc006b0c`.
- main CI #53294409497 success: Node 85/85, Vite production build, Playwright Chromium 20/20; PostgreSQL RLS 13/13, invitation/auth 13/13, migration 6, atomic RPC 12, concurrency/CAS/mutation rollback 성공.
- Pages deploy #53294409581 success. 공개 smoke #53294480013 success: app/status HTTP 200; mobile first render/navigation; customer-consultation-follow-up history workflow; listing workspace; desktop status page render.
- PR 중간 실패는 최종 수정 후 전체 성공으로 해소. 최종 PR merge 및 배포 완료. 이후 STATUS/WORKLOG/public status에 검증된 결과를 기록.
- 미검증: 실제 네이버 앱/웹에서 사용자 기기별 링크 실행 및 좌표 문자열의 정확한 지도 핀 해석은 직접 확인하지 않음. 현재 POC에는 좌표 입력 UI가 없으므로 주소 기반 링크가 일반 사용 경로.
- $0, 합성 데이터, no local access, no external contact, no API keys/accounts, no real customer data maintained.

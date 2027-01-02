## 2027-01-02 — 선택적 매물 좌표 입력 POC 병합·배포 검증 완료 (최신)
- 시작 main SHA: 993417bb2653a3cd6f9cc107dd85d0f0ee349b50. Issue #52, 기존 네이버 API-free 링크, 매물 도메인/저장소, 고객 관심 매물, 운영 문서 및 CI/Pages smoke 경로를 확인.
- PR #54 https://github.com/useformotor10/real-estate-office/pull/54 squash merge 완료. 기능 코드 merge SHA: 55fbc0c0c2f69a32df7f48e5368f2fab42eb7a82.
- 매물 등록/수정 화면에 선택적 위도·경도 입력을 추가. 주소 없이 좌표만 저장할 수 있고 편집 화면에서 기존 좌표 복원. 좌표는 숫자로 정규화해 office-scoped mock listing 저장소에 보존.
- 검증: 위도 -90~90, 경도 -180~180. 둘 다 입력하거나 둘 다 비워야 함. 잘못된 숫자/범위 초과/한쪽 누락은 저장 거부. 좌표 없는 구형 레코드는 null로 호환. 주소와 좌표가 모두 있으면 지도 링크는 주소 우선, 주소가 없으면 좌표 검색 URL fallback.
- Node tests 89/89, Vite production build 성공, Chromium E2E 22/22. E2E는 좌표 전용 등록·수정·저장, 범위/쌍 오류, 위치 정보 누락, 390px 입력 UI, 고객 관심 매물 좌표 링크와 기존 고객/상담/후속 연락 복원 흐름을 확인.
- main CI #53296088915 success. PostgreSQL RLS 13/13, 초대/권한 13/13, adapter contract, migration assertions 6, atomic listing RPC 12, 동일 키 동시성, CAS, mutation probe/rollback 성공. SQL schema/RLS/migration은 변경하지 않음.
- Pages deploy #53296088918 success. 공개 smoke #53296183804 success: 앱 / 및 /status.html HTTP 200 (text/html; charset=utf-8), 모바일 첫 렌더/메뉴 포커스/Escape 복귀, 좌표 전용 매물 등록·지도 링크·모바일 폼, 고객 관심 매물 좌표 링크 모바일 표시, 고객/상담/후속 연락/타임라인/새로고침 복원, 데스크톱 앱·상황판 렌더.
- 초기 PR E2E 2회 실패는 각각 모바일 테스트의 진입 순서 오류 및 테스트 시점의 viewport/숨김 메뉴 접근 문제로 확인 후 수정. 최종 PR CI와 main CI 모두 전체 성공. 기능 오류로 남은 실패 없음.
- 제약: $0, 합성 데이터만, API 키/SDK/Naver Cloud/외부 지도 API/유료 서비스 미사용. 외부 지도는 URL 생성만 검증하며 실제 Naver 지도 좌표 핀 해석 및 사용자 기기의 앱 전환은 별도 미검증. 사용자 PC/로컬 접근 및 외부 연락 없음.
- Issue #52는 지도 SDK/내부 지도/마커/Geocoding/거리뷰가 미구현이므로 open 유지. 이번 작업은 좌표 입력과 API-free 외부 링크를 완성한 범위.

## 2027-01-02 — 선택적 매물 좌표 입력 PR #54 진행 중 (검증 대기)
- 시작 main SHA: `993417bb2653a3cd6f9cc107dd85d0f0ee349b50`; Issue #52와 최신 지도 링크 POC, 매물 도메인/저장소, 고객 관심 매물 연결, CI/Pages smoke 경로를 확인.
- PR #54: https://github.com/useformotor10/real-estate-office/pull/54 — `feat/listing-coordinate-input`.
- 매물 등록/수정 폼에 선택적 위도·경도 입력을 추가. 주소 없이 좌표만 저장 가능하며 주소가 있으면 네이버 지도 링크 생성 시 주소 우선.
- 도메인 검증: 위도 -90~90, 경도 -180~180, 숫자/범위 검사, 둘 다 입력 또는 둘 다 비움. 한쪽 누락 및 잘못된 좌표는 저장 거부. 기존 데이터에 좌표 필드가 없어도 null로 정규화.
- 테스트 추가: 좌표 경계/오류/쌍 누락/주소 우선 단위 테스트, 390px 모바일 폼·좌표 전용 등록/수정·저장·지도 링크 E2E, 고객 관심 매물의 좌표 링크 E2E. 공개 Pages smoke에도 좌표 전용 매물 등록→고객 연결→모바일 링크 검증을 추가.
- 기존 고객/상담/후속 연락 코드와 PostgreSQL schema/RLS/atomic SQL은 수정하지 않음. 기존 CI 회귀 유지.
- 이 문서 작성 시점: PR CI, merge, Pages deploy, 공개 smoke 결과 대기. 통과 전 완료로 판정하지 않는다.
- 제약: $0, 합성 데이터만, API 키/SDK/Naver Cloud/유료 서비스 미사용, 외부 요청은 기존 Pages host 허용 범위 외 차단, 사용자 PC/로컬 접근 및 외부 연락 없음.

## 2027-01-02 — 상담 등록 관심 매물 연결 및 후속 연락 맥락 POC 완료 (최신)
- 시작 main SHA: `bcd60b1c1dcd635eb073b487bb88fea7fbf0ce86`. docs/STATUS.md, docs/WORKLOG.md, docs/CONVERSATION-PROTOCOL.md, AGENTS.md, Issue #1, 열린 PR/Actions를 확인.
- PR #48 기능 구현 및 main squash merge: `ae9cfc2f2adb361868336f6e44b3b1e778d36380`. 상담 등록 폼에서 선택 고객의 기존 관심 매물을 선택해 상담 레코드에 listingId를 보존. 미연결 상담도 허용하며 고객 변경 시 선택값 초기화. 사용 가능한 listing ID가 아니면 저장을 거부.
- 타임라인의 상담/후속 예약/후속 완료 이벤트에 매물명과 현재 관심 상태를 추가. 후속 연락 큐에도 매물명과 현재 관심 상태를 표시하고, 미연결 상담은 '연결 매물 없음'으로 명시. 기존 listingId가 없는 상담 데이터는 그대로 읽고 표시.
- Node domain test, Chromium E2E, Pages smoke를 확장. 상담 등록 시 관심 매물 선택, 저장, 타임라인/후속 큐 맥락, 완료 처리, 새로고침 복원을 검증.
- PR #48 CI #53282533822 success: Node 81/81, Vite production build, Chromium E2E 19/19, PostgreSQL RLS/SQL job success. 초기 E2E는 타임라인 설명에 매물 맥락이 추가된 뒤 exact text locator가 구형 문구를 기대해 18/19였고, 이벤트 locator의 포함 검사로 수정 후 19/19 통과.
- PR #48 merge 후 main CI #53282643079 success, Pages deploy #53282643061 success. 첫 공개 smoke #53282714747은 앱/상황판 HTTP 200 및 모바일 검증까지 성공했으나 상담 메모 exact text assertion이 추가된 매물 맥락을 반영하지 못해 실패.
- PR #49 smoke assertion 수정 병합 SHA: `7c5d2dca55dc8bcf675908acc1b155d563a80b94`. 저장 직후/새로고침 후 상담 이벤트를 이벤트 locator의 포함 검사로 바꾸고, 고객 선택 후 locator 선언 순서를 바로잡음.
- 최종 PR #49 CI #53282975491 success. 최종 main CI [#53283091716](https://github.com/useformotor10/real-estate-office/actions/runs/53283091716) success: Node 81/81, Vite production build, Chromium E2E 19/19, PostgreSQL RLS 13/13, invitation/authorization 13/13, adapter contract, migration assertions, atomic RPC 12, same-key concurrency, CAS, mutation probe/rollback success.
- 최종 Pages deploy [#53283091669](https://github.com/useformotor10/real-estate-office/actions/runs/53283091669) success. 최종 공개 원격 smoke [#53283153958](https://github.com/useformotor10/real-estate-office/actions/runs/53283153958) success:
  - 앱 root 및 `/status.html` HTTP 200, content-type `text/html; charset=utf-8`
  - 모바일 첫 렌더, 메뉴 포커스/Escape/포커스 복귀
  - 합성 고객 등록 및 기존 관심 매물 연결, 상담 등록 시 관심 매물 선택
  - 상담/후속 예약 이벤트와 후속 연락 큐에 매물명·관심 상태 표시
  - 후속 연락 완료, 새로고침 후 상담/후속 완료/매물 상태 이력 복원
  - 매물 workspace, 데스크톱 앱, 공개 상황판 렌더
- PR #48/#49 기능·smoke 코드 병합 완료. 최종 기능 코드 SHA: `7c5d2dca55dc8bcf675908acc1b155d563a80b94`. 문서/상황판 PR #50 merge SHA: `12b654010333bafa79b5ec3b125096e884a9a175`. Issue #1 open; #2/#24 closed.
- 제약 유지: $0, 합성 데이터만, 사용자 PC/로컬 접근 없음, 외부 연락 없음, 실제 Auth/JWT/PostgREST/유료 서비스 미연결. DB schema/RLS/SQL 변경 없음. 기존 PostgreSQL RLS/SQL CI 유지.
- 다음 POC 우선순위: 고객 활동 타임라인 기간/유형 필터와 모바일 가독성 개선. 실제 Auth/JWT/provider 및 서버 저장/다중 기기 동기화는 Issue #1 범위로 유지하며 비용·보안·계정 권한 검토 전 연결 금지.



# REAL OFFICE 진행 상황

## 2027-01-02 — 고객 상담·후속 연락·관심 매물 통합 타임라인 POC 완료 (최신)
- 시작 main SHA: `31a45e787788adf769c6c3c0e385b0a2db38512a`. 관련 문서/AGENTS, Issue #1, 열린 PR/Actions를 시작 시점에 확인.
- 기능 PR #43 병합 SHA: `fabf2d0d9bf8a266d4fabc0c90efd163222d31e2`. 고객 상세에 상담, 후속 연락 예약/완료, 관심 매물 연결 및 상태 변경을 하나의 실제 발생 시각 기준 내림차순 타임라인으로 통합.
- PR #44/#45/#46은 원격 Pages smoke의 구형 표시 문구 및 strict locator 가정을 새 타임라인 이벤트 기준으로 수정하고 병합. 최종 현재 main SHA: `c415cf9b21918d3b4da5eb988fb236a5f08fe974`. 열린 PR 없음.
- 최종 main CI [#53271400821](https://github.com/useformotor10/real-estate-office/actions/runs/53271400821) success: Node 81/81, Vite production build, Chromium E2E 19/19, PostgreSQL RLS 13/13, invitation/authorization 13/13, adapter contract, migration assertions 6, atomic RPC 12, 동일 키 동시성, CAS, mutation probe/rollback success.
- Pages deploy [#53271400734](https://github.com/useformotor10/real-estate-office/actions/runs/53271400734) success. 최종 공개 원격 HTTP/Chromium smoke [#53271488006](https://github.com/useformotor10/real-estate-office/actions/runs/53271488006) success:
  - 앱 `/` 및 `/status.html` HTTP 200, content-type `text/html; charset=utf-8`
  - 모바일 첫 렌더, 메뉴 열기/닫기, Escape와 포커스 복귀
  - 고객 등록, 상담 저장, 후속 연락 예약 및 완료, 관심 매물 연결 및 두 번의 상태 변경을 통합 타임라인에서 확인
  - 새로고침 후 상담·후속 완료·매물 상태 변경 이력 복원
  - 매물 화면, 데스크톱 앱, 공개 상황판 렌더
- 타임라인 이벤트: 상담 기록, 후속 연락 예약, 후속 연락 완료, 관심 매물 연결, 관심 매물 상태 변경. 실제 이벤트 발생 시각 기준 최신순이며 매물명/상태 전이/상담 메모/후속 예정일을 표시.
- 현재 매물 상태 변경 컨트롤은 관심 매물 현황 패널에 유지. 연결/변경 이력은 타임라인에 단일화. 기존 history 누락 데이터는 legacy 연결 이벤트로 보완하며 localStorage 기존 데이터 구조의 파괴적 마이그레이션 없음.
- PR #43 초기 CI에서 구형 텍스트를 찾던 세 E2E가 실패해 timeline locator로 변경. PR #44/#45 원격 smoke에서 옛 후속 연락 문구와 복수 상태 이벤트 strict locator를 차례로 발견해 수정했고, PR #46에서 완료 처리 직후 남아 있던 구형 라벨도 수정. 최종 CI 및 remote smoke 모두 통과.
- 앱 URL: https://useformotor10.github.io/real-estate-office/ · 상황판: https://useformotor10.github.io/real-estate-office/status.html
- 제약 유지: $0, 합성 데이터만, 사용자 PC/로컬 접근 없음, 외부 연락 없음, 실제 Auth/JWT/PostgREST/유료 서비스 미연결. DB schema/RLS/SQL 변경 없음. Issue #1은 실제 Auth/JWT/PostgREST/서버 저장 후속으로 open, #2/#24 closed.
- 다음 POC: 상담 등록 시 특정 관심 매물을 연결할 수 있게 해 상담·후속 연락 기록이 어느 매물에 관한 것인지 고객 타임라인과 후속 연락 큐에서 바로 식별하도록 개선.


## 2027-01-02 — 고객 상세 관심 매물·연결 이력 POC 개선 완료 (현재 기준)
- 앱 기능 코드 SHA: `c059525c4fbf4f46e66e2308101d5220540f3c12` (PR #39). Pages smoke 수정 main SHA: `8b19011af2b078cc2a5416f053ae217587349a64` (PR #40). PR #41 문서/상황판 기준 main SHA: `b57efd14102e5b5882a2c3034d64cacfa4bbcdd6`.
- PR #39 CI #53210779527 success: Node 78/78, Vite production build, Chromium E2E 19/19, PostgreSQL RLS/SQL job success.
- PR #40 CI #53211118078 success: Pages smoke script syntax, Node 78/78, Vite, Chromium E2E 19/19, PostgreSQL RLS/SQL job success.
- 최종 main CI #53211240333 success: Node 78/78, Vite production build, Chromium E2E 19/19, PostgreSQL RLS 13/13, invitation/authorization 13/13, adapter contract, migration assertions 6, atomic RPC 12, same-key concurrency, CAS, mutation probe/rollback 모두 success.
- Pages deploy #53211240256 success. 공개 원격 Chromium smoke #53211300272 success:
  - 앱 `/` 및 `/status.html` HTTP 200, 모두 `text/html; charset=utf-8`
  - 모바일 앱 첫 렌더 및 메뉴 포커스/Escape/포커스 복귀
  - 합성 고객 등록 및 매물 연결, 관심 상태 `관심 → 방문 예정 → 검토 중` 변경 이력 표시
  - 새로고침 후 관심 상태/변경 이력, 상담/후속 연락 완료 복원
  - 매물 workspace, 데스크톱 앱, 공개 상황판 렌더
- 고객 상세: 연결 매물명·유형·거래·가격·주소, 현재 관심 상태, 상태 변경 타임라인을 상담 이력과 같은 상세 화면에 표시. 상태는 관심/문의/방문 예정/검토 중/보류/계약 완료/관심 종료 지원.
- 연결 관리 패널과 고객 상세는 office-scoped localStorage event로 동기화. 연결 종료는 물리 삭제하지 않고 `관심 종료`와 시각을 이력으로 보존하며, 상세에서 다시 상태 전환 가능.
- 초기 원격 smoke #53210971462는 HTTP 200 및 업무 흐름 중 관심 상태 변경까지 통과했으나, 스크립트의 Playwright `expect` import 누락으로 마지막 복원 assertion에서 실패. PR #40에서 import를 수정했고 최종 smoke #53211300272 전체 통과.
- 앱 URL: https://useformotor10.github.io/real-estate-office/ · 상황판: https://useformotor10.github.io/real-estate-office/status.html
- POC 한계: mock 로그인 + 사무소별 browser localStorage. 서버 동기화·백업·실제 Auth/JWT/PostgREST·실고객 운영·외부 광고 게시/결제·실제 문자 발송 미지원. 실제 Android/iOS 기기 및 스크린리더 검증은 미실시.
- 제약: $0, 합성 데이터만, 사용자 PC/로컬 접근 없음, 외부 연락 없음, 실제 Supabase/Auth/JWT 및 유료 서비스 연결 없음. DB schema/RLS/SQL 변경 없이 기존 PostgreSQL CI 유지.
- Issue #1 실제 Auth/JWT/PostgREST/서버 데이터 경계는 후속으로 open 유지. Issue #2 상황판 배포 및 HTTP smoke 완료, Issue #24 앱 POC/고객·상담 흐름 완료 상태 유지.

> 기준일: 2027-01-02  
> 저장소: useformotor10/real-estate-office · Public  
> 원칙: 사용자 지출 $0, 합성 데이터만, 사용자 PC/로컬 접근 없음, 외부 연락 없음.
## 2026-12-26 — POC 우선 전환 및 작업 브랜치 진행
- 기준 main: `deb5f8da81f8b3879f1399887c954d8b5a1e0d8b` (PR #29 merge). 시작 시점 열린 이슈: #1, #2. 진행 중인 PR 없음.
- 제품 판단: 실제 고객 검증용 POC 배포와 고객·상담 핵심 흐름을 최우선으로 한다. 신규 운영 보안 확장은 동결하되 기존 RLS/SQL/atomic mutation CI 및 회귀 테스트는 유지한다.
- 신규 Issue #24: 실제 앱 POC 무료 배포 + 고객/상담 흐름. Issue #2는 상황판 전용으로 분리 유지.
- 작업 브랜치: `feat/poc-first-deploy-customer-workflow`.
- 구현 완료(PR #25 검증): 고객 등록/검색, 사무소별 localStorage 분리, 고객별 상담 기록 및 후속 연락 예정일, Node/Playwright 테스트, GitHub Pages 자동 배포 workflow.
- POC 한계: mock 로그인/localStorage 저장이며 서버 동기화·백업·실고객 데이터 운영 불가. 실제 배포 URL 미확정. PR #25 고객/상담 POC 기능 및 PR #26/27 배포 workflow·차단 문서 main 반영 완료. main CI #51865482358 success. Pages deploy #51865482354는 GitHub 통합의 Pages site 생성 권한 부족(Resource not accessible by integration)으로 configure-pages 단계 실패. 사용자 1회 설정: Settings → Pages → Build and deployment → Source = GitHub Actions. 사용자 1회 설정 필요: Settings → Pages → Build and deployment → Source = GitHub Actions.
- PR #25 merge 후 main CI #51865009851 및 최종 main CI #51865482358 success. PR #25: Node 70/70, Chromium E2E 15/15, Vite build, PostgreSQL RLS/초대/atomic RPC/동시성/CAS/mutation probe success. Pages 배포는 GitHub 저장소 설정 권한으로 차단.
- 다음 우선순위: PR CI 실행/수정 → main merge → Pages 배포 성공 확인 → 앱 URL 접속 검증 → 고객·상담 업무 흐름 추가 개선.

## 현재 단계
**POC / 제품 기반 구축 — 무료 테스트 가능한 업무 흐름과 데이터 격리 기반을 만드는 단계**

## 큰 그림
REAL OFFICE는 부동산 중개사무소가 매물·고객·상담·광고·직원 업무를 한 곳에서 관리하는 모바일/PC 통합 웹앱이다.
1. 실제 중개 업무의 매물/업무 흐름과 UI 완성.
2. 합성 데이터로 반복 테스트할 수 있는 테스트 하네스와 CI 구축.
3. 인증·사무소 분리·역할별 권한·서버 저장 구현 및 자동 검증.
4. 고객/상담/광고 이력과 운영 로그 연결.
5. 외부 연동은 무료·공식 권한·법적 조건이 확인된 범위만 구현. 아니면 mock 유지.
6. 보안, 복구, 개인정보, 사용성을 확인한 후 단계적 공개 판단.

## 기능 현황
| 영역 | 상태 | 비고 |
|---|---|---|
| React + Vite 기본 앱 | 부분 완료 | 초기 UI, CI 빌드 성공 |
| 매물 목록/검색/필터 | 브라우저 E2E 검증 완료 | 매물명·ID·주소·담당자 검색, 상태 필터 및 조합 검색을 Chromium에서 검증 |
| 매물 등록/수정/삭제/상태 변경 | 브라우저 E2E 검증 완료 | 66개 Node 테스트 + 14개 Chromium E2E 통과. localStorage 복원/쓰기 실패 및 모바일 매물 조작/키보드 접근성 확인 |
| 모바일/PC 레이아웃 | 모바일 Chromium E2E 검증 완료 | 390×844 viewport에서 목록 가로 스크롤, 조회, 상태 변경, 키보드 수정/삭제 및 접근성 이름 검증. 실기기 검증은 별도 |
| 로그인/직원 계정 | 앱 전체 mock 세션 보호 main 반영 완료 | 미인증 시 모든 업무 화면 차단, 로그아웃/세션 만료 시 로그인 복귀. 실제 Supabase Auth 미연결 |
| 사무소별 데이터 격리 | CI 검증 완료 | PostgreSQL 16 + RLS 13개 + 초대/역할 RPC 13개 + atomic listing RPC 12개 + 동시 idempotency/CAS + mutation probe. 실제 Supabase 미연결 |
| 사무소별 매물 데이터 범위 | mock RPC 권한·SQL 계약 호환성 테스트 완료 | 사무소별 localStorage mock + SQL atomic create/update/delete RPC CI 검증. 실제 Auth/JWT provider 연결 및 다중 기기 운영은 미구현 |
| 고객/상담 관리 | POC 구현 및 기존 E2E 검증 | 고객 등록/검색, 상담 이력, 후속 연락일. 사무소별 localStorage이며 서버 동기화/백업 미지원 |
| 고객-매물 연결·관심 상태/이력 | POC 구현 및 CI 검증 완료 | 고객 상세에서 매물 요약·관심 상태·변경 타임라인 표시, 연결 종료 이력 보존, 상세/관리 패널 동기화. Node/Chromium 및 원격 Pages smoke 통과. PR #39 merged |
| 광고 상태/이력 | POC 구현 및 CI 검증 완료 | 광고 준비/광고중/광고중지/종료, 상태 변경 from/to·메모·시각 기록, 사무소별 localStorage. 외부 게시/결제 없음. PR #29 merged |
| 실제 문자 발송 | 보류 | 초안/시뮬레이션부터 |
| 지도/로드뷰/건축물대장 | 조사 전 | 무료 공식 API/약관 확인 전 호출 금지 |
| 네이버 부동산 등록/해제 | 미검증 | 공식 권한 확인 전 자동화 가정 금지 |
| 웹 배포 | GitHub Pages 공개 배포 및 원격 검증 완료 | 앱/상황판 HTTP 200, 모바일/데스크톱 Chromium smoke 성공. $0 무료 Pages 범위 |

## 비용 및 접근 제약
- 유료 플랜·유료 API·유료 애드온·사용량 초과 과금 금지.
- GitHub Actions 공개 저장소 표준 러너를 기본 자동 테스트 환경으로 활용.
- Cloudflare Pages Free는 배포 후보이며 무료 빌드 한도 내에서만 사용.
- 실제 Supabase 프로젝트는 생성/연결하지 않는다. 사용 검토가 필요해도 $0 무료 한도·계정 권한·보안 검토와 사용자 승인 전에는 연결하지 않는다.
- Codespaces는 선택적 클라우드 편집환경. 월 무료 core-hour가 제한적이므로 상시 테스트에 의존하지 않음.
- 실고객 정보·전화번호·계약정보·비밀키는 Public 저장소/테스트에 넣지 않음.
- 로컬 설치/사용자 PC 접근/외부인 연락은 하지 않음.

## 검증 상태
- 최신 Node 테스트 81/81: main CI #53271400821 (2027-01-02)에서 성공. 고객 통합 활동 타임라인 이벤트 정렬·legacy fallback 테스트 포함. 기존 매물/Auth/SQL 계약 및 Mock/Atomic Repository 공통 CRUD·idempotency·version parity, 고객 관심 상태/이력 도메인 테스트 포함.
- Playwright Chromium E2E 19/19: 기존 인증/매물/고객/광고 흐름, 모바일 메뉴 접근성, 신규 고객 연결, 상담·후속 연락 예약/완료·관심 매물 연결/상태 변경 통합 타임라인 및 새로고침 복원 검증.
- 모바일 테스트는 390×844 viewport에서 목록 가로 스크롤 컨테이너의 키보드 포커스/스크롤, 검색, 상태 변경, Enter 키 수정/저장/삭제, 폼 Tab 이동 및 상태/수정/삭제 컨트롤의 접근성 이름을 확인한다.
- 매물 화면에 수정/삭제 동작 연결, 삭제 전 확인, 폼 검증 오류 표시. 데이터는 기존처럼 브라우저 localStorage에만 저장되며 서버 공유/백업은 미구현.
- 모바일 접근성 커밋 `178c009fc5f29e097091a7c3b972c1142814b0a5`의 [GitHub Actions run #50592280642](https://github.com/useformotor10/real-estate-office/actions/runs/50592280642)에서 `build`와 `database-rls` 모두 success. 로그에서 도메인 테스트 21개, production build, Chromium E2E 4/4(모바일 테스트 포함), PostgreSQL RLS 13개 및 mutation probe 통과를 확인.
- 새 CI workflow에 `database-rls` job 추가: 임시 PostgreSQL 16, Auth shim, schema → RLS migration → 13개 합성 데이터 테스트 순서.
- psql `ON_ERROR_STOP=1`로 SQL/검증 오류가 나면 job 실패. Mutation probe는 임시 SELECT 정책으로 B-owner의 A 매물 노출을 검증한 뒤 transaction rollback과 정책 제거를 확인하며, psql exit code 및 3개 marker를 함께 검사해 SQL 오류는 성공으로 처리하지 않음.
- 기본 RLS 13개 정상 시나리오 + mutation probe 검증 성공: [GitHub Actions run #50587269636](https://github.com/useformotor10/real-estate-office/actions/runs/50587269636)에서 `database-rls`와 `build` 모두 success. 13개 테스트 step과 mutation probe step 모두 success. Probe는 B-owner의 A 매물 노출 예상 실패 marker, transaction rollback 확인 marker, 완료 marker를 workflow에서 확인해야 통과.
- 이 검증은 PostgreSQL RLS/GRANT 테스트이며 Supabase Auth·PostgREST 전체 스택 또는 실제 Supabase 프로젝트 검증은 아님.
- Supabase migration 실제 적용 및 실프로젝트 API 테스트는 미실시.
- 배포: GitHub Pages 공개 URL 및 HTTP 200/Chromium 원격 smoke 확인 완료. 실제 기기/스크린리더 검증은 별도.
- 실고객 데이터 운영: 금지 상태 유지.

## 다음 우선순위 (POC 우선)
1. 상담 등록 시 연결된 관심 매물을 선택하고, 상담·후속 연락 큐에서 매물명/현재 관심 상태를 함께 표시해 상담 주제와 매물 맥락을 명확히 연결.
2. 고객 타임라인의 기간/유형 필터와 모바일 밀도·가독성을 합성 데이터로 검증. 실기기·스크린리더 검증은 별도 미실시 항목으로 유지.
3. 실제 Auth/JWT/provider, 서버 저장/다중 기기 동기화는 Issue #1 서비스 전환 범위로 유지. 비용·보안·계정 권한 검토 전 연결하지 않으며 기존 RLS/SQL CI는 유지.

## 주요 링크
- [GitHub 저장소](https://github.com/useformotor10/real-estate-office)
- [열린 이슈](https://github.com/useformotor10/real-estate-office/issues)
- [작업 기록](https://github.com/useformotor10/real-estate-office/blob/main/docs/WORKLOG.md)
- [결정 기록](https://github.com/useformotor10/real-estate-office/blob/main/docs/DECISIONS.md)
- [무료 전략](https://github.com/useformotor10/real-estate-office/blob/main/docs/FREE-ONLY-STRATEGY.md)

## 배포/상황판
- 웹 상황판 소스: public/status.html
- 실제 배포 URL: https://useformotor10.github.io/real-estate-office/ (HTTP 200 확인).
- 배포 작업: [이슈 #2](https://github.com/useformotor10/real-estate-office/issues/2)
- RLS 작업: [이슈 #1](https://github.com/useformotor10/real-estate-office/issues/1)


## 모바일 UI·키보드 접근성 자동 검증 (2026-12-20)
- 모바일 viewport: Chromium 390×844, 합성 매물로 조회/검색 → 목록 가로 overflow 및 키보드 End 스크롤 → 상태 변경 → Enter 키로 수정창 열기/저장 → Enter 키로 삭제 확인.
- 접근성: 목록 스크롤 영역을 이름 있는 keyboard-focusable region으로 제공하고, 상태/수정/삭제 컨트롤의 접근성 이름을 단언. 수정 폼에서 Tab 키 이동을 검증.
- CSS에 명확한 :focus-visible 표시를 추가해 키보드 포커스를 시각적으로 식별.
- 모바일 E2E 1개 추가. CI에서 실패하면 build job이 실패하도록 기존 Playwright 테스트 단계에 포함. 도메인 테스트 21개, 기존 E2E 3개, PostgreSQL RLS 13개 및 mutation probe는 그대로 유지.
- 범위 한계: 실제 Android/iOS 기기, 실제 스크린리더, 터치 제스처 실기기 검증은 포함하지 않음.


## 모바일 UI·접근성 검증 결과
- [GitHub Actions #50592280642](https://github.com/useformotor10/real-estate-office/actions/runs/50592280642) — commit 178c009fc5f29e097091a7c3b972c1142814b0a5, build/database-rls 모두 success.
- build: 앱 도메인 테스트 21개, production build, Chromium E2E 4/4 PASS.
- database-rls: PostgreSQL 16에서 RLS 허용/거부 13개와 정책 변조 mutation probe 모두 success.
- 모바일 테스트는 메뉴 열기/닫기 접근성 이름과 expanded 상태, 390×844 viewport의 검색·목록 가로 스크롤, 상태 변경, 키보드 Enter 수정/저장/삭제, Tab 이동을 검증.
- 실제 모바일 기기와 스크린리더 검증은 미실시. 실제 서비스 배포도 아직 없음.

## 인증·직원 초대·공유 데이터 진행 (2026-12-20)
- Migration `20261220000200_office_invitations.sql`: `public.create_office`, `invite_office_member`, `accept_office_invitation`, `revoke_office_invitation` RPC와 `office_invitations` RLS 추가.
- owner는 manager/agent 초대 가능, manager는 agent만 가능, agent 초대 금지. 초대 7일 만료, verified email 일치, 1회 수락, 취소 및 사무소 scope를 DB에서 검사.
- 초대 테이블 직접 쓰기 차단, owner/manager만 같은 사무소 초대 조회. private helper schema 비노출 유지.
- 신규 초대/권한 시나리오 13개 추가. 기존 RLS 13개와 mutation probe는 그대로 유지.
- 브라우저 mock 로그인/로그아웃 UI와 전체 업무 화면 보호는 구현. 실제 Supabase Auth/PostgREST/브라우저 RPC/매물 서버 CRUD는 미구현. 이메일 자동 전송은 하지 않으며 초대 UUID 수동 전달 방식. 실고객 데이터 사용 금지.

- 인증/초대 RPC 포함 최신 main `44b8cef2b0de4cdab2ba0d481818b9cd0f50191f` 최종 검증: [Actions #50593450668](https://github.com/useformotor10/real-estate-office/actions/runs/50593450668) — build/database-rls 모두 success. build 로그: 도메인 테스트 21개, production build, Chromium E2E 4/4. database-rls 로그: 기존 RLS 13/13, 신규 INV-01~INV-13 13/13, mutation probe/rollback success.

## 브라우저 인증 mock UI (2026-12-20)
- src/auth.js에 메모리 전용 mock Auth 어댑터를 추가: 합성 verified 계정, 세션 시작/종료, 사무소 멤버십 목록 및 선택, 직원 목록, 초대 생성/수락/취소.
- src/AuthWorkspace.jsx를 직원 및 권한 메뉴에 연결: mock 로그인/로그아웃, 사무소 선택, 직원 목록, 초대 ID 수락, 역할 기반 초대/취소 UI.
- 데모 계정은 @example.test 합성 주소만 사용한다. 공통 데모 비밀번호는 개발 테스트 전용이며 실제 이메일/계정으로 사용하지 않는다.
- owner는 manager/agent 초대, manager는 agent 초대만, agent는 초대 관리 UI/기능 접근 불가. 사무소 선택은 현재 사용자의 멤버십으로 제한.
- tests/auth.test.js와 tests/e2e/auth.spec.js 추가. 기존 npm test와 Playwright 발견 규칙에 포함되며 외부 호스트 요청은 E2E에서 차단.
- 실제 Supabase Auth/JWT/PostgREST/RPC, 이메일 전송, 새로고침 이후 세션 유지, 서버 매물 저장/다중 기기 동기화는 여전히 미구현.
- PR #4는 squash merge 완료. [main 검증 Actions #50596799428](https://github.com/useformotor10/real-estate-office/actions/runs/50596799428)에서 build/database-rls 모두 success.

## 브라우저 인증 mock UI 최종 검증 (2026-12-20)
- PR #4 squash merge: `533b9ee7e00622f44b651f83e568f97b27abe23`.
- Node 테스트 25/25 PASS(기존 매물 도메인 21 + mock Auth 4), Vite production build PASS.
- Playwright Chromium E2E 8/8 PASS(기존 매물 4 + 로그인/로그아웃·역할·사무소·초대 UI 4).
- PostgreSQL 16 CI: RLS 13/13, 초대/권한 RPC 13/13, mutation probe/rollback PASS.
- [PR Actions #50596627073](https://github.com/useformotor10/real-estate-office/actions/runs/50596627073) build/database-rls 모두 success. Main push 검증은 별도 실행 결과 확인 중.
- 브라우저 인증은 메모리 mock이며 새로고침 후 세션 유지, 실제 Supabase Auth/JWT/PostgREST/RPC, 이메일 자동 발송, 매물 서버 저장/다중 기기 동기화는 미구현.


## 앱 전체 인증 보호·복수 사무소 격리 (PR #5, 2026-12-20)
- 미인증 상태에서는 React 업무 셸을 렌더링하지 않고 mock 로그인 화면만 제공한다. 업무 홈, 매물, 고객, 상담/문자, 지도, 광고, 직원 권한 메뉴가 모두 보호된다.
- 로그아웃 및 15분 mock 세션 만료 시 보호 화면 상태를 제거하고 로그인 화면으로 복귀한다. 데모용 세션 만료 테스트 동작도 제공한다.
- 잘못된 합성 계정/비밀번호는 로그인 거부. Node 테스트로 만료 후 provider API 호출 거부를 확인하도록 추가.
- `multi-office@example.test` 합성 사용자는 해운대 agent + 수영 manager 두 멤버십을 갖는다. 사무소 변경 시 현재 역할과 매물 목록이 바뀌며 매물 localStorage namespace도 사무소별 분리.
- `src/providers/contracts.js`에 비동기 Auth provider 및 listing repository method contract를 분리. UI는 Supabase SDK에 직접 의존하지 않으며 추후 RPC adapter를 주입할 수 있다.
- 실제 Auth/JWT/PostgREST/서버 동기화가 아닌 메모리 mock + 사무소별 브라우저 저장이다. 브라우저 저장은 서버 보안 경계가 아니며 실고객 데이터 사용 금지.
- PR #5 main 병합 완료. merge commit `001ca47af31be798fc57152052e71e032d1c0c3b`의 [main Actions #50601687436](https://github.com/useformotor10/real-estate-office/actions/runs/50601687436) build/database-rls 모두 success.

### PR #5 자동 검증 결과
- [Actions #50601434288](https://github.com/useformotor10/real-estate-office/actions/runs/50601434288), commit `7025a9e2df7eea991cd02757b8036a40e0fed1e5`: build/database-rls 모두 success.
- Node `node --test`: 31/31 PASS. 기존 매물 도메인 + Auth/session/office-scope + async repository/provider contract 포함.
- Playwright Chromium E2E: 11/11 PASS. 미인증 화면 차단, 잘못된 계정/비밀번호, 로그아웃, manager/agent 권한, multi-office 전환 및 데이터 분리, 세션 만료, 초대 대상의 invite-only onboarding/수락, 기존 매물 CRUD/localStorage/모바일 흐름 포함.
- PostgreSQL 16: 기존 RLS 13/13, 초대/권한 RPC INV-01~13 13/13, mutation probe의 cross-office 노출 탐지 및 rollback PASS.
- 초기 브라우저 실행에서 option 텍스트의 visible assertion, 초대 수락 전 membership이 없는 사용자의 onboarding 진입, logout 중복 locator, 새로고침 후 재인증 누락을 발견해 수정하고 재검증 성공.
- 실제 Supabase/Auth/JWT/PostgREST/메일/서버 저장은 미연결. localStorage namespace는 mock 전용이며 보안 경계가 아님.


## 앱 전체 인증 보호·복수 사무소 격리 main 반영
- PR #5 squash merge: `001ca47af31be798fc57152052e71e032d1c0c3b`.
- merge commit [Actions #50601687436](https://github.com/useformotor10/real-estate-office/actions/runs/50601687436): build/database-rls 모두 success.
- Node 31/31, Chromium E2E 11/11, PostgreSQL RLS 13/13, 초대/권한 RPC 13/13, mutation probe/rollback PASS.
- 미구현: 실제 Supabase Auth/JWT/PostgREST/RPC 연결, 자동 이메일, 매물 서버 CRUD 및 다중 기기 동기화. mock localStorage는 보안 경계가 아님.


## 2026-12-20 — mock RPC 매물 CRUD 및 저장 안정성
- 기준 main: `f491d161e03d57882ce249e30cc133c2c3825573`. AGENTS.md, 대화 운영 프로토콜, 상태/작업/무료 전략/결정 문서, 이슈 #1~#3, Auth provider·listing repository·CI 재확인.
- `src/repositories/mockListingRpc.js`: 실제 네트워크 없이 procedure 기반 mock RPC adapter 추가. 사무소별 합성 데이터, list/create/update/delete, version 기반 optimistic concurrency, idempotency key, 응답 지연/일회성 실패 주입, 저장 오류 처리.
- `src/repositories/listingRepository.js`: 비동기 list/create/update/remove contract를 mock RPC adapter로 연결. UI가 직접 localStorage나 RPC procedure에 의존하지 않도록 경계 유지.
- 매물 UI는 낙관적 로컬 반영 대신 RPC 결과를 적용. 실패 시 변경을 확정하지 않고 재시도 가능한 폼 오류를 표시. 사무소 전환 이후 도착한 이전 요청 결과는 active office ref로 폐기.
- Node 테스트 추가: CRUD/version 증가, 중복 생성/수정 요청, 중복 ID 거부, 동시 수정 충돌, 일시 실패 후 동일 요청 재시도, quota 저장 실패, 응답 지연, 사무소 범위/전환 중 늦은 응답, 교차 사무소 데이터 혼합 방지.
- Chromium E2E 추가: RPC mock을 통한 매물 등록·수정·삭제 및 저장 확인, 사무소 전환 데이터 격리, 저장 실패 후 재시도/새로고침 복원. 기존 매물/인증/초대/모바일 E2E는 계속 실행.
- CI는 기존 공개 `ubuntu-latest` 표준 runner, Node 22, Chromium 및 임시 PostgreSQL 16만 사용. 유료/Larger runner, 실제 Supabase, JWT, PostgREST, 외부 API, 외부 네트워크 호출 없음.
- 한계: mock RPC는 브라우저 localStorage를 backing store로 쓰는 테스트용 시뮬레이터이며 실제 서버 RPC/보안 경계가 아니다. 실사용 동기화·서버 권한·다중 기기 저장은 미구현.
- 테스트 결과는 PR 및 최종 main Actions 완료 후 아래에 기록한다.


## 최신 mock RPC main 검증 결과 (2026-12-20)
- mock RPC 매물 CRUD가 App의 실제 화면 경로에 연결됨. create/update/status/delete는 async repository 경유.
- main code commit `a16e4f2808db2ba6eca062dd9cb4865f5aab36ee`의 [Actions #50603164821](https://github.com/useformotor10/real-estate-office/actions/runs/50603164821): build/database-rls 모두 success.
- Node `npm test`: 42/42 PASS. 기존 도메인/Auth/repository/provider 테스트와 신규 mock RPC CRUD·중복 요청·동시 수정 conflict·실패/재시도·지연·사무소 scope 테스트 포함.
- Playwright Chromium: 13/13 PASS. 기존 Auth/초대/매물 CRUD/저장 실패/모바일 접근성 11개 시나리오와 신규 RPC CRUD 및 office switch 2개 포함.
- PostgreSQL 16: RLS 13/13, invitation/authorization RPC 13/13, mutation probe 및 rollback PASS. 기존 migration/test 파일은 변경하지 않음.
- 실제 Supabase 프로젝트, JWT, PostgREST, 서버 RPC, 외부 API는 연결하지 않음. mock RPC는 localStorage-backed 합성 테스트 시뮬레이터이며 서버 보안 경계/다중 기기 동기화가 아님.


## 2026-12-20 — SQL/RLS/초대 RPC 계약 호환성 및 서버 adapter 준비도 감사
- PR #11: [SQL contract readiness](https://github.com/useformotor10/real-estate-office/pull/11). PR head `e8da50bfb70a5729f7a6ba252f881d7d6f2e4672`의 Actions [#50605879461](https://github.com/useformotor10/real-estate-office/actions/runs/50605879461) build/database-rls 모두 success.
- Node 55/55 PASS, Chromium E2E 14/14 PASS, Vite production build PASS.
- PostgreSQL 16 기존 RLS 13/13, 기존 초대/권한 RPC 13/13, 신규 adapter SQL contract PASS, 기존 mutation probe/rollback PASS.
- 신규 SQL codec은 UI status/deal을 현재 DB 값으로 매핑하고, UI 매물 코드와 DB UUID를 분리하며, assigned_user_id/created_by identity와 미지원 상태를 명시적으로 검사한다.
- Mock RPC 권한은 office membership + role을 검사한다. owner/manager는 office scope 내 CRUD, agent는 본인 배정 매물만 생성/수정, agent delete 거부. UI에도 동일한 버튼/필드 범위를 반영한다.
- 재시도는 같은 form payload에 같은 idempotency key를 유지한다. payload가 다른 키 재사용은 거부하고, commit 후 응답 유실 시 동일 key 재시도를 검증한다.
- 실제 서버 adapter 차단 사항: SQL에 durable idempotency 저장소/고유 listing_code 없음, integer version column 없음(updated_at trigger만 존재), 직원 display name→assigned_user_id UUID 매핑 미구현, Auth provider의 createOffice 부재 및 초대 mock 반환형과 SQL UUID/boolean 반환형 차이, 실제 JWT auth.uid() 기반 신뢰 identity 미구현.
- 현재 SQL의 매물 CRUD는 public.listings PostgREST 테이블 작업 + RLS이며 listings_create/update/delete SQL RPC는 존재하지 않는다. adapter는 이 차이를 혼동하지 않도록 명시한다.
- 실제 Supabase 프로젝트/JWT/PostgREST/외부 API는 연결하지 않았다. mock principal은 테스트 전용이며 실제 보안 경계가 아니다.
- 기존 RLS migration, RLS 13개, 초대 RPC 13개, mutation probe 파일은 수정하지 않았다. 추가한 SQL contract test는 기존 테스트 이후 읽기 전용 catalog/grant/policy/signature 검증으로 실행된다.
- PR #11 squash merge 완료. 최종 code main commit `0d516a30444671d24ca7641a1843bb7c17aabafc`의 [Actions #50606294871](https://github.com/useformotor10/real-estate-office/actions/runs/50606294871) build/database-rls 모두 success. Node 55/55, Chromium 14/14, RLS 13/13, invitation RPC 13/13, adapter SQL contract, mutation probe/rollback PASS.


## 2026-12-20 — 서버 adapter 전 SQL migration 설계 (PR 진행 중)
- [x] 최신 main d44c60f7b5f60aa32fcb47e383c7e80f10a65933, AGENTS.md, 운영 문서, 열린 이슈 #1~#3 재확인.
- [x] 20261220000300_server_adapter_prerequisites.sql 설계: 기존 listing_code 공백/NULL/중복 deterministic backfill, NOT NULL, UNIQUE(office_id, listing_code) 적용.
- [x] version bigint NOT NULL DEFAULT 1 및 UPDATE trigger 추가. 서버 adapter는 id + expected version 조건부 UPDATE/DELETE 후 0 rows를 conflict로 처리하도록 설계.
- [x] private idempotency ledger: (office_id, actor_user_id, request_key) unique, operation/payload hash/result/state 저장, 클라이언트 직접 권한 차단.
- [x] 사무소별 staff profile: display name은 표시용, 실제 assigned_user_id는 office_members.user_id UUID. 사무소 내 대소문자/공백 정규화 이름 unique, 본인 이름 변경 RPC 및 같은 사무소 SELECT RLS.
- [x] Auth provider contract에 createOffice 추가, mock 사무소 생성 지원, SQL UUID/boolean scalar RPC 결과를 표준 객체로 정규화하는 함수/테스트 추가.
- [x] CI에 임시 PostgreSQL migration assertion과 두 세션 동시 CAS 테스트 추가. 기존 RLS 13개, 초대/권한 RPC 13개, mutation probe는 기존 파일/단계를 보존.
- PR CI [Actions #50615060475](https://github.com/useformotor10/real-estate-office/actions/runs/50615060475) 성공: Node 57/57, Chromium 14/14, Vite production build PASS, RLS 13/13, invitation RPC 13/13, migration assertions 6/6, concurrent CAS PASS, mutation probe/rollback PASS.
- PR #13 squash merge 완료: `90316730af031dafbc247dff50563743fae6b7ab`. 최종 main push Actions 검증은 문서 PR merge 후 별도 확인.
- 중요 제한: idempotency ledger만으로는 PostgREST의 여러 HTTP 요청을 원자화할 수 없다. 실제 idempotency 보장은 매물 mutation과 ledger 기록을 같은 DB transaction에서 처리하는 server-side RPC/transaction wrapper를 추가한 뒤에만 가능하다.
- 실제 Supabase project/JWT/PostgREST/external API 연결 없음. 합성 데이터, $0, public ubuntu-latest standard runner만 사용.
- 이슈 #1은 trusted JWT/session, 원자적 mutation wrapper, 실제 provider, 실제 server adapter가 남아 있어 open 유지. Issue #1에도 PR/테스트 결과 기록.


## 최종 latest main Actions 검증 (2026-12-20)
- 최종 main SHA: a6418100a4ff50946e8f117a3211347240b11e08.
- [Actions #50615581549](https://github.com/useformotor10/real-estate-office/actions/runs/50615581549): build/database-rls 모두 success.
- Node 57/57, Chromium E2E 14/14, Vite production build PASS, PostgreSQL RLS 13/13, invitation RPC 13/13, migration assertions 6/6, concurrent CAS, mutation probe/rollback PASS.
- 실제 Supabase/JWT/PostgREST 연결 없음. 합성 데이터 및 public ubuntu-latest standard runner만 사용.


## 원자적 매물 변경 RPC — PR #16 (2026-12-20)
- Migration `20261220000400_atomic_listing_idempotency_rpc.sql`에서 authenticated 전용 SECURITY DEFINER RPC 3개를 추가: `create_listing_idempotent`, `update_listing_idempotent`, `delete_listing_idempotent`.
- 각 호출은 `auth.uid()`로 actor를 결정하고 `office_members`에서 office membership/role을 확인한다. caller가 보낸 actor/role 값은 받지 않는다.
- private ledger의 (office_id, actor_user_id, request_key) unique key와 SHA-256 JSONB payload hash를 사용. 동일 요청은 기존 JSONB 응답을 반환하고 payload hash mismatch는 충돌로 거부한다.
- listing mutation과 completed ledger response가 같은 PostgreSQL function transaction에 기록된다. 오류 시 pending ledger insert도 rollback되어 동일 key 재시도가 가능하다.
- 동시 동일 키 요청은 unique constraint로 직렬화된다. PR CI에서 겹치는 두 PostgreSQL session이 같은 응답을 받고 매물 1개/완료 ledger 1개만 남는지 확인했다.
- update/delete는 office scope의 listing row를 FOR UPDATE로 잠그고 expected version을 비교한다. stale version은 `LISTING_VERSION_CONFLICT`.
- owner/manager는 사무소 내 CRUD, agent는 본인 UUID 배정 매물 생성/수정만 가능. agent의 재배정·삭제를 거부하며 캐시 replay 시 현재 assigned UUID도 재검증한다.
- authenticated direct INSERT/UPDATE/DELETE on public.listings 권한을 revoke하여 idempotency wrapper 우회 쓰기를 차단. SELECT는 RLS 보호 아래 유지.
- PR #16 merge commit: `4dbcf1d44a375555b311df374123583f1e8b3f6f`. PR Actions [#50620436378](https://github.com/useformotor10/real-estate-office/actions/runs/50620436378) 성공: Node 58/58, Chromium 14/14, Vite build, RLS 13/13, invitation RPC 13/13, atomic RPC 12 시나리오, 동시 idempotency, version CAS, mutation probe/rollback PASS.
- 실제 Supabase 프로젝트/JWT/PostgREST/provider/external API 연결은 없음. CI 전용 Auth shim + 합성 데이터 + ephemeral PostgreSQL 16 + 공개 ubuntu-latest만 사용. 실서비스 adapter 완료로 간주하지 않는다.


## 2026-12-21 — RPC adapter 계약 main 반영 (PR #19)
- PR #19 squash merge 완료: https://github.com/useformotor10/real-estate-office/pull/19
- main merge commit: `df81975476b15c0c623a936f5c3ce97bdd7ae700`.
- CI run [#50627697169](https://github.com/useformotor10/real-estate-office/actions/runs/50627697169): PR head에서 build/database-rls 두 job 모두 success. Node/Chromium/build 단계와 PostgreSQL migration/RLS/invitation/atomic RPC/concurrency/CAS/mutation-probe 단계가 모두 성공.
- `src/repositories/atomicListingRpcContract.js`에 create/update/delete RPC request serializer 및 operation별 result decoder 추가. UI 필드→SQL JSONB 매핑, UUID/version 검증, client actor identity 미전달을 계약 테스트로 고정.
- 검증은 PR head의 CI 결과이며 merge 후 main push run은 별도 확인 대상. PR merge 자체가 실제 Supabase 통합 완료를 의미하지 않는다.
- 다음 구현 단위: 실제 provider 연결 없이 mock repository와 atomic RPC serializer 사이의 adapter orchestration/재시도 계약을 합성 fixture로 검증하고, server result를 기존 listing domain 모델로 변환하는 경계 테스트를 보강한다.
- 실제 Supabase Auth/JWT/PostgREST/provider 연결은 $0·보안·계정 권한 검토 및 명시적 사용자 승인 전 계속 보류. ledger retention/cleanup도 운영 연결 전 결정 필요.


## 2026-12-21 — Atomic SQL RPC Repository adapter contract (PR #21)
- PR #21 squash merge 완료: https://github.com/useformotor10/real-estate-office/pull/21
- main merge commit: `c33affbc50bd557c6d151ff7556c92b48dab5e5f`.
- PR head Actions [#50709857865](https://github.com/useformotor10/real-estate-office/actions/runs/50709857865): build/database-rls 모두 success. Node 64/64, Chromium E2E 14/14, Vite production build, PostgreSQL RLS/invitation/atomic RPC/rollback/concurrent idempotency/CAS/mutation probe 모두 통과.
- `src/repositories/atomicListingRpcRepository.js`에 vendor-neutral repository orchestration 추가. 주입된 `client.rpc()`와 office-scoped `listRows()`로 list/create/update/remove 제공. UI listing_code→DB UUID, expectedVersion, 담당자 표시명→membership UUID, SQL row→domain model 변환을 연결.
- UI opaque idempotency key는 office-scoped SHA-256 기반 deterministic UUIDv8로 변환해 동일 키 재시도 시 서버 request key를 유지. 모호한 commit/response loss 재시도와 교차 사무소 응답 차단을 합성 fixture로 테스트.
- 알 수 없는 담당자 표시명은 mutation RPC 호출 전에 거부. client principal/role은 RPC args로 보내지 않으며 DB는 JWT auth.uid() 기준으로 권한을 결정.
- PR #20은 검증 보완 후 PR #21로 통합 제출되어 중복 PR로 닫음(미병합). PR #21이 최종 구현 및 검증 이력.
- merge 후 main push Actions [#50709962617](https://github.com/useformotor10/real-estate-office/actions/runs/50709962617)도 build/database-rls 모두 success. Node 64/64, Chromium E2E 14/14, Vite production build, PostgreSQL RLS/invitation/atomic RPC/rollback/concurrency/CAS/mutation probe 모두 통과.
- 제한: 실제 Supabase SDK/JWT/PostgREST/provider 연결은 하지 않았다. 현재 구현은 주입형 adapter contract이며 UI provider 교체/실제 인증 세션 연동 전 단계. 비용 $0, 합성 데이터, 공개 ubuntu-latest runner 유지.
- 다음: main push CI 확인 → 실제 연결 없이 mock repository와 adapter 공통 contract parity 테스트 보강 → ledger retention/cleanup policy 설계. 실제 provider 연결은 $0/보안/계정 권한 검토와 사용자 승인 전 보류.


## 2026-12-24 — Mock/Atomic Repository 공통 계약 검증 (PR #22)
- [x] `tests/repository-parity.test.js`에 공통 listing contract 시나리오를 한 번 정의하고 Mock RPC Repository와 Atomic SQL RPC Repository 양쪽에 동일 실행.
- [x] 공통 수용 기준: list/create/update/remove collection 결과, 동일 create key 재전송 중복 방지, key/payload mismatch 충돌, 동일 update replay 시 version 1회 증가, stale expectedVersion 충돌, delete 후 조회에서 제거.
- [x] Atomic fixture는 RPC wire/ledger 계약만 모사하는 합성 contract simulator. PostgreSQL 실제 함수 동작은 기존 database-rls job의 migration/atomic RPC/concurrency/CAS 테스트가 별도로 검증.
- [x] PR #22 squash merge: https://github.com/useformotor10/real-estate-office/pull/22. merge commit: `1c3aed1c0a7a0f475933b0d03db4e7f9eff637e1`.
- [x] PR Actions [#51547794645](https://github.com/useformotor10/real-estate-office/actions/runs/51547794645): build/database-rls 모두 success. Node 66/66, production build, Chromium E2E 14/14, PostgreSQL RLS/invitation/migration/atomic RPC/rollback/concurrent idempotency/CAS/mutation probe 성공.
- 검증 범위 한계: 공통 parity fixture는 provider transport, 실제 JWT/Auth/PostgREST, Supabase 운영 인스턴스를 검증하지 않는다. DB CI도 임시 PostgreSQL + synthetic Auth shim 환경이다.
- 실제 Supabase 연결/실고객 데이터 미사용. $0, 공개 GitHub Actions 표준 runner 및 합성 데이터 정책 유지.
- 다음 우선순위: private idempotency ledger의 보존기간·정리 정책을 중복 방지 보장기간과 함께 설계하고 SQL/운영 runbook 테스트를 추가한다. 실제 provider 연결은 비용·보안·계정 권한 검토 및 사용자 승인 전 보류.


## 대화창 버튼·기록 누락 감사 (2026-12-25)
- 기존 요구사항 자체는 AGENTS.md 및 docs/CONVERSATION-PROTOCOL.md에 2026-12-20부터 기록되어 있었다. 네 가지 응답 순서와 매 대화 GitHub 확인/기록 원칙은 문서상 누락이 아니다.
- 확인된 미준수: 최근 응답들에서 네 가지 실제 동작 버튼을 일관되게 제공하지 않았다. 대화 운영 규칙의 실행 누락이다.
- 확인된 기록 공백: PR #22 이후 2026-12-25 대화에서 지적된 버튼 누락·기록 누락 감사 결과가 기존 WORKLOG에 없었다. 이번 감사에서 기록을 추가한다.
- 문서 현행화 공백: STATUS 기준일이 2026-12-20으로 남아 2026-12-24 main 변경과 최신 작업을 반영하지 못했다. 기준일을 2026-12-25로 갱신했다.
- 자동 강제 검증 공백: CI가 ChatGPT 응답의 네 버튼 존재/순서/실제 동작을 검사하지 않는다. 따라서 문서 규칙만으로 매 응답 준수를 보장할 수 없다.
- 대화창 버튼은 ChatGPT 응답 UI의 동작이며 REAL OFFICE 웹앱 내부 업무 버튼이나 웹 배포 완료를 뜻하지 않는다.
- 사이트 배포 URL은 여전히 확인되지 않았다. 이슈 #2는 배포 및 자동 갱신 미완료 상태로 유지한다.
- 후속: 매 프로젝트 응답에 네 실제 버튼을 적용하고, 매 프로젝트 대화 세션의 WORKLOG 기록 및 STATUS/상황판 현행화를 종료 체크리스트로 수행한다. 응답 UI 동작은 각 응답에서 직접 확인하고, 미실행은 미완료로 보고한다.


## 2026-12-26 — 고객·매물 연결 및 광고 상태/이력 POC 작업
- 시작 시 main `6132bd27056ae27d5150ceaa873d7ecc5841aa5c` 재확인. 열린 이슈 #1/#2/#24, 열린 PR 없음. Pages workflow #51865748162는 Configure GitHub Pages 단계 실패, main CI #51865748132 success.
- GitHub 저장소 조회에서 `has_pages=false` 확인. Pages Source 설정은 아직 GitHub Actions로 활성화되지 않은 상태로 판단. 사용자 설정 전 배포 workflow 재실행은 하지 않음.
- 기존 STATUS.md가 고객/상담 기능을 미구현으로 표시한 불일치 확인. 고객 등록/검색·상담 이력·후속 연락일은 PR #25에서 main에 반영되어 있으며 기존 검증은 Node 70/70, Chromium E2E 15/15.
- 새 브랜치 `feat/customer-listing-ad-history`에서 고객-매물 연결 POC 추가: 사무소별 localStorage, 고객/매물 참조 검증, 중복 연결 방지, 연결 해제, 삭제된 참조 필터링.
- 광고 상태/이력 POC 추가: 매물별 광고 준비/광고중/광고중지/종료, 상태 전환 시 from/to·메모·시각 기록, 같은 상태 반복 저장 방지, 사무소별 localStorage.
- App에 고객 관리 연결 패널 및 별도 광고 관리 workspace 통합. 외부 광고 플랫폼 게시/수정/결제는 호출하지 않음.
- Node 도메인 테스트 6개와 Playwright E2E 1개(매물 등록→고객 연결→광고 상태 전환→새로고침 복원) 추가. PR CI 결과는 대기 중이므로 아직 검증 완료로 표시하지 않음.
- 기존 RLS/SQL CI 및 workflow는 변경하지 않음. 신규 운영 보안 확장은 계속 동결. $0, 합성 데이터만 사용, 사용자 PC/로컬 접근·외부 연락 없음.
- 남은 작업: PR CI 실행 및 실패 수정, docs/STATUS.md와 public/status.html 기능 현황 정합성 반영, PR merge 후 main CI 확인. Pages Source를 사용자가 GitHub Actions로 설정한 뒤에만 배포 재시도 및 HTTP 검증.


## 2026-12-26 — PR #29 CI 실패 분석 및 수정
- PR #29 head `6da2f925d854d42028b5a8a83dfc547fc1763e5f`의 Actions #51867019147: Node 76/76 PASS, production build FAIL. 빌드 로그에서 `src/CustomerListingLinks.jsx`의 seed array 내부에 literal `\\n`가 삽입된 Invalid Unicode escape sequence 확인.
- 이전 Actions #51866984612: Node 76/76, Vite build PASS, Chromium E2E 15/16 PASS. 신규 고객-매물/광고 E2E에서 광고 화면 heading 대기 30초 timeout. App의 조건식이 `page==='매물 관리'||page==='광고 관리'`로 광고 관리 placeholder보다 먼저 매칭되어 AdWorkspace 분기가 도달 불가능한 UI routing 결함 확인.
- 수정: seed array 줄바꿈 정상화, 광고 관리 페이지를 매물 목록 분기에서 분리해 AdWorkspace 분기가 실행되도록 라우팅 수정, E2E에서 매물 생성 완료/목록 반영을 기다린 뒤 고객 연결 단계로 진행하도록 안정화.
- 기존 RLS/SQL workflow와 migrations 변경 없음. 수정 후 최신 head 전체 CI 재실행 결과를 확인하기 전까지 PR 검증/merge 상태는 대기.
- Pages 저장소 `has_pages=false` 유지. 사용자 Settings → Pages → Build and deployment → Source = GitHub Actions 설정 전 배포 재시도 금지.
## 2026-12-26 — PR #29 재검증 2차 실패 수정
- 수정 head `bbf07470a03cdcefdfe938e865602a4507d61f84`, Actions #51913562899: Node 76/76 PASS, Vite production build PASS, Chromium E2E 15/16 PASS, database-rls job은 success.
- 신규 E2E 실패 원인은 광고 화면 분기 오류가 아니라 Playwright `selectOption({label: RegExp})` 사용 오류. Playwright는 label에 문자열만 허용해 `expected string, got object`로 즉시 실패함.
- 수정: 고객-매물 select의 option을 텍스트로 찾아 실제 option value를 읽은 뒤 `selectOption(value)` 호출하도록 테스트 변경. 최신 head `a1af16598b0f10ccd870e7c631b69141321e8cfc`의 Actions #51913698841 및 이후 문서 업데이트 head CI 대기.
- 광고 관리 AdWorkspace 라우팅은 별도 수정 완료. 최신 CI 성공 전 PR merge 금지.
- Pages `has_pages=false` 유지. 사용자 Pages Source 설정 전 배포 재시도 금지.
## 2026-12-26 — PR #29 E2E strict locator 수정
- 최신 코드/문서 head `5385dc3a6873b6543b583fd81283c637e8c6f3c8`, Actions #51913776019: Node 76/76 PASS, Vite build PASS, Chromium E2E 15/16 PASS, database-rls PASS.
- E2E 실패 원인: `getByText('테스트 고객 A')`가 고객 선택 `<option>`과 저장된 연결 행의 `<b>` 두 요소를 동시에 찾아 strict mode violation 발생. 고객-매물 연결 저장 로직 자체는 실행됐고, 단언 locator 범위가 넓은 테스트 문제.
- 수정: 고객명/매물명 단언을 `.link-row`로 범위 제한하고 고객명은 exact match 사용. 새로고침 후 복원 단언도 `.customer-listing-links .link-row`로 제한.
- 수정 head 이후 전체 PR CI 재실행 대기. PR merge는 최신 head build/Node/Chromium/RLS 전체 success 확인 후 수행.
## 2026-12-26 — PR #29 main 반영 및 최종 검증
- PR #29 `feat: connect customers to listings and track ad history` squash merge 완료. merge commit / main code SHA: `deb5f8da81f8b3879f1399887c954d8b5a1e0d8b`.
- PR 최종 head `dbfabc068e8a342b580d38bd8653b1200b1e5998`, Actions #51913944347 success: Node 76/76, Vite production build, Chromium E2E 16/16, database-rls success.
- 신규 E2E는 합성 매물 생성 → 테스트 고객 연결 → 광고 상태 광고중 전환 및 메모 기록 → 새로고침 후 고객 연결과 광고 이력 복원까지 검증.
- PostgreSQL CI: 기존 RLS 13/13, invitation/authorization RPC 13/13, adapter contract, prerequisite migration assertions 6개, atomic listing RPC ATOMIC-01~12, same-key concurrent idempotency, concurrent CAS, mutation probe/rollback 모두 PASS.
- main push Actions #51914069902 success: Node 76/76, Vite production build, Chromium E2E 16/16, PostgreSQL RLS/SQL 전체 success. PR #29와 main 모두 동일 기능 검증 완료.
- 고객/상담 기존 POC 상태도 수정하지 않고 보존: PR #25의 고객 등록/검색·상담 이력·후속 연락일 기능은 사무소별 localStorage이며 서버 동기화/백업은 미지원.
- Pages 상태: GitHub 저장소 `has_pages=false`. PR merge push가 자동으로 시작한 Pages workflow #51914069898은 Configure GitHub Pages 단계에서 `Resource not accessible by integration`으로 실패했고 build/artifact/deploy는 skip. 수동 dispatch/rerun은 하지 않음. 사용자 Settings → Pages → Build and deployment → Source = GitHub Actions 설정 후에만 다음 배포를 진행한다. 앱 URL 및 HTTP 접속은 미확인.
- 운영 제한 유지: $0, 합성 데이터만, 사용자 PC/로컬 접근 금지, 외부 연락 금지, 기존 RLS/SQL CI 유지, 신규 운영 보안 확장 동결.
## 2026-12-27 — Pages 설정 재확인
- 최신 main SHA: `deb5f8da81f8b3879f1399887c954d8b5a1e0d8b`. 열린 PR #30 1건, 열린 이슈 #1/#2/#24 확인.
- 저장소 API 조회 결과 `has_pages=false`, `homepage=null`. 사용자의 GitHub Pages Source 설정은 아직 반영되지 않은 상태로 판단.
- PR #30 문서 최종 현황 반영은 open 상태이며 아직 검토/병합하지 않음. PR CI #51914261139는 success.
- Pages workflow #51914069898은 이전 main push에서 Configure GitHub Pages 권한 오류로 실패. 이번 세션에는 배포 재실행하지 않음. 실제 앱 URL/HTTP 접속 미확인.
- 다음 조건: 사용자가 Settings → Pages → Build and deployment → Source = GitHub Actions 설정 완료 후 저장소 API에서 `has_pages=true` 확인. 그 이후에만 PR #30 검토·병합 및 실제 배포/HTTP 확인.

- PR #30 최신 head `047e41f67b53ca50ba62189f1f6d6636c05ebc14`의 Actions #52083637292 최종 success: Node 76/76, Chromium E2E 16/16, Vite production build, database-rls 모두 통과. PostgreSQL RLS/초대 RPC/atomic RPC·동시성/CAS/mutation probe 포함.
- 이 CI 통과는 PR 문서 변경 branch의 검증이며 main에는 아직 반영되지 않음. Pages 설정 조건 미충족으로 PR #30은 계속 open.

## 2026-12-27 — PR #30 최신 head CI 완료 및 Pages 설정 재확인
- 최신 main `deb5f8da81f8b3879f1399887c954d8b5a1e0d8b` 확인. 열린 PR: #30 1건(head `246cc01199233bce67528dd93669aa71b1236df4`). 열린 이슈: #1 공유 데이터/RLS, #2 상황판 배포, #24 앱 POC 배포·고객상담.
- PR #30 최신 head Actions #52083774894 최종 `success`: Node 76/76, Chromium E2E 16/16, Vite production build, database-rls 모두 통과. PostgreSQL RLS 13/13, invitation/authorization 13/13, adapter contract, migration assertions, atomic listing RPC ATOMIC-01~12, same-key concurrency, concurrent CAS, mutation probe/rollback 성공.
- 저장소 API 재확인: `has_pages=false`, `homepage=null`. 사용자 Settings → Pages → Build and deployment → Source 설정 완료가 확인되지 않음.
- 조건 미충족으로 PR #30 변경 검토/승인/병합을 진행하지 않았고, Pages deploy workflow 재실행도 하지 않음. main은 그대로 유지. 앱 URL 및 HTTP 접속 미확인.
- 최근 Actions: PR #30 #52083774894 success; main CI #51914069902 success; 이전 Pages run #51914069898은 Configure GitHub Pages 권한 오류로 실패.
- 제약 유지: $0, 합성 데이터만, 사용자 PC/로컬 접근 금지, 외부 연락 금지, 기존 RLS/SQL CI 유지, 신규 운영 보안 확장 동결.
- 다음 조건: 사용자가 Pages Source를 GitHub Actions로 설정한 뒤 API `has_pages=true` 확인 시에만 PR #30 검토·병합, 실제 Pages 배포 및 앱 URL HTTP 확인.

## 2026-12-27 — 최신 PR #30 CI 2개 head 검증 및 Pages gate
- main SHA `deb5f8da81f8b3879f1399887c954d8b5a1e0d8b`; open PR #30 최신 head `d8fd4861f3098e47fe333102afc592a5a17c628f`; open issues #1/#2/#24 확인.
- 최신 head Actions #52084567821 `success`: Node 76/76, Vite production build, Chromium E2E 16/16, database-rls success. PostgreSQL RLS 13/13, invitation/authorization 13/13, adapter contract, migrations, atomic RPC ATOMIC-01~12, concurrent idempotency/CAS, mutation probe+rollback 통과.
- 중간 head `6f756840991d6af640e38e8cf23222194ce20cdd` Actions #52084558453도 별도로 `success`: 동일 Node 76/76, Chromium 16/16, Vite build 및 database-rls 전부 통과. 최신 head 검증과 혼동하지 않음.
- CI 확인 후 저장소 API 재조회: `has_pages=false`, `homepage=null`. 조건 미충족으로 PR #30 변경 검토/승인/병합하지 않았고 Pages workflow도 재실행하지 않음. main 변경 없음. 앱 URL/HTTP 미확인.
- 제약 유지: $0, 합성 데이터만, 사용자 PC/로컬 접근 금지, 외부 연락 금지, 기존 RLS/SQL CI 유지, 신규 운영 보안 확장 동결.
- 다음 단계는 사용자가 Settings → Pages → Build and deployment → Source = GitHub Actions 설정 후 API `has_pages=true` 확인 시에만 PR 검토·병합 및 실제 Pages 배포/HTTP 검증.

## 2026-12-27 — PR #30 head ffa006a CI 완료 및 Pages gate 재확인
- 최신 main SHA: `deb5f8da81f8b3879f1399887c954d8b5a1e0d8b`. 열린 PR #30 1건(head `ffa006a888c87ece2c36e4c01e604f7e0483a846`), 열린 이슈 #1/#2/#24 확인.
- PR #30 최신 head Actions #52086150489 완료 `success`. build job 및 database-rls job 모두 `success`.
- build 단계: Setup Node, 의존성 설치, app-level listing workflow tests, Vite production build, Chromium 설치, browser UI/storage E2E 단계가 모두 성공. Node 테스트 단계와 Chromium E2E 단계는 성공 상태이며, 이 실행의 job metadata에는 테스트 개별 통과 건수가 노출되지 않아 숫자는 별도 단정하지 않음.
- database-rls 단계: PostgreSQL 16 컨테이너 초기화, base schema/RLS migration, 기존 RLS allow/deny 13개, office invitation/authorization RPC, browser/server adapter SQL contract, prerequisite migration, atomic listing idempotency RPC, authorization/idempotency/rollback, 동시 idempotency serialization, concurrent compare-and-swap, RLS policy mutation probe가 모두 성공.
- 저장소 API 재확인: `has_pages=false`, `homepage=null`. 조건 미충족이므로 PR #30 변경사항 검토/승인/병합 및 Pages workflow 재실행은 하지 않음. main SHA 불변. 앱 URL/HTTP 접속 미확인.
- 최신 Actions 목록에서 #52086150489 success, 이전 최신 head #52084567821 및 중간 head #52084558453도 각각 success임을 구분 확인.
- 제약 유지: $0, 합성 데이터만, 사용자 PC/로컬 접근 금지, 외부 연락 금지, 기존 RLS/SQL CI 유지, 신규 운영 보안 확장 동결.
- 다음 조건: 사용자가 Settings → Pages → Build and deployment → Source = GitHub Actions 설정 완료 후 저장소 API `has_pages=true` 확인 시에만 PR 검토/병합 및 실제 Pages 배포·HTTP 검증.


## 2027-01-02 — 지도 공급자 평가 기록 (연동 전)
- 지도 비교 결과: 네이버 지도 1순위(국내 부동산 기본 지도), 카카오맵 2순위(대체 공급자), Google Maps 3순위(해외 확장 시 재평가).
- 결정: 공급자 adapter 분리, 자체 매물 주소/좌표/ID 관리, 지도 마커에서 매물 상세 및 고객/상담으로 연결.
- 실제 지도 SDK/API는 **미연결**. API 키/계정 조건 확인 전 호출하지 않는다.
- $0 제약: 계정별 무료량/대표 계정 조건을 확인하고 무료량 초과/과금 위험 시 중단. 비밀키를 브라우저/저장소에 노출하지 않는다. 합성 데이터만.
- 후속 추적: [Issue #52 — 지도 공급자 평가 및 네이버 지도 우선 연동 계획](https://github.com/useformotor10/real-estate-office/issues/52).

## 2027-01-02 — 지도 API 사용량을 업무 횟수로 설명하고 API-free 단계 확정
- 사용자는 토큰/기술 단위가 아니라 실제 사용 행동 기준으로 사용량 설명을 요청. Dynamic Map은 지도 이용, Geocoding은 주소 한 건 좌표 변환, Directions는 길찾기 요청으로 풀어서 설명하도록 기준을 문서화.
- 공식 요금/쿼터 재확인: Naver 대표 계정 기준 Dynamic Map 월 600만, Geocoding/Static Map 월 300만, Directions 5 월 6만 무료. Kakao 웹 SDK 일 30만, 일부 지도 REST API 일 10만 및 지도 SDK 최초 활성화 앱 조건. Google Dynamic Maps 월 1만, Street View SKU별 별도 한도. 실제 적용 조건은 계정 콘솔에서 재확인 필요.
- 제품 결정: Google Maps는 국내 POC에 불필요. API 없는 네이버 지도 외부 링크를 우선 제공하고, 앱 내부 지도/마커/자동 주소 좌표 변환/임베디드 거리뷰는 키·무료량·한도 확인 후 별도 단계로 둔다.
- 대화창 버튼 요구를 앱 내부 버튼과 구분: ChatGPT 응답의 상황판 열기, 사이트 접속, 다음 대화 복사, 다음 작업 적용 버튼을 제공하는 것으로 명확화.
- 상세 기준: docs/MAP-USAGE-AND-API-FREE-PLAN.md. 공식 무료량은 변경될 수 있고 과금 카운터의 실제 정의는 도입 시 콘솔에서 확인.
- PR #53에 문서 갱신 반영 중. 실제 SDK/API 연결 및 Pages 배포는 이번 문서 변경에 포함하지 않음.

## 2027-01-02 — API 키 없는 네이버 지도 링크 POC 구현 (PR #53, 검증 대기)
- PR #53에서 main SHA `46e965dad3d27ce748ac68e5d2094fe1f5fb7d6c`를 기준으로 지도 공급자 평가 문서에 이어 실제 UI 기능을 추가.
- 신규 `src/mapLinks.js`: 지도 API/SDK/키 없이 네이버 지도 검색 URL을 생성. 주소를 우선 사용하고, 주소가 비어 있거나 `주소 미입력`이면 유효한 위도/경도(또는 lat/lng/lon)가 함께 있을 때 좌표 문자열 검색으로 대체. 둘 다 없거나 좌표 범위가 잘못되면 URL을 만들지 않음.
- 매물 관리 목록에 매물별 '지도 열기' 링크 추가. 주소/좌표가 없는 매물에는 '주소·좌표 없음'을 표시하고 외부 링크를 노출하지 않음.
- 고객 상세의 관심 매물 카드에도 '네이버 지도 열기' 링크를 추가. 위치 정보가 없는 연결 매물은 위치 정보 필요 상태로 표시.
- 외부 링크는 HTTPS Naver Maps origin, 새 탭, `rel=noopener noreferrer`로 제한. 지도 SDK/API 호출, 키, 계정, 유료 서비스, 외부 데이터 요청은 추가하지 않음.
- 신규 Node 테스트: 주소 URL encoding, 주소 누락 시 좌표 대체, 주소/좌표 모두 누락, 범위 오류, 주소 우선순위. Playwright: 매물 링크 속성, 위치정보 없는 매물의 비활성 안내, 고객 관심 매물 링크와 모바일 viewport 가시성.
- 기존 고객/상담/후속 연락/관심 매물 이력 코드와 DB/RLS 코드는 수정하지 않음. 기존 회귀 테스트는 CI에서 함께 실행 대기.
- 결과 상태: 구현 및 GitHub PR 반영 완료, build/database-rls CI 실행 중. CI/Pages 배포/원격 smoke는 아직 성공 확인 전이며 main에는 미병합.
- 범위 한계: 현재 POC에는 좌표 입력 UI가 없으므로 좌표 대체는 향후 좌표가 저장된 listing 객체를 위한 fallback이다. 현재 일반 사용자 경로는 주소 기반 검색. 네이버 지도 사이트에서 검색 결과/위치가 실제로 해석되는지 공개 원격 브라우저 검증은 아직 수행 전.

## 2027-01-02 — 네이버 지도 API-free 링크 POC main 반영 및 배포 검증 완료
- PR #53 squash merge 완료: `76ccfaa53c1ba156f9483c211bfb6533cc006b0c`. 지도 비교/사용량 문서와 API 키 없는 네이버 지도 링크 UI·테스트를 main에 반영.
- 구현: 매물 관리 목록의 각 매물 행에 '지도 열기', 고객 상세의 관심 매물 카드에 '네이버 지도 열기'. 주소 우선, 주소 누락 시 유효한 위도/경도 쌍을 좌표 문자열 검색으로 대체. 주소·좌표 모두 없거나 좌표 범위 오류면 링크 대신 위치 정보 누락 안내.
- 링크는 `https://map.naver.com/p/search/` HTTPS, 새 탭, `noopener noreferrer`. 지도 SDK/API, Naver Cloud 계정, API 키, 결제수단, 외부 API 호출은 사용하지 않음.
- 단위/도메인 테스트: Node 85/85 통과(신규 URL helper 4케이스 포함). Chromium Playwright E2E 20/20 통과(매물 지도 링크, 주소/좌표 누락 UI, 고객 관심 매물 링크, 모바일 390px viewport 포함).
- PostgreSQL/RLS CI 통과: RLS 13/13, 초대/권한 13/13, adapter contract, server migration assertions 6, atomic listing RPC 12, 동일 요청 키 동시성, compare-and-swap, mutation probe/rollback.
- main CI [#53294409497](https://github.com/useformotor10/real-estate-office/actions/runs/53294409497) success. Pages deploy [#53294409581](https://github.com/useformotor10/real-estate-office/actions/runs/53294409581) success. 공개 Pages 원격 smoke [#53294480013](https://github.com/useformotor10/real-estate-office/actions/runs/53294480013) success: 앱 root와 /status.html HTTP 200, 모바일 첫 렌더/메뉴 포커스, 고객/상담/후속 이력 흐름, 매물 workspace, 데스크톱 상황판 렌더 통과.
- 최종 main SHA: `76ccfaa53c1ba156f9483c211bfb6533cc006b0c`. PR #53 merged. Issue #52는 내부 지도/마커/좌표 입력/거리뷰 API 여부 및 원격 Naver search 결과 확인이 남아 open 유지.
- 미검증 경계: E2E는 링크 href/target/rel 및 모바일 가시성을 검증했으나, 실제 사용자의 모바일 네이버 지도 앱 전환과 좌표 문자열이 네이버 지도에서 정확히 핀으로 해석되는지는 직접 확인하지 않음. 현재 앱에 좌표 입력 UI는 없음.
- 제약 유지: $0, 합성 데이터만, 사용자 PC/로컬 접근 없음, 외부 연락 없음, 실제 지도 API/SDK·Supabase 연결 없음.

# 인증·사무소 초대·공유 저장 보안 설계

> 상태: PostgreSQL migration/RPC 및 합성 데이터 CI 검증 구현. 실제 Supabase/Auth 연결과 앱 로그인 UI는 미구현.

## 목표 구성
- 인증: 실제 연결 시 Supabase Auth verified email OTP/magic-link 로그인 후보. 비밀번호를 앱 테이블에 저장하지 않고 Auth SDK 세션/JWT를 사용한다.
- 사무소 생성: 인증된 사용자가 `public.create_office(office_name)` RPC를 호출하면 호출자가 owner로 등록된다.
- 직원 초대: owner는 manager/agent, manager는 agent만 초대할 수 있다. `public.invite_office_member(office_id,email,role)`는 7일 만료 UUID를 반환한다.
- 초대 수락: 동일한 verified Auth 이메일로 로그인한 사람이 `public.accept_office_invitation(invitation_id)`를 호출한다. UUID만으로 수락할 수 없으며 이메일 일치, 미만료, 미취소, 미수락 조건이 필요하다.
- 초대 취소: owner는 manager/agent 초대, manager는 agent 초대만 취소할 수 있다.
- 역할: owner는 사무소 관리 및 매물 전체 관리, manager는 매물 전체 관리 및 agent 초대, agent는 본인 담당 매물 생성/수정만 허용한다. 역할은 서버 RLS/RPC에서 강제한다.
- 공유 데이터: `offices`, `office_members`, `listings`를 office_id로 격리한다. 사용자 요청은 Auth JWT의 `auth.uid()`와 RLS를 통과해야 한다.
- API 노출: `public` schema의 제한된 RPC만 API 진입점으로 사용한다. `private` helper schema는 Exposed schemas에 추가하지 않는다.

## 보안 통제
- Auth 이메일과 초대 이메일이 일치하고 `email_confirmed_at`이 설정된 계정만 수락할 수 있다.
- owner만 manager 초대 가능, manager는 agent만 초대 가능, agent는 초대 권한이 없다. owner 역할을 초대로 부여하지 않는다.
- 초대는 7일 만료, 1회 수락, 취소 가능. 동일 사무소/이메일 pending 초대는 부분 unique index로 중복 방지.
- `office_invitations` 직접 INSERT/UPDATE/DELETE 권한을 차단하고 같은 사무소 owner/manager만 조회 가능.
- SECURITY DEFINER 함수는 빈 search_path, schema-qualified references, authenticated 전용 최소 EXECUTE grants 사용.
- 브라우저에는 service_role 키를 넣지 않는다. 실제 연결 시 publishable/anon key와 RLS를 사용한다.

## 초대 전달의 현재 한계
- 이메일 전송 서비스는 연결하지 않는다. 관리자가 반환된 초대 UUID를 직접 전달하고, 초대받은 사람이 verified email로 수락해야 한다. AI가 외부인에게 연락하지 않는다.
- 자동 이메일/딥링크, 초대 관리 UI, 만료 초대 정리 job은 미구현이다.
- 수락/취소 시 초대 이메일을 invalid.local 대체값으로 치환해 잔존 PII를 줄인다.

## 실제 연결 전 남은 검증
- 실제 Supabase 프로젝트/계정은 생성하거나 연결하지 않았다.
- Supabase Auth/PostgREST JWT, RPC schema exposure, migration 적용, 브라우저 로그인/세션, 매물 서버 CRUD/다중 기기 동기화는 미검증.
- Public 저장소에는 합성 이메일/사용자만 사용한다. 실고객 데이터 운영 금지.


## 2026-12-20 — 브라우저 mock 인증 UI
- src/auth.js와 src/AuthWorkspace.jsx로 로그인/로그아웃, 사무소 선택, 직원 목록 및 초대 관리 화면을 추가했다. UI는 실제 인증이 아닌 mock only로 표시한다.
- 데모 계정은 합성 @example.test 주소만 사용하며 세션은 메모리에서만 유지된다.
- 권한 제한은 mock adapter에서 재검사한다. owner/manager/agent 역할별 초대 범위, 사무소 멤버십, 이메일 일치, 초대 1회 수락을 검증한다.
- 실제 Supabase Auth/RPC, 자동 이메일, server-side listing persistence 및 cross-device sync는 구현하지 않았다.

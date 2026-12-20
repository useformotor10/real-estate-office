# Supabase RLS 검증 시나리오

## 목적
사무소 간 데이터 격리와 역할별 매물 권한을 실제 Supabase 환경에 연결하지 않고도 반복 검증한다.

## 자동화 위치와 실행 방법
- GitHub Actions의 `database-rls` job이 매 push / pull request마다 임시 PostgreSQL 16 서비스를 시작한다.
- `supabase/tests/ci-bootstrap.sql`은 테스트 전용 `anon`, `authenticated` 역할과 `auth.users`, `auth.uid()` shim을 만든다.
- 그 다음 `supabase/schema.sql` → `supabase/migrations/20261220000100_office_rls.sql` → `supabase/tests/rls_ci_test.sql` 순서로 실행한다.
- psql은 `ON_ERROR_STOP=1`로 실행하므로 assertion 또는 SQL 오류가 발생하면 job이 실패한다.
- 모든 사용자/사무소/매물은 고정된 합성 fixture이며 실데이터나 Supabase 계정/비밀키를 사용하지 않는다.
- 이 테스트는 Supabase Auth/PostgREST 전체 스택이 아니라 PostgreSQL의 스키마·권한·RLS 정책을 검증하는 CI 호환 테스트다.

## 테스트 사용자 및 fixture
- A-owner: 사무소 A 소유자
- A-manager: 사무소 A 관리자
- A-agent: 사무소 A 담당 직원
- A-agent-peer: 사무소 A 다른 직원
- B-owner: 사무소 B 소유자
- outsider: 어떤 사무소에도 속하지 않은 사용자
- 사무소 A/B 각각 별도 매물 fixture를 가진다.

## 필수 허용/거부 테스트
| ID | 사용자 | 작업 | 기대 결과 |
|---|---|---|---|
| RLS-01 | anon | offices/listings 조회 | SQL 권한 거부 |
| RLS-02 | A-owner | A 사무소/매물 조회 | A 데이터만 허용 |
| RLS-03 | A-owner/A-manager | 사무소 이름 변경 및 매물 생성·수정·삭제 | owner만 이름 변경, owner/manager 매물 관리 허용 |
| RLS-04 | A-agent(담당자) | 본인 담당 매물 조회·수정 | 허용 |
| RLS-05 | A-agent | 다른 직원 담당 매물 수정 | 0 rows, 변경 없음 |
| RLS-06 | A-agent | 매물 삭제 | 0 rows, 삭제 없음 |
| RLS-07 | A-agent | A 사무소에 본인 담당 매물 생성 | 허용 |
| RLS-08 | A-agent | 다른 직원 담당 매물 생성 | RLS 거부 |
| RLS-09 | B-owner | A 사무소/매물 조회·수정 | 조회 0 rows, 수정 0 rows |
| RLS-10 | outsider | 매물 조회·생성 | 조회 0 rows, 생성 거부 |
| RLS-11 | A-agent | office_members 직접 추가/수정/삭제 | SQL 권한 거부 |
| RLS-12 | anon | private.create_office 호출 | SQL 권한 거부 |
| RLS-13 | A-owner | private.create_office로 새 사무소 생성 | 생성자 owner 등록 |

## 실제 Supabase와의 차이
- 테스트 shim은 Supabase JWT 검증, GoTrue, PostgREST, Supabase 내부 role grants 및 API Exposed schemas 설정을 구현하지 않는다.
- `private` 스키마는 비노출 상태를 유지해야 한다. Supabase API Exposed schemas에 `private`를 추가하지 않는다.
- 실제 Supabase 프로젝트에 migration을 적용하거나 실제 API 경유 검증을 수행한 결과로 오해하면 안 된다.
- 실제 Supabase 통합 검증은 무료 플랜 한도와 사용자 $0 제약을 지키면서 필요할 때만 별도 수행한다.

## 통과 판정
- 모든 13개 시나리오가 GitHub Actions에서 성공해야 CI 통과.
- 한 시나리오라도 예상과 다른 결과 또는 SQL 오류가 있으면 전체 workflow 실패.
- 실제 Supabase 적용/검증 전까지 운영 실데이터 사용 금지.


## 정책 변조 감지 테스트(Mutation probe)
- 기본 RLS-01~13 이후 같은 임시 PostgreSQL DB와 합성 fixture에서 \`supabase/tests/rls_mutation_probe.sql\` 실행.
- 하나의 transaction에서만 authenticated 대상 permissive SELECT 정책(\`USING (true)\`)을 임시 추가한다. 운영 migration은 수정하지 않는다.
- B-owner identity로 사무소 A의 합성 매물 ID를 조회한다. 노출 시 \`MUTATION_PROBE_EXPECTED_FAILURE:\` marker를 출력하고, 노출되지 않으면 \`MUTATION_PROBE_NOT_DETECTED\` 예외로 CI 실패.
- 예상된 P0001 assertion만 내부에서 구분한다. 다른 SQLSTATE/SQL 오류는 그대로 실패.
- transaction을 명시적으로 ROLLBACK한 뒤 pg_policies에서 임시 정책이 제거됐는지 확인.
- workflow는 psql exit code 0과 예상 실패, rollback, 완료 marker를 모두 요구한다. 임의 SQL 오류는 성공으로 처리하지 않는다.
- CI 통과 조건: 정상 RLS 13개 PASS + mutation probe가 정책 완화에 따른 cross-office 노출 탐지 + rollback 확인.

- 실행 증거: [GitHub Actions run #50587269636](https://github.com/useformotor10/real-estate-office/actions/runs/50587269636)에서 RLS 13개 step, mutation probe step, production build job 모두 success.

## 인증·초대 RPC 시나리오
- `supabase/migrations/20261220000200_office_invitations.sql`은 public RPC와 이메일 기반 초대 테이블을 추가한다.
- `supabase/tests/office_invitation_ci_test.sql`은 사무소 생성 RPC, owner/manager/agent 역할 제한, verified email, 1회 수락, 만료/취소, 사무소 격리, 직접 쓰기 차단, anon 차단을 합성 fixture로 검증한다.
- 기존 RLS-01~13과 mutation probe는 유지하고 신규 테스트를 별도 CI step으로 실행한다.
- CI Auth shim은 실제 Supabase Auth가 아니며 실제 JWT/PostgREST 통합 검증은 미실시.

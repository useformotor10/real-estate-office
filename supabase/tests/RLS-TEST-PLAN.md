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

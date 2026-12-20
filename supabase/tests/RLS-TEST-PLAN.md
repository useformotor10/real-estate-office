# Supabase RLS 검증 시나리오

## 목적
사무소 간 데이터 격리와 역할별 매물 권한을 실제 Supabase 환경에서 검증한다. 이 문서는 테스트 계획이며, 실행 결과가 아니다.

## 테스트 준비
- Supabase 테스트 프로젝트에 migration을 적용한다.
- 실제 고객정보가 아닌 합성 계정 4개를 만든다.
  - A-owner: 사무소 A 소유자
  - A-agent: 사무소 A 직원
  - B-owner: 사무소 B 소유자
  - outsider: 어떤 사무소에도 속하지 않은 사용자
- 각 사무소에 합성 매물을 1건 이상 만든다.

## 필수 허용/거부 테스트
| ID | 사용자 | 작업 | 기대 결과 |
|---|---|---|---|
| RLS-01 | 비로그인 | offices/listings 조회 | 거부 또는 빈 결과 |
| RLS-02 | A-owner | A 사무소/매물 조회 | 허용 |
| RLS-03 | A-owner | A 매물 생성·수정·삭제 | 허용 |
| RLS-04 | A-agent(담당자) | 본인 담당 매물 조회·수정 | 허용 |
| RLS-05 | A-agent | 타 직원 담당 매물 수정 | 거부 |
| RLS-06 | A-agent | 매물 삭제 | 거부 |
| RLS-07 | A-agent | A 사무소에 본인 담당 매물 생성 | 허용 |
| RLS-08 | A-agent | 다른 직원 담당 매물 생성 | 거부 |
| RLS-09 | B-owner | A 사무소/매물 조회·수정 | 거부 또는 빈 결과 |
| RLS-10 | outsider | 임의 사무소 매물 조회·생성 | 거부 또는 빈 결과 |
| RLS-11 | A-agent | office_members 직접 추가/수정/삭제 | 거부 |
| RLS-12 | 비로그인 | private.create_office 호출 | 거부 |
| RLS-13 | A-owner | private.create_office로 새 사무소 생성 | 생성자 owner로 등록 |

## 공식 기준 및 적용 전 검토 사항
- [Supabase 공식 RLS 가이드](https://supabase.com/docs/guides/database/postgres/row-level-security): 노출 스키마의 RLS 활성화, 명시적 GRANT, 작업별 정책, SQL 테스트 필요.
- [Supabase Database Functions](https://supabase.com/docs/guides/database/functions): SECURITY DEFINER는 빈 search_path를 고정하고 비노출 스키마에 두며 실행 권한을 제한.
- 정책 헬퍼와 사무소 생성 RPC는 비노출 `private` 스키마에 둔다. 프로젝트 API Exposed schemas에 `private`를 추가하지 않는다.

## 적용 전 검토 사항
- Supabase SQL Editor 또는 migration runner에서 적용한다.
- SQL 적용 성공만으로 RLS가 검증된 것은 아니다. 위 사용자별 테스트를 실행해야 한다.
- 현재 agent 정책은 본인에게 배정된 매물만 수정·삭제는 금지한다. 소유자/관리자는 사무소 매물 관리 가능하다.
- 직원 초대/멤버 추가 RPC는 아직 구현하지 않았다. 직접 테이블 쓰기를 열지 않는다.
- service_role 키는 클라이언트나 Public 저장소에 절대 넣지 않는다.

## 통과 판정
모든 필수 테스트가 기대 결과와 일치하고, 다른 사무소 데이터 접근이 차단된 증거가 기록되기 전까지 실고객정보를 사용하지 않는다.

# REAL OFFICE — 지도 기능별 API 필요 여부와 사용량 이해

기준일: 2027-01-02

## 결론
- Google Maps는 국내 REAL OFFICE POC의 필수 구성요소가 아니다. 국내 기본 지도 후보는 Naver Maps, Kakao Maps는 대체 후보로 둔다.
- API 없이 먼저 제공할 수 있는 것은 주소/매물 정보를 이용해 네이버 지도 앱·웹을 여는 외부 링크다. 지도 SDK 키, API 호출, 별도 지도 계정이 필요하지 않다.
- 앱 화면 안에 지도를 직접 표시하고, 매물 마커·이동/확대·지도 클릭 좌표 선택·앱 내부 거리뷰를 제공하려면 지도 SDK/API와 등록된 웹 도메인/키가 필요하다.
- 주소→위도·경도 변환(Geocoding)은 API 없이도 사용자가 좌표를 직접 입력하거나 외부 지도에서 위치를 확인해 저장하는 수동 흐름으로 시작할 수 있다. 자동 주소 변환은 별도 API 호출이다.
- 네이버 거리뷰를 앱 안에 임베드하는 기능은 SDK 지원·인증·약관 확인 후에만 구현한다. API 없이 할 수 있는 대안은 네이버 지도 외부 링크를 열어 사용자가 거리뷰를 확인하는 것이다.

## 사용량을 일상적인 횟수로 이해하기
아래는 공급자가 공지한 무료량을 사람이 이해하기 쉽게 바꾼 값이다. 실제 과금 카운터가 무엇을 세는지는 상품별 콘솔/공식 가이드에서 최종 확인해야 하며, 화면의 확대·이동·마커 수를 무조건 별도 호출로 계산하지 않는다.

### Naver Cloud Maps (대표 계정에 적용되는 무료량 기준)
- Web/Mobile Dynamic Map: 월 6,000,000건 무료. 대략 하루 평균 200,000건의 지도 이용 여력이다.
- Geocoding: 월 3,000,000건 무료. 주소 한 건을 좌표로 바꾸는 요청을 한 번 실행하면 대략 1건으로 생각할 수 있다.
- Static Map: 월 3,000,000건 무료. 정적인 지도 이미지 생성 요청 기준.
- Directions 5: 월 60,000건 무료. 길찾기 요청 기준.
- 무료량은 대표 계정 1개에 귀속되고 여러 Application이 공유한다. 대표 계정이 아니면 과금될 수 있다. Application별/전체 합산 한도를 무료량 안으로 설정하고 초과 사용은 비활성화해야 한다.

### Kakao Maps (현재 공식 quota 안내 기준)
- 웹 지도 JavaScript SDK: 하루 300,000건.
- 주소→좌표 변환 등 일부 지도 REST API: API별 하루 100,000건.
- Kakao API 전체 무료 월간량은 3,000,000건으로 안내되지만, 지도 SDK 무료량은 개발자 계정에서 최초 활성화한 앱에만 제공된다는 조건이 있다.
- 무료량과 유료 추가 사용 정책은 변경될 수 있으므로 실제 도입 직전에 다시 확인한다.

### Google Maps Platform (현재 공식 가격표 기준)
- Dynamic Maps: 월 10,000건 무료 사용량 기준.
- Static Street View: 월 10,000건, Dynamic Street View: 월 5,000건 무료 사용량 기준.
- Geocoding 등은 서비스별 별도 무료량/과금 단위가 적용된다. 무료량을 넘으면 종량 과금이므로 $0 원칙과 맞지 않는다.
- 따라서 Google은 국내 POC의 기본 공급자로 추가하지 않는다. 해외 확장 또는 특정 기능상 이점이 확인될 때만 별도 재평가한다.

## API 없이 먼저 구현할 기능
1. 매물 상세의 '네이버 지도에서 열기' 링크: 주소 또는 좌표를 이용해 네이버 지도 웹/앱으로 이동.
2. 고객 상세의 연결 매물 목록에서 같은 외부 지도 링크 제공.
3. 주소 텍스트와 선택적 위도/경도 필드를 자체 매물 데이터에 저장.
4. 지도 미연결 상태에서도 매물·고객·상담 업무가 정상 동작하도록 처리.
5. 합성 데이터 기반으로 링크 생성, 주소 누락, 좌표 누락, 모바일 링크 열기 테스트.

## API/키가 필요한 기능
1. REAL OFFICE 화면 내부의 실제 인터랙티브 지도와 매물 마커.
2. 지도 클릭으로 좌표를 고르거나 현재 지도 중심을 저장하는 기능.
3. 주소만 입력했을 때 좌표를 자동 계산하는 Geocoding.
4. 앱 내부에 지도 파노라마/거리뷰를 직접 렌더링하는 기능.
5. 자동 경로 계산/거리·시간 계산.

## 비용/보안 안전장치
- 프로젝트 비용 허용액은 $0. 유료 사용, 초과 과금, 유료 전환을 전제로 구현하지 않는다.
- 실제 키/계정이 없어도 되는 외부 지도 링크 기능부터 구현한다.
- SDK 도입 시 대표 계정 여부, 실제 무료량, 호출 카운터, referrer 제한, 일/월 hard limit, 초과 사용 차단을 먼저 확인한다.
- 키는 공개 가능한 브라우저 Client ID와 비밀 Client Secret을 구분한다. Secret, 비밀번호, 결제 정보는 대화나 Public GitHub에 올리지 않는다.
- 사용자 계정 생성/결제수단 등록을 요구하는 단계는 자동으로 진행하지 않는다. 사용자에게 실제로 필요한 최소 단계만 안내한다.

## ChatGPT 대화창 제어 버튼
REAL OFFICE 관련 대화의 응답에는 다음 네 가지 실제 동작 버튼을 제공한다. 이는 앱 내부 버튼이 아니다.
1. 상황판 열기: 공개 status.html 열기.
2. 사이트 접속: 실제 배포가 확인된 앱 URL 열기.
3. 다음 대화 복사: 최신 main/PR/이슈/결정/제약/검증/다음 작업을 클립보드에 복사.
4. 다음 작업 적용: 저장소의 다음 우선순위 작업을 새 사용자 메시지로 제출.
버튼을 제공할 수 없는 환경에서는 동작한다고 주장하지 않고 일반 링크/복사용 텍스트를 제공한다.

## 공식 근거
- Naver Maps 무료 이용량 정책: https://www.ncloud.com/support/faq/prod/2828
- Naver Maps 요금표: https://m.ncloud.com/charge/price/ko
- Naver Maps Application/호출 한도 가이드: https://guide.ncloud-docs.com/docs/application-maps-app-vpc
- Kakao Developers Quota: https://developers.kakao.com/docs/en/getting-started/quota
- Google Maps Platform Core pricing: https://developers.google.com/maps/billing-and-pricing/pricing
- Google Maps Platform free usage thresholds: https://developers.google.com/maps/billing-and-pricing/faq


const DEFAULT_LISTINGS = [
  {id:'RO-26001',title:'해운대구 우동 센텀파크 84㎡',type:'아파트',price:'6억 8,000만',deal:'매매',status:'광고중',owner:'김민수',address:'부산 해운대구 우동'},
  {id:'RO-26002',title:'수영구 광안동 상가 1층 52㎡',type:'상가',price:'보증금 3,000 / 월 180',deal:'월세',status:'검토중',owner:'박지현',address:'부산 수영구 광안동'},
  {id:'RO-26003',title:'남구 대연동 신축 오피스텔 28㎡',type:'오피스텔',price:'1억 4,500만',deal:'전세',status:'광고중',owner:'이준호',address:'부산 남구 대연동'},
  {id:'RO-26004',title:'동래구 온천동 단독주택 2층',type:'주택',price:'3억 2,000만',deal:'매매',status:'광고중',owner:'김민수',address:'부산 동래구 온천동'},
  {id:'RO-26005',title:'연제구 연산동 사무실 90㎡',type:'사무실',price:'보증금 2,000 / 월 110',deal:'월세',status:'광고중지',owner:'박지현',address:'부산 연제구 연산동'}
];

const OFFICE_SEEDS = {
  'office-haeundae': DEFAULT_LISTINGS,
  'office-suyeong': [
    {id:'SY-26001',title:'광안동 합성 오피스텔 31㎡',type:'오피스텔',price:'1억 2,000만',deal:'전세',status:'검토중',owner:'정다은',address:'합성시 수영구 광안동'},
    {id:'SY-26002',title:'민락동 합성 상가 1층',type:'상가',price:'보증금 1,000 / 월 90',deal:'월세',status:'광고중',owner:'최서연',address:'합성시 수영구 민락동'}
  ]
};

export const listingStorageKey = (officeId) => `real-office:listings:v1:${officeId}`;

export function createMockListingRepository(storage = globalThis.localStorage) {
  return {
    mode: 'mock',
    async list(officeId) {
      if (!OFFICE_SEEDS[officeId]) throw new Error('접근할 수 없는 사무소 데이터입니다.');
      try {
        const saved = storage?.getItem(listingStorageKey(officeId));
        const parsed = saved ? JSON.parse(saved) : null;
        return Array.isArray(parsed) ? parsed : OFFICE_SEEDS[officeId].map((item) => ({ ...item }));
      } catch {
        return OFFICE_SEEDS[officeId].map((item) => ({ ...item }));
      }
    },
    async save(officeId, listings) {
      if (!OFFICE_SEEDS[officeId]) throw new Error('접근할 수 없는 사무소 데이터입니다.');
      storage?.setItem(listingStorageKey(officeId), JSON.stringify(listings));
    }
  };
}

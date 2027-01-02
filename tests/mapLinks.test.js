import test from 'node:test';
import assert from 'node:assert/strict';
import { createNaverMapSearchUrl } from '../src/mapLinks.js';

test('주소가 있으면 키 없이 네이버 지도 검색 링크를 만든다', () => {
  const url = createNaverMapSearchUrl({ title: '합성 매물', address: '부산광역시 해운대구 센텀중앙로 90' });
  assert.equal(url, 'https://map.naver.com/p/search/' + encodeURIComponent('부산광역시 해운대구 센텀중앙로 90'));
  assert.equal(new URL(url).hostname, 'map.naver.com');
});

test('주소 누락 시 유효한 위도·경도가 있으면 좌표 검색 링크를 만든다', () => {
  assert.equal(createNaverMapSearchUrl({ address: '주소 미입력', latitude: 35.1796, longitude: 129.0756 }), 'https://map.naver.com/p/search/' + encodeURIComponent('35.1796, 129.0756'));
  assert.equal(createNaverMapSearchUrl({ address: '', lat: '37.5665', lng: '126.9780' }), 'https://map.naver.com/p/search/' + encodeURIComponent('37.5665, 126.978'));
});

test('좌표 한쪽이 누락되거나 잘못된 값이면 링크를 만들지 않는다', () => {
  assert.equal(createNaverMapSearchUrl({ address: '', latitude: 37.5 }), null);
  assert.equal(createNaverMapSearchUrl({ address: '', latitude: 'north', longitude: 127 }), null);
  assert.equal(createNaverMapSearchUrl({ address: '', latitude: 37.5, longitude: 181 }), null);
});

test('주소와 좌표가 모두 없거나 좌표 범위가 잘못되면 링크를 만들지 않는다', () => {
  assert.equal(createNaverMapSearchUrl({ address: '' }), null);
  assert.equal(createNaverMapSearchUrl({ address: '주소 미입력', latitude: 91, longitude: 129 }), null);
  assert.equal(createNaverMapSearchUrl(null), null);
});

test('주소가 좌표보다 우선하고 외부 링크 스킴은 네이버 HTTPS로 고정한다', () => {
  const url = createNaverMapSearchUrl({ address: '부산 해운대구', latitude: 35, longitude: 129 });
  assert.ok(url.startsWith('https://map.naver.com/'));
  assert.ok(url.endsWith(encodeURIComponent('부산 해운대구')));
  assert.ok(!url.endsWith(encodeURIComponent('35, 129')));
});

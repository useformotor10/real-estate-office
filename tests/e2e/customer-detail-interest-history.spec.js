import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') await route.continue();
    else await route.abort();
  });
});

test('고객 상세에서 관심 매물 상태와 연결 변경 이력을 상담 이력과 함께 확인하고 복원한다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('합성 이메일').fill('owner@example.test');
  await page.getByLabel('데모 비밀번호').fill('demo1234');
  await page.getByRole('button', { name: '모의 로그인' }).click();
  await page.getByRole('button', { name: '매물 관리', exact: true }).click();
  await page.getByRole('button', { name: '매물 등록' }).first().click();
  const listingDialog = page.getByRole('dialog');
  await listingDialog.getByLabel('매물명').fill('E2E 고객 관심 좌표 전용 매물');
  await listingDialog.getByLabel('매물 유형').selectOption({ label: '아파트' });
  await listingDialog.getByLabel('거래 유형').selectOption({ label: '매매' });
  await listingDialog.getByLabel('위도').fill('37.5665');
  await listingDialog.getByLabel('경도').fill('126.9780');
  await listingDialog.getByLabel('담당 직원').selectOption({ label: '김민수' });
  await listingDialog.getByRole('button', { name: '매물 추가' }).click();
  await page.getByRole('button', { name: '고객 관리', exact: true }).click();

  await page.locator('.customer-list').getByRole('button', { name: /테스트 고객 A/ }).click();
  await page.getByRole('button', { name: '이 고객 상담 기록 추가' }).click();
  const consultation = page.getByRole('dialog');
  await consultation.getByLabel('상담 내용').fill('고객 상세 관심 매물 흐름 합성 상담');
  await consultation.getByLabel('후속 연락 예정일').fill('2099-12-29');
  await consultation.getByRole('button', { name: '상담 저장' }).click();
  await expect(page.getByText('고객 상세 관심 매물 흐름 합성 상담', { exact: true })).toBeVisible();

  const links = page.locator('.customer-listing-links');
  await links.getByLabel('연결할 고객').selectOption({ label: '테스트 고객 A' });
  const listingSelect = links.getByLabel('연결할 매물');
  const option = listingSelect.locator('option').nth(1);
  const listingId = await option.getAttribute('value');
  const listingTitle = (await option.textContent()).trim().split(' · ')[0];
  expect(listingId).toBeTruthy();
  await listingSelect.selectOption(listingId);
  await links.getByRole('button', { name: '연결 저장' }).click();

  const detail = page.locator('.customer-detail');
  await expect(detail.getByRole('heading', { name: '관심 매물 현황' })).toBeVisible();
  await expect(detail.getByText(listingTitle, { exact: true })).toBeVisible();
  const mapLink = detail.getByRole('link', { name: listingTitle + ' 네이버 지도에서 열기' });
  await expect(mapLink).toBeVisible();
  await expect(mapLink).toHaveAttribute('target', '_blank');
  await expect(mapLink).toHaveAttribute('href', /^https:\/\/map\.naver\.com\/p\/search\//);
  if (listingTitle === 'E2E 고객 관심 좌표 전용 매물') await expect(mapLink).toHaveAttribute('href', new RegExp(encodeURIComponent('37.5665, 126.978')));
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(mapLink).toBeVisible();
  await expect(mapLink).toHaveAttribute('href', /^https:\/\/map\.naver\.com\/p\/search\//);
  await page.setViewportSize({ width: 1280, height: 900 });
  const status = detail.getByLabel(listingTitle+' 관심 상태');
  await status.selectOption('방문 예정');
  await expect(detail.locator('.activity-timeline [data-event-type="listing-status"]').filter({ hasText: '관심 → 방문 예정' })).toBeVisible();
  await status.selectOption('검토 중');
  await expect(detail.locator('.activity-timeline [data-event-type="listing-status"]').filter({ hasText: '방문 예정 → 검토 중' })).toBeVisible();
  await expect(detail.getByText('고객 상세 관심 매물 흐름 합성 상담', { exact: true })).toBeVisible();
  const timeline = detail.locator('.activity-timeline');
  await expect(detail.getByRole('heading', { name: '고객 활동 타임라인' })).toBeVisible();
  await expect(timeline.locator('[data-event-type="consultation"]')).toContainText('고객 상세 관심 매물 흐름 합성 상담');
  await expect(timeline.locator('[data-event-type="follow-up-scheduled"]')).toContainText('2099-12-29');
  await expect(timeline.locator('[data-event-type="listing-connected"]')).toContainText(listingTitle);
  await expect(timeline.locator('[data-event-type="listing-status"]')).toHaveCount(2);
  const timelineText = await timeline.locator('.activity-event').allTextContents();
  expect(timelineText.findIndex(text => text.includes('방문 예정 → 검토 중'))).toBeLessThan(timelineText.findIndex(text => text.includes('관심 → 방문 예정')));
  await page.getByRole('button', { name: '테스트 고객 A 후속 연락 완료 처리' }).click();
  await expect(timeline.locator('[data-event-type="follow-up-completed"]')).toContainText('2099-12-29');

  await page.reload();
  await page.getByLabel('합성 이메일').fill('owner@example.test');
  await page.getByLabel('데모 비밀번호').fill('demo1234');
  await page.getByRole('button', { name: '모의 로그인' }).click();
  await page.getByRole('button', { name: '고객 관리', exact: true }).click();
  await page.locator('.customer-list').getByRole('button', { name: /테스트 고객 A/ }).click();
  const restored = page.locator('.customer-detail');
  await expect(restored.getByLabel(listingTitle+' 관심 상태')).toHaveValue('검토 중');
  await expect(restored.locator('.activity-timeline [data-event-type="listing-status"]').filter({ hasText: '관심 → 방문 예정' })).toBeVisible();
  await expect(restored.locator('.activity-timeline [data-event-type="listing-status"]').filter({ hasText: '방문 예정 → 검토 중' })).toBeVisible();
  await expect(restored.getByText('고객 상세 관심 매물 흐름 합성 상담', { exact: true })).toBeVisible();
  await expect(restored.locator('.activity-timeline [data-event-type="follow-up-completed"]')).toContainText('2099-12-29');
  await expect(restored.locator('.activity-timeline [data-event-type="listing-status"]')).toHaveCount(2);
});

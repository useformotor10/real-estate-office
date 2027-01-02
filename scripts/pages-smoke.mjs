import { chromium, expect } from '@playwright/test';

const baseUrl = (process.env.BASE_URL || 'https://useformotor10.github.io/real-estate-office').replace(/\/$/, '');
const appUrl = baseUrl + '/';
const statusUrl = baseUrl + '/status.html';
const failures = [];

async function checkHttp(url, expectedText) {
  const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) throw new Error(`Unexpected content-type ${contentType} for ${url}`);
  const html = await response.text();
  if (!html.includes(expectedText)) throw new Error(`Expected marker not found at ${url}: ${expectedText}`);
  console.log(`PASS HTTP ${response.status} ${url} (${contentType})`);
}

async function main() {
  await checkHttp(appUrl, 'REAL OFFICE');
  await checkHttp(statusUrl, 'REAL OFFICE');

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (error) => failures.push('Browser page error: ' + error.message));
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.hostname === 'useformotor10.github.io') return route.continue();
      return route.abort();
    });

    const response = await page.goto(appUrl, { waitUntil: 'networkidle', timeout: 30000 });
    if (!response?.ok()) throw new Error('Browser navigation did not return a successful app response.');
    await page.getByRole('heading', { name: '데모 로그인' }).waitFor({ state: 'visible' });
    console.log('PASS Browser app first render at mobile viewport');

    await page.getByLabel('합성 이메일').fill('owner@example.test');
    await page.getByLabel('데모 비밀번호').fill('demo1234');
    await page.getByRole('button', { name: '모의 로그인' }).click();
    const mobileMenu = page.getByRole('button', { name: '메뉴 열기' });
    await mobileMenu.click();
    const closeMenu = page.getByRole('button', { name: '메뉴 닫기' }).first();
    await closeMenu.waitFor({ state: 'visible' });
    const closeControlFocused = await closeMenu.evaluate((element) => element === document.activeElement);
    if (!closeControlFocused) throw new Error('Mobile navigation did not move focus to its close control.');
    await page.keyboard.press('Escape');
    const mobileMenuClosed = await mobileMenu.getAttribute('aria-expanded');
    const menuFocusRestored = await mobileMenu.evaluate((element) => element === document.activeElement);
    if (mobileMenuClosed !== 'false' || !menuFocusRestored) throw new Error('Mobile navigation did not close and restore focus after Escape.');
    console.log('PASS Browser mobile navigation focus, Escape and focus return');

    await page.setViewportSize({ width: 1440, height: 900 });
    console.log('PASS Switch to desktop viewport for interactive workflow checks');
    await page.getByRole('button', { name: '매물 관리', exact: true }).click();
    await page.getByRole('heading', { name: '매물 관리' }).waitFor({ state: 'visible' });
    await page.getByRole('button', { name: '매물 등록' }).first().click();
    const coordinateDialog = page.getByRole('dialog');
    await coordinateDialog.getByLabel('매물명').fill('Pages 원격 좌표 전용 합성 매물');
    await coordinateDialog.getByLabel('매물 유형').selectOption({ label: '아파트' });
    await coordinateDialog.getByLabel('거래 유형').selectOption({ label: '매매' });
    await coordinateDialog.getByLabel('위도').fill('37.5665');
    await coordinateDialog.getByLabel('경도').fill('126.9780');
    await coordinateDialog.getByLabel('담당 직원').selectOption({ label: '김민수' });
    await coordinateDialog.getByRole('button', { name: '매물 추가' }).click();
    const coordinateListingRow = page.locator('tbody tr').filter({ hasText: 'Pages 원격 좌표 전용 합성 매물' });
    const coordinateListingLink = coordinateListingRow.getByRole('link', { name: 'Pages 원격 좌표 전용 합성 매물 네이버 지도에서 열기' });
    await expect(coordinateListingLink).toHaveAttribute('href', new RegExp(encodeURIComponent('37.5665, 126.978')));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: '매물 등록' }).first().click();
    const mobileCoordinateDialog = page.getByRole('dialog');
    await mobileCoordinateDialog.getByLabel('위도').waitFor({ state: 'visible' });
    await mobileCoordinateDialog.getByLabel('경도').waitFor({ state: 'visible' });
    await mobileCoordinateDialog.getByRole('button', { name: '취소' }).click();
    await page.setViewportSize({ width: 1440, height: 900 });
    console.log('PASS Browser listing coordinate entry, persisted Naver coordinate link and mobile form');
    await page.getByRole('button', { name: '고객 관리', exact: true }).click();
    await page.getByRole('heading', { name: '고객 관리' }).waitFor({ state: 'visible' });

    await page.getByRole('button', { name: '고객 등록' }).click();
    const customerDialog = page.getByRole('dialog');
    await customerDialog.getByLabel('고객명').fill('Pages 원격 검증 고객');
    await customerDialog.getByLabel('연락처').fill('010-0000-0077');
    await customerDialog.getByLabel('관심 조건').fill('합성시 테스트 아파트');
    await customerDialog.getByRole('button', { name: '고객 저장' }).click();
    await page.getByRole('button', { name: /Pages 원격 검증 고객/ }).waitFor({ state: 'visible' });

    const linkPanel = page.locator('.customer-listing-links');
    await linkPanel.getByLabel('연결할 고객').selectOption({ label: 'Pages 원격 검증 고객' });
    const linkListingSelect = linkPanel.getByLabel('연결할 매물');
    const linkListingOption = linkListingSelect.locator('option').nth(1);
    await linkListingOption.waitFor({ state: 'attached' });
    const linkedListingId = await linkListingOption.getAttribute('value');
    const linkedListingTitle = (await linkListingOption.textContent()).trim().split(' · ')[0];
    if (!linkedListingId) throw new Error('No synthetic listing is available for the customer-link smoke check.');
    await linkListingSelect.selectOption(linkedListingId);
    await linkPanel.getByRole('button', { name: '연결 저장' }).click();
    await linkPanel.getByRole('status').filter({ hasText: '고객과 매물을 연결했습니다.' }).waitFor({ state: 'visible' });
    const savedLink = linkPanel.locator('.link-row').filter({ hasText: 'Pages 원격 검증 고객' });
    await savedLink.getByText(linkedListingTitle, { exact: false }).waitFor({ state: 'visible' });
    if (linkedListingTitle !== 'Pages 원격 좌표 전용 합성 매물') throw new Error('Coordinate-only listing was not selected for the customer interest link smoke.');
    const customerDetail = page.locator('.customer-detail');
    const coordinateCustomerMapLink = customerDetail.getByRole('link', { name: linkedListingTitle + ' 네이버 지도에서 열기' });
    await expect(coordinateCustomerMapLink).toHaveAttribute('href', new RegExp(encodeURIComponent('37.5665, 126.978')));
    await page.setViewportSize({ width: 390, height: 844 });
    await coordinateCustomerMapLink.waitFor({ state: 'visible' });
    await page.setViewportSize({ width: 1440, height: 900 });
    console.log('PASS Browser customer interest link for coordinate-only listing at mobile viewport');
    const interestStatus = customerDetail.getByLabel(linkedListingTitle + ' 관심 상태');
    await interestStatus.selectOption('방문 예정');
    await customerDetail.locator('.activity-timeline [data-event-type="listing-status"]').filter({ hasText: '관심 → 방문 예정' }).waitFor({ state: 'visible' });
    await interestStatus.selectOption('검토 중');

    await page.getByRole('button', { name: '상담 기록', exact: true }).click();
    const consultationDialog = page.getByRole('dialog');
    await consultationDialog.getByLabel('고객').selectOption({ label: 'Pages 원격 검증 고객' });
    await consultationDialog.getByLabel('상담 관심 매물').selectOption(linkedListingId);
    await consultationDialog.getByLabel('상담 내용').fill('Pages 원격 smoke test 합성 상담');
    await consultationDialog.getByLabel('후속 연락 예정일').fill('2099-12-31');
    await consultationDialog.getByRole('button', { name: '상담 저장' }).click();
    await page.locator('.customer-detail .activity-timeline [data-event-type="consultation"]').filter({ hasText: 'Pages 원격 smoke test 합성 상담' }).waitFor({ state: 'visible' });
    await page.locator('.customer-detail .activity-timeline [data-event-type="follow-up-scheduled"]').filter({ hasText: '예정일 2099-12-31' }).waitFor({ state: 'visible' });
    await page.locator('.customer-detail .activity-timeline [data-event-type="consultation"]').filter({ hasText: linkedListingTitle }).waitFor({ state: 'visible' });
    await page.locator('.follow-up-row').filter({ hasText: linkedListingTitle }).waitFor({ state: 'visible' });


    await customerDetail.locator('.activity-timeline [data-event-type="listing-status"]').filter({ hasText: '방문 예정 → 검토 중' }).waitFor({ state: 'visible' });
    const activityTimeline = customerDetail.locator('.activity-timeline');
    await activityTimeline.locator('[data-event-type="consultation"]').filter({ hasText: 'Pages 원격 smoke test 합성 상담' }).waitFor({ state: 'visible' });
    await activityTimeline.locator('[data-event-type="follow-up-scheduled"]').getByText('후속 연락 예약', { exact: true }).waitFor({ state: 'visible' });
    await activityTimeline.locator('[data-event-type="listing-connected"]').getByText('관심 매물 연결', { exact: true }).waitFor({ state: 'visible' });
    await expect(activityTimeline.locator('[data-event-type="listing-status"]')).toHaveCount(2);
    console.log('PASS Browser unified customer activity timeline for consultation, follow-up and listing history');

    await page.getByRole('button', { name: 'Pages 원격 검증 고객 후속 연락 완료 처리' }).click();
    await page.locator('.follow-up-row').waitFor({ state: 'detached' });
    await page.locator('.customer-detail .activity-timeline [data-event-type="follow-up-completed"]').filter({ hasText: '2099-12-31' }).waitFor({ state: 'visible' });
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByLabel('합성 이메일').fill('owner@example.test');
    await page.getByLabel('데모 비밀번호').fill('demo1234');
    await page.getByRole('button', { name: '모의 로그인' }).click();
    await page.getByRole('button', { name: '고객 관리', exact: true }).click();
    await page.locator('.customer-list').getByRole('button', { name: /Pages 원격 검증 고객/ }).click();
    await page.locator('.customer-detail .activity-timeline [data-event-type="consultation"]').filter({ hasText: 'Pages 원격 smoke test 합성 상담' }).waitFor({ state: 'visible' });
    await customerDetail.locator('.activity-timeline [data-event-type="follow-up-completed"]').getByText('후속 연락 완료', { exact: true }).waitFor({ state: 'visible' });
    await page.locator('.follow-up-row').waitFor({ state: 'detached' });
    const restoredLink = page.locator('.customer-listing-links .link-row').filter({ hasText: 'Pages 원격 검증 고객' });
    await restoredLink.getByText(linkedListingTitle, { exact: false }).waitFor({ state: 'visible' });
    const restoredDetail = page.locator('.customer-detail');
    await restoredDetail.getByLabel(linkedListingTitle + ' 관심 상태').waitFor({ state: 'visible' });
    await expect(restoredDetail.getByLabel(linkedListingTitle + ' 관심 상태')).toHaveValue('검토 중');
    await restoredDetail.locator('.activity-timeline [data-event-type="listing-status"]').filter({ hasText: '관심 → 방문 예정' }).waitFor({ state: 'visible' });
    await restoredDetail.locator('.activity-timeline [data-event-type="listing-status"]').filter({ hasText: '방문 예정 → 검토 중' }).waitFor({ state: 'visible' });
    await restoredDetail.locator('.activity-timeline [data-event-type="follow-up-completed"]').getByText('후속 연락 완료', { exact: true }).waitFor({ state: 'visible' });
    await restoredDetail.locator('.activity-timeline [data-event-type="consultation"]').filter({ hasText: 'Pages 원격 smoke test 합성 상담' }).waitFor({ state: 'visible' });
    await expect(restoredDetail.locator('.activity-timeline [data-event-type="listing-status"]')).toHaveCount(2);
    console.log('PASS Browser customer registration, unified activity timeline, follow-up completion and reload restore');

    await page.getByRole('button', { name: '매물 관리', exact: true }).click();
    await page.getByRole('heading', { name: '매물 관리' }).waitFor({ state: 'visible' });
    console.log('PASS Browser listing workspace route');
    await page.setViewportSize({ width: 1440, height: 900 });
    const desktopResponse = await page.goto(appUrl, { waitUntil: 'networkidle', timeout: 30000 });
    if (!desktopResponse?.ok()) throw new Error('Desktop viewport app navigation did not return a successful response.');
    await page.getByRole('heading', { name: '데모 로그인' }).waitFor({ state: 'visible' });
    console.log('PASS Browser app first render at desktop viewport');

    await page.goto(statusUrl, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'REAL OFFICE 진행 상황판' }).waitFor({ state: 'visible' });
    console.log('PASS Browser status page render at desktop viewport');
    if (failures.length) throw new Error(failures.join('\n'));
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error('FAIL Pages remote smoke test:', error.stack || error.message);
  process.exitCode = 1;
});

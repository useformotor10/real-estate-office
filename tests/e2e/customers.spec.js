import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') await route.continue();
    else await route.abort();
  });
});

test('고객 등록 → 검색 → 상담 → 후속 연락 완료 및 새로고침 복원', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('합성 이메일').fill('owner@example.test');
  await page.getByLabel('데모 비밀번호').fill('demo1234');
  await page.getByRole('button', { name: '모의 로그인' }).click();
  await page.getByRole('button', { name: '고객 관리', exact: true }).click();
  await expect(page.getByRole('heading', { name: '고객 관리' })).toBeVisible();

  await page.getByRole('button', { name: '고객 등록' }).click();
  const customerDialog = page.getByRole('dialog');
  await customerDialog.getByLabel('고객명').fill('E2E 합성 고객');
  await customerDialog.getByLabel('연락처').fill('010-0000-0099');
  await customerDialog.getByLabel('고객 유형').selectOption('매수');
  await customerDialog.getByLabel('관심 조건').fill('합성시 아파트');
  await customerDialog.getByRole('button', { name: '고객 저장' }).click();
  await expect(page.locator('.customer-list').getByRole('button', { name: /E2E 합성 고객/ })).toBeVisible();

  const linkPanel = page.locator('.customer-listing-links');
  await linkPanel.getByLabel('연결할 고객').selectOption({ label: 'E2E 합성 고객' });
  const listingSelect = linkPanel.getByLabel('연결할 매물');
  const listingOption = listingSelect.locator('option').nth(1);
  await listingOption.waitFor({ state: 'attached' });
  const linkedListingId = await listingOption.getAttribute('value');
  const linkedListingTitle = (await listingOption.textContent()).trim().split(' · ')[0];
  await listingSelect.selectOption(linkedListingId);
  await linkPanel.getByRole('button', { name: '연결 저장' }).click();
  await expect(linkPanel.getByRole('status').filter({ hasText: '고객과 매물을 연결했습니다.' })).toBeVisible();

  await page.getByLabel('고객 검색').fill('0099');
  await expect(page.locator('.customer-list').getByRole('button', { name: /E2E 합성 고객/ })).toBeVisible();
  await page.getByRole('button', { name: '상담 기록', exact: true }).click();
  const consultationDialog = page.getByRole('dialog');
  await expect(consultationDialog.getByLabel('고객')).toHaveValue(/customer-/);
  await consultationDialog.getByLabel('고객').selectOption({ label: 'E2E 합성 고객' });
  await consultationDialog.getByLabel('상담 방법').selectOption('전화');
  await consultationDialog.getByLabel('상담 관심 매물').selectOption(linkedListingId);
  await consultationDialog.getByLabel('상담 내용').fill('매수 희망 조건을 확인한 합성 상담 기록');
  await consultationDialog.getByLabel('후속 연락 예정일').fill('2099-12-30');
  await consultationDialog.getByRole('button', { name: '상담 저장' }).click();
  await expect(page.locator('.customer-detail .activity-timeline [data-event-type="consultation"]')).toContainText('매수 희망 조건을 확인한 합성 상담 기록');
  await expect(page.locator('.customer-detail .activity-timeline [data-event-type="consultation"]')).toContainText(linkedListingTitle);
  await expect(page.locator('.follow-up-row')).toContainText(linkedListingTitle);
  await expect(page.locator('.customer-detail .activity-timeline [data-event-type="follow-up-scheduled"]')).toContainText('예정일 2099-12-30');
  await expect(page.locator('.follow-up-row')).toHaveCount(1);
  await expect(page.getByText('예정 · 2099-12-30', { exact: true })).toBeVisible();

  await page.getByLabel('고객 검색').fill('없는 고객');
  await expect(page.getByText('검색 조건에 맞는 고객이 없습니다.')).toBeVisible();
  await page.getByLabel('고객 검색').fill('');
  await expect(page.getByRole('heading', { name: 'E2E 합성 고객' })).toBeVisible();

  await page.getByRole('button', { name: 'E2E 합성 고객 후속 연락 완료 처리' }).click();
  await expect(page.locator('.follow-up-row')).toHaveCount(0);
  await expect(page.locator('.customer-detail .activity-timeline [data-event-type="follow-up-completed"]')).toContainText('2099-12-30');

  await page.reload();
  await page.getByLabel('합성 이메일').fill('owner@example.test');
  await page.getByLabel('데모 비밀번호').fill('demo1234');
  await page.getByRole('button', { name: '모의 로그인' }).click();
  await page.getByRole('button', { name: '고객 관리', exact: true }).click();
  await page.locator('.customer-list').getByRole('button', { name: /E2E 합성 고객/ }).click();
  await expect(page.locator('.customer-detail .activity-timeline [data-event-type="consultation"]')).toContainText('매수 희망 조건을 확인한 합성 상담 기록');
  await expect(page.locator('.customer-detail .activity-timeline [data-event-type="follow-up-completed"]')).toContainText('2099-12-30');
  await expect(page.locator('.follow-up-row')).toHaveCount(0);
});

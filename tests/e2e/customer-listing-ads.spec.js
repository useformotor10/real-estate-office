import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') await route.continue();
    else await route.abort();
  });
});

test('고객-매물 연결 및 광고 상태 변경 이력이 저장·복원된다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('합성 이메일').fill('owner@example.test');
  await page.getByLabel('데모 비밀번호').fill('demo1234');
  await page.getByRole('button', { name: '모의 로그인' }).click();

  await page.getByRole('button', { name: '매물 관리', exact: true }).click();
  await page.getByRole('button', { name: '매물 등록' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('매물명').fill('E2E 연결 검증 합성 매물');
  await dialog.getByLabel('매물 유형').selectOption('아파트');
  await dialog.getByLabel('거래 유형').selectOption('매매');
  await dialog.getByLabel('담당 직원').selectOption('김민수');
  await dialog.getByRole('button', { name: '매물 추가' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('tbody tr').filter({ hasText: 'E2E 연결 검증 합성 매물' })).toBeVisible();

  await page.getByRole('button', { name: '고객 관리', exact: true }).click();
  const linkPanel = page.locator('.customer-listing-links');
  await linkPanel.getByLabel('연결할 고객').selectOption({ label: '테스트 고객 A' });
  const listingSelect = linkPanel.getByLabel('연결할 매물');
  const linkedListingId = await listingSelect.locator('option').filter({ hasText: 'E2E 연결 검증 합성 매물' }).getAttribute('value');
  expect(linkedListingId).toBeTruthy();
  await listingSelect.selectOption(linkedListingId);
  await linkPanel.getByRole('button', { name: '연결 저장' }).click();
  const savedLink = linkPanel.locator('.link-row').filter({ hasText: '테스트 고객 A' });
  await expect(savedLink.getByText('테스트 고객 A', { exact: true })).toBeVisible();
  await expect(savedLink.getByText(/E2E 연결 검증 합성 매물/)).toBeVisible();

  await page.getByRole('button', { name: '광고 관리', exact: true }).click();
  await expect(page.getByRole('heading', { name: '매물 광고 상태' })).toBeVisible();
  await page.getByLabel('광고 상태 변경 매물').selectOption({ label: 'E2E 연결 검증 합성 매물' });
  await page.getByLabel('변경할 광고 상태').selectOption('광고중');
  await page.getByLabel('변경 메모').fill('합성 광고 게시 준비 확인');
  await page.getByRole('button', { name: '상태 변경 기록' }).click();
  await expect(page.getByText('미등록 → 광고중')).toBeVisible();
  await expect(page.getByText('합성 광고 게시 준비 확인')).toBeVisible();

  await page.reload();
  await page.getByLabel('합성 이메일').fill('owner@example.test');
  await page.getByLabel('데모 비밀번호').fill('demo1234');
  await page.getByRole('button', { name: '모의 로그인' }).click();
  await page.getByRole('button', { name: '광고 관리', exact: true }).click();
  await page.getByLabel('광고 상태 변경 매물').selectOption({ label: 'E2E 연결 검증 합성 매물' });
  await expect(page.getByText('미등록 → 광고중')).toBeVisible();
  await page.getByRole('button', { name: '고객 관리', exact: true }).click();
  await expect(page.locator('.customer-listing-links .link-row').getByText('테스트 고객 A', { exact: true })).toBeVisible();
});

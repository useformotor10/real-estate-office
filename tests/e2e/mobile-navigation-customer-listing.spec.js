import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') await route.continue();
    else await route.abort();
  });
});

async function login(page) {
  await page.goto('/');
  await page.getByLabel('합성 이메일').fill('owner@example.test');
  await page.getByLabel('데모 비밀번호').fill('demo1234');
  await page.getByRole('button', { name: '모의 로그인' }).click();
}

async function openMobileMenu(page) {
  const trigger = page.getByRole('button', { name: '메뉴 열기' });
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('button', { name: '메뉴 닫기' }).first()).toBeFocused();
}

test('모바일 내비게이션은 Escape·포커스 복귀·메뉴 전환을 지원한다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);

  const trigger = page.getByRole('button', { name: '메뉴 열기' });
  const sidebar = page.locator('#workspace-navigation');
  await expect(sidebar).toHaveAttribute('aria-hidden', 'true');
  await expect(sidebar).toHaveAttribute('inert', '');

  const dimensions = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width + 1);

  await openMobileMenu(page);
  await page.getByRole('button', { name: '직원 및 권한', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '메뉴 닫기' }).first()).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: '직원 및 권한', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
  await expect(sidebar).toHaveAttribute('aria-hidden', 'true');

  await openMobileMenu(page);
  await page.getByRole('button', { name: '고객 관리', exact: true }).click();
  await expect(page.getByRole('heading', { name: '고객 관리' })).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
});

test('새 고객 등록 직후 매물과 연결하고 중복 방지·삭제·새로고침 복원을 검증한다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await openMobileMenu(page);
  await page.getByRole('button', { name: '고객 관리', exact: true }).click();

  await page.getByRole('button', { name: '고객 등록' }).click();
  const customerDialog = page.getByRole('dialog');
  await customerDialog.getByLabel('고객명').fill('E2E 신규 연결 고객');
  await customerDialog.getByLabel('연락처').fill('010-0000-0198');
  await customerDialog.getByLabel('고객 유형').selectOption('매수');
  await customerDialog.getByLabel('관심 조건').fill('합성시 신축 아파트');
  await customerDialog.getByRole('button', { name: '고객 저장' }).click();
  await expect(page.getByRole('heading', { name: 'E2E 신규 연결 고객' })).toBeVisible();

  const panel = page.locator('.customer-listing-links');
  const customerSelect = panel.getByLabel('연결할 고객');
  await expect(customerSelect.locator('option', { hasText: 'E2E 신규 연결 고객' })).toHaveCount(1);
  await customerSelect.selectOption({ label: 'E2E 신규 연결 고객' });
  const listingSelect = panel.getByLabel('연결할 매물');
  const listingOption = listingSelect.locator('option').nth(1);
  const listingId = await listingOption.getAttribute('value');
  const listingLabel = (await listingOption.textContent()).trim();
  expect(listingId).toBeTruthy();
  await listingSelect.selectOption(listingId);
  await panel.getByRole('button', { name: '연결 저장' }).click();
  await expect(panel.getByRole('status')).toHaveText('고객과 매물을 연결했습니다.');
  const savedLink = panel.locator('.link-row').filter({ hasText: 'E2E 신규 연결 고객' });
  await expect(savedLink).toContainText(listingLabel);

  await listingSelect.selectOption(listingId);
  await panel.getByRole('button', { name: '연결 저장' }).click();
  await expect(panel.getByRole('alert')).toHaveText('이미 연결된 고객과 매물입니다.');
  await expect(panel.locator('.link-row')).toHaveCount(1);

  await openMobileMenu(page);
  await page.getByRole('button', { name: '고객 관리', exact: true }).click();
  const panel = page.locator('.customer-listing-links');
  const customerSelect = panel.getByLabel('연결할 고객');
  await expect(customerSelect.locator('option', { hasText: 'E2E 신규 연결 고객' })).toHaveCount(1);
  await customerSelect.selectOption({ label: 'E2E 신규 연결 고객' });
  const listingSelect = panel.getByLabel('연결할 매물');
  const listingId = await listingSelect.locator('option', { hasText: 'E2E 고객 연결 대상 매물' }).getAttribute('value');
  expect(listingId).toBeTruthy();
  await listingSelect.selectOption(listingId);
  await panel.getByRole('button', { name: '연결 저장' }).click();
  await expect(panel.getByRole('status')).toHaveText('고객과 매물을 연결했습니다.');
  const savedLink = panel.locator('.link-row').filter({ hasText: 'E2E 신규 연결 고객' });
  await expect(savedLink).toContainText('E2E 고객 연결 대상 매물');

  await listingSelect.selectOption(listingId);
  await panel.getByRole('button', { name: '연결 저장' }).click();
  await expect(panel.getByRole('alert')).toHaveText('이미 연결된 고객과 매물입니다.');
  await expect(panel.locator('.link-row')).toHaveCount(1);

  await page.reload();
  await login(page);
  await openMobileMenu(page);
  await page.getByRole('button', { name: '고객 관리', exact: true }).click();
  const restoredPanel = page.locator('.customer-listing-links');
  await expect(restoredPanel.locator('.link-row')).toContainText('E2E 신규 연결 고객');
  await expect(restoredPanel.locator('.link-row')).toContainText(listingLabel);
  await restoredPanel.getByRole('button', { name: 'E2E 신규 연결 고객 연결 삭제' }).click();
  await expect(restoredPanel.getByRole('status')).toHaveText('고객·매물 연결을 삭제했습니다.');
  await expect(restoredPanel.locator('.link-row')).toHaveCount(0);
});

import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') await route.continue();
    else await route.abort();
  });
});

test('RPC mock 기반 등록·수정·삭제가 사무소 범위 저장소에 반영된다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('합성 이메일').fill('owner@example.test');
  await page.getByLabel('데모 비밀번호').fill('demo1234');
  await page.getByRole('button', { name: '모의 로그인' }).click();
  await page.getByRole('button', { name: '매물 관리', exact: true }).click();
  const title = 'Chromium RPC 합성 매물';
  await page.getByRole('button', { name: '매물 등록' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('매물명').fill(title);
  await dialog.getByLabel('매물 유형').selectOption('아파트');
  await dialog.getByLabel('거래 유형').selectOption('매매');
  await dialog.getByLabel('담당 직원').selectOption({ label: '김민수' });
  await dialog.getByRole('button', { name: '매물 추가' }).click();
  let row = page.locator('tbody tr').filter({ hasText: title });
  await expect(row).toBeVisible();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('real-office:mock-rpc:v1:office-haeundae') || '{}').items?.some((item) => item.title === 'Chromium RPC 합성 매물'))).toBe(true);
  await row.getByRole('button', { name: title + ' 수정' }).click();
  await page.getByRole('dialog').getByLabel('매물명').fill(title + ' 수정');
  await page.getByRole('dialog').getByRole('button', { name: '변경 저장' }).click();
  row = page.locator('tbody tr').filter({ hasText: title + ' 수정' });
  await expect(row).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await row.getByRole('button', { name: title + ' 수정 삭제' }).click();
  await expect(page.locator('tbody tr').filter({ hasText: title })).toHaveCount(0);
});

test('사무소 전환 후 이전 사무소 매물은 새 화면에 나타나지 않는다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('합성 이메일').fill('multi-office@example.test');
  await page.getByLabel('데모 비밀번호').fill('demo1234');
  await page.getByRole('button', { name: '모의 로그인' }).click();
  await page.getByRole('button', { name: '매물 관리', exact: true }).click();
  await expect(page.locator('tbody tr').filter({ hasText: 'RO-26001' })).toBeVisible();
  await page.getByLabel('업무 사무소 선택').selectOption('office-suyeong');
  await expect(page.locator('tbody tr').filter({ hasText: 'SY-26001' })).toBeVisible();
  await expect(page.locator('tbody tr').filter({ hasText: 'RO-26001' })).toHaveCount(0);
});


test('agent UI는 본인 배정 매물만 수정하고 삭제 권한은 제공하지 않는다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('합성 이메일').fill('agent@example.test');
  await page.getByLabel('데모 비밀번호').fill('demo1234');
  await page.getByRole('button', { name: '모의 로그인' }).click();
  await page.getByRole('button', { name: '매물 관리', exact: true }).click();

  const ownRow = page.locator('tbody tr').filter({ hasText: 'RO-26003' });
  const managerRow = page.locator('tbody tr').filter({ hasText: 'RO-26001' });
  await expect(ownRow.getByRole('button', { name: '남구 대연동 신축 오피스텔 28㎡ 수정' })).toBeEnabled();
  await expect(managerRow.getByRole('button', { name: '해운대구 우동 센텀파크 84㎡ 수정' })).toBeDisabled();
  await expect(page.getByRole('button', { name: /삭제$/ })).toHaveCount(0);

  const title = 'Agent 본인 배정 합성 매물';
  await page.getByRole('button', { name: '매물 등록' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('매물명').fill(title);
  await dialog.getByRole('button', { name: '매물 추가' }).click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('real-office:mock-rpc:v1:office-haeundae') || '{}').items?.find((item) => item.title === 'Agent 본인 배정 합성 매물'));
  expect(saved.assignedUserId).toBe('user-agent');
});

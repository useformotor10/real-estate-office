import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') await route.continue();
    else await route.abort();
  });
  await page.goto('/');
  await page.getByRole('button', { name: '직원 및 권한', exact: true }).click();
  await expect(page.getByRole('heading', { name: '로그인 · 사무소 · 직원 권한' })).toBeVisible();
});

async function login(page, email) {
  await page.getByLabel('합성 이메일').fill(email);
  await page.getByLabel('데모 비밀번호').fill('demo1234');
  await page.getByRole('button', { name: '모의 로그인' }).click();
  await expect(page.getByLabel('접속 사무소 선택')).toBeVisible();
}

test('owner 로그인, 사무소 선택, 직원 초대 생성 및 취소, 로그아웃', async ({ page }) => {
  await login(page, 'owner@example.test');
  await expect(page.getByText('현재 역할:').locator('..')).toContainText('owner');
  await page.getByLabel('직원 이메일').fill('new-agent@example.test');
  await page.getByLabel('초대 역할', { exact: true }).selectOption('agent');
  await page.getByRole('button', { name: '초대 생성' }).click();
  await expect(page.getByRole('status')).toContainText('mock-invite-1');
  const invite = page.locator('.auth-list li').filter({ hasText: 'new-agent@example.test' });
  await expect(invite).toContainText('대기 중');
  await invite.getByRole('button', { name: '취소' }).click();
  await expect(invite).toContainText('취소됨');
  await page.getByRole('button', { name: '로그아웃' }).click();
  await expect(page.getByRole('button', { name: '모의 로그인' })).toBeVisible();
});

test('manager는 agent 초대만 가능하고 agent는 직원 초대 UI를 볼 수 없다', async ({ page }) => {
  await login(page, 'manager@example.test');
  await expect(page.getByLabel('초대 역할', { exact: true })).toHaveValue('agent');
  await expect(page.getByLabel('초대 역할', { exact: true }).locator('option')).toHaveCount(1);
  await page.getByRole('button', { name: '로그아웃' }).click();
  await login(page, 'agent@example.test');
  await expect(page.getByRole('heading', { name: '직원 초대 관리' })).toHaveCount(0);
  await expect(page.getByLabel('직원 이메일')).toHaveCount(0);
  await expect(page.getByText('현재 역할:').locator('..')).toContainText('agent');
});

test('다른 사무소를 임의 선택할 수 없으며 등록된 사무소만 선택 목록에 표시', async ({ page }) => {
  await login(page, 'owner@example.test');
  const officeSelect = page.getByLabel('접속 사무소 선택');
  await expect(officeSelect.locator('option')).toHaveCount(1);
  await page.getByRole('button', { name: '로그아웃' }).click();
  await login(page, 'second-owner@example.test');
  await expect(officeSelect).toHaveValue('office-suyeong');
  await expect(officeSelect.locator('option')).toHaveCount(1);
});

test('초대 대상 합성 계정은 이메일이 일치할 때 초대를 수락한다', async ({ page }) => {
  await login(page, 'owner@example.test');
  await page.getByLabel('직원 이메일').fill('new-agent@example.test');
  await page.getByRole('button', { name: '초대 생성' }).click();
  const message = await page.getByRole('status').textContent();
  const invitationId = message.match(/mock-invite-\d+/)?.[0];
  expect(invitationId).toBeTruthy();

  await page.getByRole('button', { name: '로그아웃' }).click();
  await login(page, 'new-agent@example.test');
  await page.getByLabel('초대 ID').fill(invitationId);
  await page.getByRole('button', { name: '초대 수락' }).click();
  await expect(page.getByRole('status')).toContainText('모의 초대를 수락했습니다.');
  await expect(page.getByText('현재 역할:').locator('..')).toContainText('agent');
});

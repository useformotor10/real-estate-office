import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') await route.continue();
    else await route.abort();
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '데모 로그인' })).toBeVisible();
});

async function login(page, email, password = 'demo1234') {
  await page.getByLabel('합성 이메일').fill(email);
  await page.getByLabel('데모 비밀번호').fill(password);
  await page.getByRole('button', { name: '모의 로그인' }).click();
}

async function openStaff(page) {
  await page.getByRole('button', { name: '직원 및 권한', exact: true }).click();
  await expect(page.getByRole('heading', { name: '로그인 · 사무소 · 직원 권한' })).toBeVisible();
}

test('세션 없이 업무 홈·매물·고객 화면이 노출되지 않고 로그인으로 유도한다', async ({ page }) => {
  await expect(page.getByRole('heading', { name: '데모 로그인' })).toBeVisible();
  await expect(page.getByRole('button', { name: '업무 홈', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '매물 관리', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '고객 관리', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '모의 로그인' })).toBeVisible();
});

test('잘못된 계정 또는 비밀번호는 인증 오류를 표시하고 업무 화면을 열지 않는다', async ({ page }) => {
  await login(page, 'unknown@example.test');
  await expect(page.getByRole('alert')).toContainText('등록된 데모 계정이 없습니다.');
  await expect(page.getByRole('button', { name: '매물 관리', exact: true })).toHaveCount(0);
  await page.getByLabel('합성 이메일').fill('owner@example.test');
  await page.getByLabel('데모 비밀번호').fill('wrong-password');
  await page.getByRole('button', { name: '모의 로그인' }).click();
  await expect(page.getByRole('alert')).toContainText('데모 비밀번호가 올바르지 않습니다.');
});

test('owner 로그인 후 직원 초대를 생성·취소하고 로그아웃하면 전체 업무 화면이 잠긴다', async ({ page }) => {
  await login(page, 'owner@example.test');
  await expect(page.getByRole('button', { name: '매물 관리', exact: true })).toBeVisible();
  await openStaff(page);
  await expect(page.getByText('현재 역할:').locator('..')).toContainText('owner');
  await page.getByLabel('직원 이메일').fill('new-agent@example.test');
  await page.getByLabel('초대 역할', { exact: true }).selectOption('agent');
  await page.getByRole('button', { name: '초대 생성' }).click();
  await expect(page.getByRole('status')).toContainText('mock-invite-1');
  const invite = page.locator('.auth-list li').filter({ hasText: 'new-agent@example.test' });
  await expect(invite).toContainText('대기 중');
  await invite.getByRole('button', { name: '취소' }).click();
  await expect(invite).toContainText('취소됨');
  await page.locator('header').getByRole('button', { name: '로그아웃', exact: true }).click();
  await expect(page.getByRole('heading', { name: '데모 로그인' })).toBeVisible();
  await expect(page.getByRole('button', { name: '고객 관리', exact: true })).toHaveCount(0);
});

test('manager는 agent 초대만 가능하고 agent는 초대 관리 권한이 없다', async ({ page }) => {
  await login(page, 'manager@example.test');
  await openStaff(page);
  await expect(page.getByLabel('초대 역할', { exact: true })).toHaveValue('agent');
  await expect(page.getByLabel('초대 역할', { exact: true }).locator('option')).toHaveCount(1);
  await page.locator('header').getByRole('button', { name: '로그아웃', exact: true }).click();
  await login(page, 'agent@example.test');
  await openStaff(page);
  await expect(page.getByRole('heading', { name: '직원 초대 관리' })).toHaveCount(0);
  await expect(page.getByLabel('직원 이메일')).toHaveCount(0);
  await expect(page.getByText('현재 역할:').locator('..')).toContainText('agent');
});

test('복수 사무소 사용자의 전환에 따라 역할·매물 목록·저장 공간이 분리된다', async ({ page }) => {
  await login(page, 'multi-office@example.test');
  await expect(page.getByRole('heading', { name: '안녕하세요, 정다은님' })).toBeVisible();
  await page.getByRole('button', { name: '매물 관리', exact: true }).click();
  await expect(page.locator('tbody tr').filter({ hasText: 'RO-26001' })).toBeVisible();
  const office = page.getByLabel('업무 사무소 선택');
  await expect(office.locator('option')).toHaveCount(2);
  await office.selectOption('office-suyeong');
  await expect(office).toHaveValue('office-suyeong');
  await expect(page.locator('tbody tr').filter({ hasText: 'SY-26001' })).toBeVisible();
  await expect(page.locator('tbody tr').filter({ hasText: 'RO-26001' })).toHaveCount(0);
  await expect(page.getByText('manager · multi-office@example.test')).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('real-office:mock-rpc:v1:office-suyeong'))).not.toBeNull();
});

test('세션 만료 시 업무 화면을 닫고 로그인 화면으로 되돌린다', async ({ page }) => {
  await login(page, 'owner@example.test');
  await page.getByRole('button', { name: '매물 관리', exact: true }).click();
  await expect(page.getByRole('heading', { name: '매물 관리' })).toBeVisible();
  await page.getByRole('button', { name: '세션 만료 테스트' }).click();
  await expect(page.getByRole('heading', { name: '데모 로그인' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('세션이 만료되었습니다.');
  await expect(page.getByRole('button', { name: '매물 관리', exact: true })).toHaveCount(0);
});

test('초대 대상 합성 계정은 이메일이 일치할 때 초대를 수락한다', async ({ page }) => {
  await login(page, 'owner@example.test');
  await openStaff(page);
  await page.getByLabel('직원 이메일').fill('new-agent@example.test');
  await page.getByRole('button', { name: '초대 생성' }).click();
  const message = await page.getByRole('status').textContent();
  const invitationId = message.match(/mock-invite-\d+/)?.[0];
  expect(invitationId).toBeTruthy();
  await page.locator('header').getByRole('button', { name: '로그아웃', exact: true }).click();
  await login(page, 'new-agent@example.test');
  await expect(page.getByText('아직 가입된 사무소가 없습니다.')).toBeVisible();
  await page.getByLabel('초대 ID').fill(invitationId);
  await page.getByRole('button', { name: '초대 수락' }).click();
  await expect(page.getByRole('button', { name: '업무 홈', exact: true })).toBeVisible();
  await openStaff(page);
  await expect(page.getByText('현재 역할:').locator('..')).toContainText('agent');
});

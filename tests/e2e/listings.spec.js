import { test, expect } from '@playwright/test';

const newTitle = 'E2E 합성 매물 테스트동';
const editedTitle = 'E2E 합성 매물 수정본';
const storageKey = 'real-office:listings:v1';

test.beforeEach(async ({ page }) => {
  // Browser tests must not call external APIs, fonts, analytics, or third-party hosts.
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') {
      await route.continue();
    } else {
      await route.abort();
    }
  });
});

async function openListings(page) {
  await page.goto('/');
  await page.getByRole('button', { name: '매물 관리', exact: true }).click();
  await expect(page.getByRole('heading', { name: '매물 관리' })).toBeVisible();
}

async function createSyntheticListing(page, title = newTitle) {
  await page.getByRole('button', { name: '매물 등록' }).first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('매물명').fill(title);
  await dialog.getByLabel('매물 유형').selectOption({ label: '아파트' });
  await dialog.getByLabel('거래 유형').selectOption({ label: '매매' });
  await dialog.getByLabel('가격 정보').fill('테스트 가격 5억');
  await dialog.getByLabel('주소').fill('합성시 자동화구 테스트동');
  await dialog.getByLabel('담당 직원').selectOption({ label: '김민수' });
  await dialog.getByRole('button', { name: '매물 추가' }).click();
}

test('매물 등록 → 수정 → 상태 변경 → 검색/필터 → 삭제 전체 업무 흐름', async ({ page }) => {
  await openListings(page);

  await createSyntheticListing(page);
  let row = page.locator('tbody tr').filter({ hasText: newTitle });
  await expect(row).toBeVisible();
  await expect(row).toContainText('검토중');

  await row.getByRole('button', { name: newTitle + ' 수정' }).click();
  const editDialog = page.getByRole('dialog');
  await editDialog.getByLabel('매물명').fill(editedTitle);
  await editDialog.getByLabel('가격 정보').fill('수정된 합성 가격 5억 5,000만');
  await editDialog.getByRole('button', { name: '변경 저장' }).click();

  row = page.locator('tbody tr').filter({ hasText: editedTitle });
  await expect(row).toBeVisible();
  await expect(row).toContainText('수정된 합성 가격 5억 5,000만');

  await row.getByLabel(editedTitle + ' 상태 변경').selectOption({ label: '광고중지' });
  await expect(row).toContainText('광고중지');

  // Wait for the persistence effect, then reload into the app's default home page.
  await expect.poll(async () => page.evaluate((args) => {
    const records = JSON.parse(localStorage.getItem(args.key) || '[]');
    return records.find((item) => item.title === args.title)?.status;
  }, { key: storageKey, title: editedTitle })).toBe('광고중지');
  await page.reload();
  row = page.locator('tbody tr').filter({ hasText: editedTitle });
  await expect(row).toBeVisible();
  await expect(row.getByLabel(editedTitle + ' 상태 변경')).toHaveValue('광고중지');
  await page.getByRole('button', { name: '매물 관리', exact: true }).click();
  await expect(page.getByRole('heading', { name: '매물 관리' })).toBeVisible();

  await page.getByLabel('매물 검색').fill('수정본');
  await page.getByLabel('매물 상태 필터').selectOption({ label: '광고중지' });
  await expect(row).toBeVisible();
  await page.getByLabel('매물 상태 필터').selectOption({ label: '광고중' });
  await expect(page.getByText('검색 결과가 없습니다.')).toBeVisible();

  await page.getByLabel('매물 상태 필터').selectOption({ label: '전체' });
  await page.getByLabel('매물 검색').fill('');
  row = page.locator('tbody tr').filter({ hasText: editedTitle });
  await expect(row).toBeVisible();

  page.once('dialog', (dialog) => dialog.accept());
  await row.getByRole('button', { name: editedTitle + ' 삭제' }).click();
  await expect(page.locator('tbody tr').filter({ hasText: editedTitle })).toHaveCount(0);
});

test('공백 매물명 입력 시 실제 폼에 검증 오류를 표시하고 저장하지 않는다', async ({ page }) => {
  await openListings(page);
  await page.getByRole('button', { name: '매물 등록' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('매물명').fill('   ');
  await dialog.getByRole('button', { name: '매물 추가' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('매물명을 입력해 주세요.');
  await expect(dialog).toBeVisible();
});

test('localStorage 쓰기 실패를 사용자에게 알리고 새로고침 후 미저장 변경을 남기지 않는다', async ({ page }) => {
  await page.addInitScript((key) => {
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key) {
        throw new DOMException('Synthetic quota exceeded', 'QuotaExceededError');
      }
      return originalSetItem.call(this, name, value);
    };
  }, storageKey);

  await openListings(page);
  const warning = page.getByRole('alert').filter({ hasText: '브라우저 저장 공간에 기록하지 못했습니다.' });
  await expect(warning).toBeVisible();

  const blockedTitle = 'E2E 저장 실패 합성 매물';
  await createSyntheticListing(page, blockedTitle);
  await expect(page.locator('tbody tr').filter({ hasText: blockedTitle })).toBeVisible();
  await expect(warning).toBeVisible();

  await page.reload();
  await expect(page.locator('tbody tr').filter({ hasText: blockedTitle })).toHaveCount(0);
  await expect(warning).toBeVisible();
});

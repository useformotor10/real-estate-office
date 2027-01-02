import { test, expect } from '@playwright/test';

const newTitle = 'E2E 합성 매물 테스트동';
const editedTitle = 'E2E 합성 매물 수정본';
const storageKey = 'real-office:mock-rpc:v1:office-haeundae';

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
  await page.getByLabel('합성 이메일').fill('owner@example.test');
  await page.getByLabel('데모 비밀번호').fill('demo1234');
  await page.getByRole('button', { name: '모의 로그인' }).click();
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
  const mapLink = row.getByRole('link', { name: newTitle + ' 네이버 지도에서 열기' });
  await expect(mapLink).toBeVisible();
  await expect(mapLink).toHaveAttribute('target', '_blank');
  await expect(mapLink).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(mapLink).toHaveAttribute('href', /^https:\/\/map\.naver\.com\/p\/search\//);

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
    const stored = JSON.parse(localStorage.getItem(args.key) || 'null');
    const records = Array.isArray(stored) ? stored : (stored?.items || []);
    return records.find((item) => item.title === args.title)?.status;
  }, { key: storageKey, title: editedTitle })).toBe('광고중지');
  await page.reload();
  await expect(page.getByRole('heading', { name: '데모 로그인' })).toBeVisible();
  await page.getByLabel('합성 이메일').fill('owner@example.test');
  await page.getByLabel('데모 비밀번호').fill('demo1234');
  await page.getByRole('button', { name: '모의 로그인' }).click();
  await page.getByRole('button', { name: '매물 관리', exact: true }).click();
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

test('주소 없이 좌표만 입력한 매물은 등록·수정 후 좌표 검색 링크를 유지한다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openListings(page);
  await page.getByRole('button', { name: '매물 등록' }).first().click();
  const dialog = page.getByRole('dialog');
  const title = 'E2E 좌표만 있는 합성 매물';
  await expect(dialog.getByLabel('위도')).toBeVisible();
  await expect(dialog.getByLabel('경도')).toBeVisible();
  const latitudeBox = await dialog.getByLabel('위도').boundingBox();
  const longitudeBox = await dialog.getByLabel('경도').boundingBox();
  expect(latitudeBox.x).toBeGreaterThanOrEqual(0);
  expect(longitudeBox.x + longitudeBox.width).toBeLessThanOrEqual(390);
  await dialog.getByLabel('매물명').fill(title);
  await dialog.getByLabel('매물 유형').selectOption({ label: '아파트' });
  await dialog.getByLabel('거래 유형').selectOption({ label: '매매' });
  await dialog.getByLabel('위도').fill('37.5665');
  await dialog.getByLabel('경도').fill('126.9780');
  await dialog.getByLabel('담당 직원').selectOption({ label: '김민수' });
  await dialog.getByRole('button', { name: '매물 추가' }).click();
  let row = page.locator('tbody tr').filter({ hasText: title });
  await expect(row).toBeVisible();
  let link = row.getByRole('link', { name: title + ' 네이버 지도에서 열기' });
  await expect(link).toHaveAttribute('href', /^https:\/\/map\.naver\.com\/p\/search\//);
  await expect(link).toHaveAttribute('href', new RegExp(encodeURIComponent('37.5665, 126.978')));
  await row.getByRole('button', { name: title + ' 수정' }).click();
  await dialog.getByLabel('위도').fill('35.1796');
  await dialog.getByLabel('경도').fill('129.0756');
  await dialog.getByRole('button', { name: '변경 저장' }).click();
  row = page.locator('tbody tr').filter({ hasText: title });
  link = row.getByRole('link', { name: title + ' 네이버 지도에서 열기' });
  await expect(link).toHaveAttribute('href', new RegExp(encodeURIComponent('35.1796, 129.0756')));
  const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).items.find((item) => item.title === 'E2E 좌표만 있는 합성 매물'), storageKey);
  expect(stored.latitude).toBe(35.1796);
  expect(stored.longitude).toBe(129.0756);
});

test('위도·경도 누락 쌍과 범위 밖 값은 저장하지 않고 폼 오류를 표시한다', async ({ page }) => {
  await openListings(page);
  await page.getByRole('button', { name: '매물 등록' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('매물명').fill('E2E 잘못된 좌표 합성 매물');
  await dialog.getByLabel('위도').fill('91');
  await dialog.getByLabel('경도').fill('127');
  await dialog.getByLabel('담당 직원').selectOption({ label: '김민수' });
  await dialog.getByRole('button', { name: '매물 추가' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('위도는 -90 이상 90 이하의 숫자여야 합니다.');
  await dialog.getByLabel('위도').fill('37.5');
  await dialog.getByLabel('경도').fill('');
  await dialog.getByRole('button', { name: '매물 추가' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('위도와 경도를 모두 입력하거나 모두 비워 주세요.');
});

test('주소와 좌표가 없는 매물은 네이버 지도 링크 대신 위치 정보 안내를 표시한다', async ({ page }) => {
  await openListings(page);
  await page.getByRole('button', { name: '매물 등록' }).first().click();
  const dialog = page.getByRole('dialog');
  const title = 'E2E 위치 정보 누락 합성 매물';
  await dialog.getByLabel('매물명').fill(title);
  await dialog.getByLabel('매물 유형').selectOption({ label: '아파트' });
  await dialog.getByLabel('거래 유형').selectOption({ label: '매매' });
  await dialog.getByLabel('담당 직원').selectOption({ label: '김민수' });
  await dialog.getByRole('button', { name: '매물 추가' }).click();
  const row = page.locator('tbody tr').filter({ hasText: title });
  await expect(row).toBeVisible();
  await expect(row.getByText('주소·좌표 없음')).toBeVisible();
  await expect(row.getByRole('link')).toHaveCount(0);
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

test('mock RPC 저장 실패를 표시하고 재시도 성공 후 새로고침에도 유지한다', async ({ page }) => {
  await page.addInitScript((key) => {
    const originalSetItem = Storage.prototype.setItem;
    let failed = false;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && !failed) {
        failed = true;
        throw new DOMException('Synthetic quota exceeded', 'QuotaExceededError');
      }
      return originalSetItem.call(this, name, value);
    };
  }, storageKey);

  await openListings(page);
  const blockedTitle = 'E2E 저장 실패 후 재시도 합성 매물';
  await page.getByRole('button', { name: '매물 등록' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('매물명').fill(blockedTitle);
  await dialog.getByLabel('매물 유형').selectOption({ label: '아파트' });
  await dialog.getByLabel('거래 유형').selectOption({ label: '매매' });
  await dialog.getByLabel('담당 직원').selectOption({ label: '김민수' });
  await dialog.getByRole('button', { name: '매물 추가' }).click();
  await expect(dialog.getByRole('alert')).toContainText('mock RPC 저장에 실패했습니다.');
  await expect(page.locator('tbody tr').filter({ hasText: blockedTitle })).toHaveCount(0);

  await dialog.getByRole('button', { name: '매물 추가' }).click();
  await expect(page.locator('tbody tr').filter({ hasText: blockedTitle })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: '데모 로그인' })).toBeVisible();
  await page.getByLabel('합성 이메일').fill('owner@example.test');
  await page.getByLabel('데모 비밀번호').fill('demo1234');
  await page.getByRole('button', { name: '모의 로그인' }).click();
  await page.getByRole('button', { name: '매물 관리', exact: true }).click();
  await expect(page.locator('tbody tr').filter({ hasText: blockedTitle })).toBeVisible();
});


test('모바일 Chromium에서 매물 조회·가로 스크롤·상태 변경·키보드 수정·삭제와 접근성 이름을 검증한다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  await test.step('모바일 화면에서 합성 매물을 조회한다', async () => {
    await page.goto('/');
    await page.getByLabel('합성 이메일').fill('owner@example.test');
    await page.getByLabel('데모 비밀번호').fill('demo1234');
    await page.getByRole('button', { name: '모의 로그인' }).click();
    const menuButton = page.getByRole('button', { name: '메뉴 열기' });
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    await menuButton.click();
    await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    await page.getByRole('button', { name: '매물 관리', exact: true }).click();
    await expect(page.getByRole('heading', { name: '매물 관리' })).toBeVisible();
    await createSyntheticListing(page, 'E2E 모바일 합성 매물');
    await page.getByLabel('매물 검색').fill('모바일 합성');
    await expect(page.locator('tbody tr').filter({ hasText: 'E2E 모바일 합성 매물' })).toBeVisible();
    await expect(page.getByLabel('매물 상태 필터')).toBeVisible();
  });

  const row = page.locator('tbody tr').filter({ hasText: 'E2E 모바일 합성 매물' });
  const region = page.getByRole('region', { name: '매물 목록 가로 스크롤' });
  await test.step('목록 가로 스크롤과 키보드 포커스를 확인한다', async () => {
    await expect(region).toBeVisible();
    const dimensions = await region.evaluate((element) => ({
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth
    }));
    expect(dimensions.scrollWidth).toBeGreaterThan(dimensions.clientWidth);
    await region.focus();
    await expect(region).toBeFocused();
    await region.evaluate((element) => { element.scrollLeft = element.scrollWidth; });
    await expect.poll(() => region.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  });

  await test.step('상태 변경과 행별 접근성 이름을 확인한다', async () => {
    const status = row.getByLabel('E2E 모바일 합성 매물 상태 변경');
    const edit = row.getByRole('button', { name: 'E2E 모바일 합성 매물 수정' });
    const remove = row.getByRole('button', { name: 'E2E 모바일 합성 매물 삭제' });
    await expect(status).toHaveAccessibleName('E2E 모바일 합성 매물 상태 변경');
    await expect(edit).toHaveAccessibleName('E2E 모바일 합성 매물 수정');
    await expect(remove).toHaveAccessibleName('E2E 모바일 합성 매물 삭제');
    await status.selectOption({ label: '광고중지' });
    await expect(row).toContainText('광고중지');
  });

  await test.step('키보드 Enter와 Tab으로 수정하고 저장한다', async () => {
    const edit = row.getByRole('button', { name: 'E2E 모바일 합성 매물 수정' });
    await edit.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const titleInput = dialog.getByLabel('매물명');
    await titleInput.focus();
    await page.keyboard.press('Tab');
    await expect(dialog.getByLabel('매물 유형')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByLabel('거래 유형')).toBeFocused();
    await titleInput.fill('E2E 모바일 합성 수정 매물');
    await dialog.getByLabel('가격 정보').fill('모바일 수정 합성 가격');
    const save = dialog.getByRole('button', { name: '변경 저장' });
    await save.focus();
    await page.keyboard.press('Enter');
    const editedRow = page.locator('tbody tr').filter({ hasText: 'E2E 모바일 합성 수정 매물' });
    await expect(editedRow).toBeVisible();
    await expect(editedRow).toContainText('모바일 수정 합성 가격');
    await expect(editedRow.getByLabel('E2E 모바일 합성 수정 매물 상태 변경')).toHaveValue('광고중지');
  });

  await test.step('키보드 Enter로 삭제를 실행한다', async () => {
    const editedRow = page.locator('tbody tr').filter({ hasText: 'E2E 모바일 합성 수정 매물' });
    page.once('dialog', (browserDialog) => browserDialog.accept());
    const deleteButton = editedRow.getByRole('button', { name: 'E2E 모바일 합성 수정 매물 삭제' });
    await deleteButton.focus();
    await page.keyboard.press('Enter');
    await expect(editedRow).toHaveCount(0);
  });
});

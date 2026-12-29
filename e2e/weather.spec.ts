import { expect, test, type Page } from '@playwright/test';

async function openApp(page: Page) {
  await page.goto('/');
  await page.waitForSelector('.hero__temp', { timeout: 30_000 });
  const toastClose = page.locator('.toast__close');
  if (await toastClose.count()) await toastClose.click();
}

async function closeDetail(page: Page) {
  await page.getByRole('button', { name: 'Close details' }).click();
  await expect(page.locator('.detail-sheet')).toHaveCount(0);
}

test.describe('Weather app', () => {
  test('automatically asks for location and adds My Location when permitted', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      locale: 'en-US',
      geolocation: { latitude: 37.3349, longitude: -122.009 },
      permissions: ['geolocation'],
    });
    const page = await context.newPage();
    await openApp(page);
    await expect(page.locator('.hero__city')).toHaveText('My Location', { timeout: 15_000 });
    await expect(page.locator('.location-tile').first()).toContainText('My Location');
    await expect(page.locator('.location-tile--locate')).toHaveCount(0);
    await context.close();
  });

  test('searches, adds a city, and persists it', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openApp(page);

    await page.getByRole('button', { name: 'Search for a city', exact: true }).click();
    const search = page.locator('.search-panel');
    await expect(search).toBeVisible();
    await page.locator('.search-field input').fill('Paris');
    const paris = page.locator('.search-row', { hasText: 'Île-de-France' });
    await expect(paris).toBeVisible({ timeout: 12_000 });
    await paris.click();

    await expect(search).toHaveCount(0);
    await expect(page.locator('.hero__city')).toHaveText('Paris', { timeout: 20_000 });
    await expect(page.locator('.location-tile', { hasText: 'Paris' })).toHaveCount(1);

    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('weather.state.v1') ?? '{}'));
    expect(saved.selectedId).toContain('geo-');
    expect(saved.locations.some((location: { name: string }) => location.name === 'Paris')).toBe(true);
  });

  test('every metric card opens a centered glass detail popup with its content', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openApp(page);

    const cards = page.locator('.metric-card');
    const count = await cards.count();
    expect(count).toBe(11);

    for (let index = 0; index < count; index++) {
      await cards.nth(index).click();
      const sheet = page.locator('.detail-sheet');
      await expect(sheet).toBeVisible();
      const box = await sheet.boundingBox();
      expect(box).not.toBeNull();
      if (box) {
        const centerX = box.x + box.width / 2;
        const centerY = box.y + box.height / 2;
        expect(Math.abs(centerX - 720)).toBeLessThan(40);
        expect(Math.abs(centerY - 450)).toBeLessThan(80);
      }
      await expect(page.locator('.detail-sheet__heading')).not.toBeEmpty();
      const glass = await page.locator('.detail-sheet-host .glass-surface__material').evaluate(
        (element) => getComputedStyle(element).backdropFilter || getComputedStyle(element).webkitBackdropFilter,
      );
      expect(glass).toContain('blur');
      await closeDetail(page);
    }
  });

  test('conditions popup switches days and temperature mode', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openApp(page);

    await page.getByRole('button', { name: 'Open detailed conditions' }).click();
    await expect(page.locator('.detail-sheet__heading')).toHaveText(/Conditions/);
    const dateBefore = await page.locator('.detail-date').innerText();
    await page.locator('.day-strip__day').nth(2).click();
    await expect(page.locator('.detail-date')).not.toHaveText(dateBefore);

    await page.getByRole('button', { name: 'Feels Like', exact: true }).click();
    await expect(page.locator('.segmented-note, .detail-segmented-note')).toContainText('perceived temperature');
    await expect(page.locator('.line-chart svg')).toHaveCount(2);
    await closeDetail(page);
  });

  test('units convert live and persist', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openApp(page);
    const tempBefore = await page.locator('.hero__temp').innerText();

    await page.getByRole('button', { name: 'Settings', exact: false }).first().click();
    await expect(page.locator('.settings-panel')).toBeVisible();
    await page.getByRole('button', { name: /^Metric/ }).click();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.locator('.settings-panel')).toHaveCount(0);

    const tempAfter = await page.locator('.hero__temp').innerText();
    expect(tempAfter).not.toBe(tempBefore);
    await expect(page.locator('.sidebar__unit-badge')).toHaveText('°C');

    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('weather.state.v1') ?? '{}'));
    expect(saved.settings.temperature).toBe('c');
  });

  test('edit mode reorders tiles by dragging and removes a city', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openApp(page);

    const names = page.locator('.location-tile__name');
    const before = await names.allInnerTexts();
    expect(before.length).toBeGreaterThan(2);

    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await expect(page.locator('.location-tile--locate')).toHaveCount(0);
    await expect(page.locator('.location-tile__drag-handle').first()).toBeVisible();

    const tiles = page.locator('.location-tile-wrap');
    const firstBox = await tiles.nth(0).boundingBox();
    const lastBox = await tiles.nth(before.length - 1).boundingBox();
    expect(firstBox).not.toBeNull();
    expect(lastBox).not.toBeNull();
    if (firstBox && lastBox) {
      await page.mouse.move(lastBox.x + lastBox.width / 2, lastBox.y + lastBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(lastBox.x + lastBox.width / 2, lastBox.y - 30, { steps: 6 });
      await page.mouse.move(firstBox.x + firstBox.width / 2, firstBox.y + firstBox.height / 2, { steps: 18 });
      await page.mouse.up();
    }
    await expect(names.first()).toHaveText(before[before.length - 1]);

    const countBeforeRemove = await tiles.count();
    await page.getByRole('button', { name: `Remove ${before[0]}` }).click();
    await expect(tiles).toHaveCount(countBeforeRemove - 1);
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Edit', exact: true })).toBeVisible();
  });

  test('weather map opens, plays radar, and switches data layers', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openApp(page);

    await page.locator('.map-card__overlay').click();
    await expect(page.locator('.map-shell')).toBeVisible();
    await expect(page.locator('.map-timeline__title')).toHaveText('Precipitation');
    await expect(page.locator('.map-legend__title')).toHaveText('Precipitation');
    await expect(page.locator('.map-layer-dismiss')).toHaveCount(0);

    await page.locator('.map-layer-button').click();
    await expect(page.locator('.map-layer-menu')).toBeVisible();
    await page.locator('.map-layer-option', { hasText: 'Temperature' }).click();
    await expect(page.locator('.map-legend__title')).toHaveText('Temperature');
    await expect(page.locator('.map-shell .weather-map')).toHaveAttribute('data-grid-status', 'ready', {
      timeout: 20_000,
    });

    await page.locator('.map-layer-button').click();
    await page.locator('.map-layer-option', { hasText: 'Air Quality' }).click();
    await expect(page.locator('.map-legend__title')).toHaveText('Air Quality');
    await expect(page.locator('.map-shell .weather-map')).toHaveAttribute('data-grid-status', 'ready', {
      timeout: 20_000,
    });

    await page.locator('.map-layer-button').click();
    await page.locator('.map-layer-option', { hasText: 'Wind' }).click();
    await expect(page.locator('.map-legend__title')).toHaveText('Wind');
    await expect(page.locator('.map-shell .weather-map')).toHaveAttribute('data-grid-status', 'ready', {
      timeout: 20_000,
    });

    await page.getByRole('button', { name: 'Close map' }).click();
    await expect(page.locator('.map-shell')).toHaveCount(0);
  });
});

test.describe('Weather app on mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('opens the glass locations drawer and tidy mobile search', async ({ page }) => {
    await openApp(page);
    await expect(page.locator('.sidebar')).not.toBeInViewport();
    await expect(page.locator('.top-bar__menu')).toBeVisible();

    await page.getByRole('button', { name: 'Open locations' }).click();
    await expect(page.locator('.sidebar')).toBeInViewport();
    await expect(page.locator('.sidebar .brand')).toHaveText('Weather');

    await page.getByRole('button', { name: 'Close locations' }).click();
    await page.waitForTimeout(450);
    await page.getByRole('button', { name: 'Search for a city', exact: true }).click();
    const searchHost = page.locator('.search-panel-host');
    await expect(searchHost).toBeVisible();
    const box = await searchHost.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.width).toBeLessThanOrEqual(390);
      expect(box.x).toBeGreaterThanOrEqual(0);
    }
    await expect(page.locator('.search-row__icon')).toHaveCount(0);
    await page.locator('.search-panel__cancel').click();
    await expect(searchHost).toHaveCount(0);
  });

  test('opens detail and map popups within the mobile viewport', async ({ page }) => {
    await openApp(page);
    await page.locator('.metric-card').first().click();
    const sheet = page.locator('.detail-sheet');
    await expect(sheet).toBeVisible();
    const box = await sheet.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(390);
    }
    await closeDetail(page);

    await page.locator('.map-card__overlay').click();
    await expect(page.locator('.map-shell')).toBeVisible();
    await expect(page.locator('.map-timeline-wrap')).toBeVisible();
    await page.getByRole('button', { name: 'Close map' }).click();
    await expect(page.locator('.map-shell')).toHaveCount(0);
  });
});

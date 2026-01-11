import { expect, test } from '@playwright/test';

const uuidV7Regex = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const extractTimestamp = (uuid) => {
  const hex = uuid.replace(/-/g, '');
  const timestampHex = hex.slice(0, 12);
  return BigInt(`0x${timestampHex}`);
};

test('generates a valid UUID v7 in the readonly textbox', async ({ page }) => {
  await page.goto('/');

  const output = page.getByTestId('uuid-output');
  const generateButton = page.getByRole('button', { name: /generate/i });

  await expect(output).toHaveAttribute('readonly', '');

  await generateButton.click();
  const value = await output.inputValue();

  expect(value).toMatch(uuidV7Regex);

  const timestamp = extractTimestamp(value);
  const now = BigInt(Date.now());
  const delta = now > timestamp ? now - timestamp : timestamp - now;
  expect(delta).toBeLessThan(10000n);
});

test('switching to an RTL language updates document direction', async ({ page }) => {
  await page.goto('/');

  const languageSelect = page.getByTestId('lang-select');
  await languageSelect.selectOption('ar-SA');

  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});

test('switching from English to Spanish updates visible labels', async ({ page }) => {
  await page.goto('/');

  const languageSelect = page.getByTestId('lang-select');
  await languageSelect.selectOption('es-ES');

  await expect(page.getByRole('button', { name: 'generar' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Generador de UUID v7' })).toBeVisible();
});

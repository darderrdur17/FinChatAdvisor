const assert = require('node:assert/strict');
const { openPage, shot } = require('./lib');

const BASE = process.env.E2E_WEB_URL || 'http://localhost:3000';

(async () => {
  const { browser, page, issues } = await openPage(BASE, { width: 1440, height: 900 });
  const step = async (label, fn) => {
    await fn();
    await shot(page, `web-${label}`);
    console.log(`web: ${label} OK`);
  };

  await step('home', async () => {
    await page.waitForSelector('h1:has-text("Master your money")');
  });

  await step('chat', async () => {
    await page.goto(`${BASE}/chat`, { waitUntil: 'networkidle' });
    await page.fill('#chat-input', 'How do I create a budget?');
    await page.keyboard.press('Enter');
    await page.waitForSelector('[role="log"] >> text=50/30/20', { timeout: 15000 });
  });

  await step('dashboard-empty', async () => {
    await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Load sample data', { timeout: 10000 });
  });

  await step('dashboard-sample', async () => {
    await page.click('text=Load sample data');
    await page.waitForSelector('text=Alerts and insights', { timeout: 10000 });
    assert.match(await page.innerText('body'), /Alerts and insights|Recent expenses/);
  });

  await step('dashboard-tabs', async () => {
    await page.click('role=tab[name="Budget"]');
    await page.waitForTimeout(300);
    await page.click('role=tab[name="Goals"]');
    await page.waitForTimeout(300);
    await page.fill('input[id^="goal-amount-"]', '100');
    await page.click('text=Add funds');
    await page.waitForTimeout(600);
    await page.click('role=tab[name="Analytics"]');
    await page.waitForTimeout(300);
    await page.click('role=tab[name="Overview"]');
    await page.waitForTimeout(300);
  });

  await step('expense-modal', async () => {
    await page.click('button:has-text("Add expense") >> nth=0');
    await page.waitForSelector('[role="dialog"]:has-text("Add an expense")');
    await page.fill('#expense-description', 'Coffee with mentor');
    await page.fill('#expense-amount', '6.5');
    await page.click('[role="dialog"] button:has-text("Add expense")');
    await page.waitForSelector('[role="dialog"]:has-text("Add an expense")', {
      state: 'hidden',
      timeout: 10000,
    });
    await page.waitForSelector('text=Coffee with mentor', { timeout: 10000 });
  });

  await step('games-hub', async () => {
    await page.goto(`${BASE}/games`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Budget Blitz');
    await page.waitForSelector('text=Quiz Quest');
  });

  await step('budget-blitz', async () => {
    await page.goto(`${BASE}/games/budget-blitz`, { waitUntil: 'networkidle' });
    await page.click('button:has-text("Start round")');
    await page.waitForSelector('text=Finish round', { timeout: 8000 });
    const idealButtons = page.locator('button:has-text("Use ideal")');
    const count = await idealButtons.count();
    assert.ok(count > 0, 'expected ideal allocation buttons');
    for (let i = 0; i < count; i += 1) await idealButtons.nth(i).click();
    await page.click('button:has-text("Finish round")');
    await page.waitForSelector('text=Coach feedback', { timeout: 8000 });
  });

  await step('quiz-quest', async () => {
    await page.goto(`${BASE}/games/quiz-quest`, { waitUntil: 'networkidle' });
    await page.click('button:has-text("Start quiz")');
    await page.waitForSelector('[role="radiogroup"]', { timeout: 8000 });
    for (let q = 0; q < 5; q += 1) {
      await page.locator('[role="radio"]').first().click();
      await page.click('button:has-text("Next question"), button:has-text("Finish quiz")');
      await page.waitForTimeout(250);
    }
    await page.waitForSelector('text=Quiz complete', { timeout: 8000 });
  });

  await step('news', async () => {
    await page.goto(`${BASE}/news`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Market', { timeout: 10000 });
  });

  await step('not-found', async () => {
    await page.goto(`${BASE}/does-not-exist`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Page not found', { timeout: 5000 });
  });

  await step('auth', async () => {
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await page.locator('button:has-text("Sign in / Create account"):visible').click();
    await page.waitForSelector('[role="dialog"]:has(#auth-email)');
    await page.click('[role="tab"]:has-text("Create account")');
    await page.fill('#auth-name', 'E2E Learner');
    await page.fill('#auth-email', `e2e-${Date.now()}@example.com`);
    await page.fill('#auth-password', 'StrongPass123!');
    await page.click('[role="dialog"]:has(#auth-password) button[type="submit"]');
    await page.waitForSelector('span:has-text("E2E Learner"):visible', { timeout: 10000 });
    await page.locator('button:has-text("Sign out"):visible').click();
    await page.waitForSelector('button:has-text("Sign in / Create account"):visible', {
      timeout: 10000,
    });
  });

  // Responsive smoke check
  await page.setViewportSize({ width: 390, height: 844 });
  await step('mobile-viewport', async () => {
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await page.click('button[aria-label="Open navigation"]');
    await page.waitForTimeout(250);
  });

  assert.deepEqual(issues, [], `Web console issues:\n${issues.join('\n')}`);
  console.log('web E2E passed with 0 console issues');
  await browser.close();
})().catch((error) => {
  console.error('web E2E FAILED:', error.message);
  process.exit(1);
});

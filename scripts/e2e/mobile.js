const assert = require('node:assert/strict');
const { openPage, shot } = require('./lib');

const BASE = process.env.E2E_MOBILE_URL || 'http://localhost:3001';

(async () => {
  const { browser, page, issues } = await openPage(BASE);
  const step = async (label, fn) => {
    await fn();
    await shot(page, `mobile-${label}`);
    console.log(`mobile: ${label} OK`);
  };
  const tab = (href) => page.locator(`[role="tab"][href="${href}"]`).first();

  await step('home', async () => {
    await page.waitForSelector('text=FinChatAdvisor');
    await page.waitForSelector('text=API connected', { timeout: 10000 });
  });

  await step('chat', async () => {
    await tab('/Chat').click();
    await page.waitForSelector('text=FinBot');
    await page.locator('input, textarea').first().fill('How do I create a budget?');
    await page.getByRole('button', { name: 'Send message' }).click();
    await page.waitForSelector('text=50/30/20', { timeout: 20000 });
  });

  await step('dashboard-empty', async () => {
    await tab('/Dashboard').click();
    await page.waitForSelector('text=No Budget Yet', { timeout: 10000 });
  });

  await step('dashboard-sample', async () => {
    await page.getByRole('button', { name: 'Load sample data' }).click();
    await page.waitForSelector('text=Monthly Budget', { timeout: 15000 });
  });

  await step('dashboard-tabs', async () => {
    await page.getByRole('tab', { name: 'Budget' }).click();
    await page.waitForSelector('text=Budget active');
    await page.getByRole('tab', { name: 'Goals' }).click();
    await page.waitForSelector('text=Add a goal');
    await page.getByRole('tab', { name: 'Analytics' }).click();
    await page.waitForSelector('text=Health Snapshot');
  });

  await step('games', async () => {
    await tab('/Games').click();
    await page.waitForSelector('text=Budget Blitz');
    await page.waitForSelector('text=Quiz Quest');
  });

  await step('blitz-menu', async () => {
    await page.getByRole('button', { name: 'Budget Blitz' }).click();
    await page.waitForSelector('text=Play scenario', { timeout: 10000 });
  });

  await step('blitz-play', async () => {
    await page.getByRole('button', { name: 'Play scenario' }).first().click();
    await page.waitForSelector('text=Allocated 0.0% / 100%', { timeout: 10000 });
    for (let i = 0; i < 25; i += 1) {
      await page
        .getByRole('button', { name: /^Increase / })
        .nth(i % 7)
        .click();
    }
    await page.getByRole('button', { name: 'Submit allocation' }).click();
    await page.waitForSelector('text=Your Score', { timeout: 15000 });
    await page.waitForSelector('text=Breakdown');
  });

  await step('quiz', async () => {
    await page.getByRole('button', { name: 'Back to scenarios' }).click();
    await page.waitForSelector('text=Play scenario');
    await page.getByRole('link', { name: /Learning Games, back/ }).click();
    await page.getByRole('button', { name: 'Quiz Quest' }).click();
    await page.waitForSelector('text=Start quiz');
    await page.getByRole('button', { name: 'Start quiz' }).click();
    await page.waitForSelector('text=Question 1 of 5', { timeout: 10000 });
    for (let i = 0; i < 5; i += 1) {
      await page
        .getByRole('button')
        .filter({ hasText: /^[A-D]/ })
        .first()
        .click();
      await page.waitForTimeout(400);
    }
    await page.waitForSelector('text=correct', { timeout: 15000 });
    await page.waitForSelector('text=Review');
  });

  await step('news', async () => {
    await tab('/News').click();
    await page.waitForSelector('text=Market Snapshot', { timeout: 10000 });
    // Assert on stable test IDs rather than the data-source label: the label
    // flips between live and sample data depending on outbound network access.
    await page.waitForSelector('[data-testid="news-source-pill"]', { timeout: 10000 });
    await page.waitForSelector('[data-testid="news-article"]', { timeout: 10000 });
  });

  await step('auth', async () => {
    await tab('/Home').click();
    await page.getByRole('button', { name: 'Sign in / Create account' }).click();
    await page.waitForSelector('[data-testid="auth-dialog"]', { timeout: 10000 });
    await page.getByTestId('auth-tab-register').click();
    await page.getByTestId('auth-name').fill('Mobile Learner');
    await page.getByTestId('auth-email').fill(`mobile-e2e-${Date.now()}@example.com`);
    await page.getByTestId('auth-password').fill('StrongPass123!');
    await page.getByTestId('auth-submit').click();
    await page.waitForSelector('text=Signed in', { timeout: 10000 });
    await page.getByRole('button', { name: 'Sign out' }).click();
    await page.waitForSelector('text=Guest mode', { timeout: 10000 });
  });

  assert.deepEqual(issues, [], `Mobile console issues:\n${issues.join('\n')}`);
  console.log('mobile E2E passed with 0 console issues');
  await browser.close();
})().catch((error) => {
  console.error('mobile E2E FAILED:', error.message);
  process.exit(1);
});

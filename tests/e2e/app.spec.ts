import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const nav = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function expectNoAxeViolations(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }))).toEqual([]);
}

const browserErrors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  browserErrors.set(page, errors);
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('requestfailed', request => { if (request.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(request.url() + ' ' + request.failure()?.errorText); });
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url() + ' HTTP ' + response.status()); });
});
test.afterEach(async ({ page }) => { expect(browserErrors.get(page)).toEqual([]); });

test('all five destinations render, meet axe WCAG 2.1 A/AA checks and have evidence screenshots', async ({ page }, testInfo) => {
  const screenshot = (name: string) => page.screenshot({
    path: process.env.PG_EVIDENCE_DIR ? join(process.env.PG_EVIDENCE_DIR, 'parallaxgrid-' + name + '.png') : testInfo.outputPath(name + '.png'),
    fullPage: true, animations: 'disabled'
  });
  const pages = ['Overview', 'Workflows', 'Security', 'Operations', 'Pipelines'];
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  for (const name of pages) {
    await nav(page, name).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectNoAxeViolations(page);
    await screenshot(name.toLowerCase());
  }
  await nav(page, 'Security').click();
  await page.getByRole('button', { name: 'Test prohibited provider' }).click();
  await expectNoAxeViolations(page);
  await nav(page, 'Workflows').click();
  await page.locator('#workflow-select').selectOption('approval-review');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Approval required' })).toBeVisible();
  await expectNoAxeViolations(page);
  await page.getByRole('button', { name: 'Reject request' }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await screenshot('overview-mobile');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await nav(page, 'Workflows').click();
  await screenshot('workflows-mobile');
});

test('Journey 1: run secure example and inspect its completed Operations record', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Run example workflow/ }).click();
  await expect(page.locator('.execution-output')).toContainText('"state": "Completed"');
  await expect(page.locator('.execution-output')).toContainText('Simulation result:');
  await nav(page, 'Operations').click();
  await expect(page.locator('.execution-table tbody tr')).toHaveCount(1);
  await expect(page.locator('.execution-table tbody tr')).toContainText('Completed');
  await page.getByRole('button', { name: 'Details' }).click();
  await expect(page.getByRole('dialog')).toContainText('Completed');
});

test('Journey 2: create, edit, connect, save, reload and execute a workflow', async ({ page }) => {
  await page.goto('/');
  await nav(page, 'Workflows').click();
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await page.getByRole('button', { name: 'Fit workflow' }).click();
  await page.getByRole('button', { name: 'New workflow' }).click();
  await page.locator('.workflow-name-field input').fill('Recruiter review flow');
  await page.getByRole('button', { name: /Add node/ }).click();
  await expect(page.locator('.react-flow__node')).toHaveCount(3);
  await page.getByLabel('Display name').fill('Review summary');
  await page.getByLabel('Task note').fill('Summarize this workflow using the local simulator.');
  await page.getByRole('button', { name: 'Remove connection to Response' }).click();
  await expect(page.locator('.validation-box')).toContainText('one entry');
  await page.getByLabel('Connect to').selectOption('result');
  await page.getByRole('button', { name: 'Connect nodes' }).click();
  await expect(page.locator('.react-flow__edge')).toHaveCount(2);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Saved');
  await page.reload();
  await nav(page, 'Workflows').click();
  await page.getByRole('button', { name: /Recruiter review flow/ }).click();
  await expect(page.locator('.react-flow__node')).toHaveCount(3);
  await expect(page.locator('.react-flow__node:has-text("Review summary")')).toBeVisible();
  await page.getByRole('button', { name: 'Reload', exact: true }).click();
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.locator('.execution-output')).toContainText('"state": "Completed"');
  await expect(page.locator('.execution-output')).toContainText('Summarize this workflow using the local simulator.');
});

test('Journey 3: retries a simulated provider outage and uses policy-allowed fallback', async ({ page }) => {
  await page.goto('/');
  await nav(page, 'Workflows').click();
  await page.locator('#workflow-select').selectOption('resilient');
  await page.getByLabel('Simulate provider outage').check();
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.locator('.execution-output')).toContainText('"state": "Completed"', { timeout: 12_000 });
  await expect(page.locator('.execution-output')).toContainText('simulation-fallback');
  await expect(page.locator('.event-strip')).toContainText('Retry 1');
  await nav(page, 'Operations').click();
  await page.getByRole('button', { name: 'Details' }).click();
  await expect(page.getByRole('dialog')).toContainText('Fallback simulation → simulation-fallback');
});

test('Journey 4: blocks unknown providers and redacts a synthetic secret', async ({ page }) => {
  await page.goto('/');
  await nav(page, 'Security').click();
  await page.getByRole('button', { name: 'Test prohibited provider', exact: true }).first().click();
  await expect(page.locator('.decision-card')).toContainText('Request denied');
  await expect(page.locator('.decision-card')).toContainText('not allowlisted');
  await page.getByRole('button', { name: 'Insert synthetic secret' }).click();
  await page.getByRole('combobox', { name: 'Provider', exact: true }).selectOption('simulation');
  await page.getByRole('button', { name: 'Evaluate request' }).click();
  await expect(page.locator('.redaction-preview')).toContainText('[REDACTED]');
  await expect(page.locator('.decision-row').filter({ hasText: 'Sensitive input' })).toContainText('Pattern matched and redacted');
});

test('Journey 5: approve an approval-gated workflow and verify completion', async ({ page }) => {
  await page.goto('/');
  await nav(page, 'Workflows').click();
  await page.locator('#workflow-select').selectOption('approval-review');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Approval required' })).toBeVisible();
  await expect(page.locator('.execution-output')).toContainText('Starting local simulation');
  await page.keyboard.press('Enter');
  await expect(page.locator('.execution-output')).toContainText('"state": "Completed"');
});

test('Journey 6: rejection terminates an approval-gated workflow safely', async ({ page }) => {
  await page.goto('/');
  await nav(page, 'Workflows').click();
  await page.locator('#workflow-select').selectOption('approval-review');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Approval required' })).toBeVisible();
  await page.getByRole('button', { name: 'Reject request' }).click();
  await expect(page.locator('.execution-output')).toContainText('approval denied');
  await nav(page, 'Operations').click();
  await expect(page.locator('.execution-table tbody tr').first()).toContainText('Failed');
});

test('Journey 7: cancels an in-flight simulation and records a terminal state', async ({ page }) => {
  await page.goto('/');
  await nav(page, 'Workflows').click();
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('.execution-output')).toContainText('Execution cancelled safely.');
  await nav(page, 'Operations').click();
  await expect(page.locator('.execution-table tbody tr').first()).toContainText('Cancelled');
});

test('Journeys 8–9: imports and exports valid JSON, rejects malformed graphs, and remains usable', async ({ page }) => {
  await page.goto('/');
  await nav(page, 'Workflows').click();
  const valid = { id: 'imported-demo', name: 'Imported demo', nodes: [{ id: 'input', type: 'input', label: 'Request' }, { id: 'result', type: 'result', label: 'Answer' }], edges: [{ from: 'input', to: 'result' }] };
  const importer = page.getByLabel('Import workflow JSON');
  await importer.setInputFiles({ name: 'valid-workflow.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(valid)) });
  await expect(page.locator('.execution-output')).toContainText('Imported and validated');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.locator('.execution-output')).toContainText('"result"');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const download = await downloadPromise;
  const path = await download.path();
  expect(path).toBeTruthy();
  const exported = JSON.parse(await readFile(path!, 'utf8'));
  expect(exported.edges).toEqual(valid.edges);
  await importer.setInputFiles(path!);
  await expect(page.locator('.react-flow__edge')).toHaveCount(1);
  await importer.setInputFiles({ name: 'malformed.json', mimeType: 'application/json', buffer: Buffer.from('{"id":"broken","name":"Broken","nodes":[],"edges":[]}') });
  await expect(page.locator('.execution-output')).toContainText('Import rejected: Workflow must have 1–20 nodes');
  await expect(page.locator('.workflow-name-field input')).toHaveValue('Imported demo');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.locator('.execution-output')).toContainText('"state": "Completed"');
});

test('Journey 10: pipeline checks link to the real repository Actions workflow', async ({ page }) => {
  await page.goto('/');
  await nav(page, 'Pipelines').click();
  await expect(page.getByText('Gitleaks scans the repository for committed secrets.')).toBeVisible();
  await expect(page.getByText('Playwright browser suite')).toBeVisible();
  await expect(page.getByRole('link', { name: /Open run #/ })).toHaveAttribute('href', /github\.com\/gargparth2003\/parallaxgrid\/actions\/runs\/\d+/);
  await expect(page.getByRole('link', { name: /Open latest GitHub Actions/ })).toHaveAttribute('href', /github\.com\/gargparth2003\/parallaxgrid\/actions\/workflows\/ci\.yml/);
});

test('Journey 11: mobile navigation, workflow run and all page layouts have no horizontal overflow', async ({ page }) => {
  const widths = [1440, 1280, 1024, 768, 390, 360];
  const pages = ['Overview', 'Workflows', 'Security', 'Operations', 'Pipelines'];
  await page.goto('/');
  for (const width of widths) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 1000 });
    for (const name of pages) {
      if (width < 761) await page.getByRole('button', { name: 'Open navigation' }).click();
      await nav(page, name).click();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow, `${name} overflows at ${width}px`).toBe(false);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await expect(nav(page, 'Pipelines')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Open navigation' })).toBeFocused();
  await page.keyboard.press('Enter');
  await nav(page, 'Overview').click();
  await page.getByRole('button', { name: /Run example workflow/ }).click();
  await expect(page.locator('.execution-output')).toContainText('"state": "Completed"');
});

test('Journey 12: keyboard navigation reaches policy form and executes it', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab'); // brand link
  await page.keyboard.press('Tab'); // Overview
  await page.keyboard.press('Tab'); // Workflows
  await page.keyboard.press('Tab'); // Security
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Security policy' })).toBeVisible();
  for (let index = 0; index < 5; index++) await page.keyboard.press('Tab');
  await expect(page.getByRole('combobox', { name: 'Provider', exact: true })).toBeFocused();
  await page.keyboard.press('Tab'); // region
  await page.keyboard.press('Tab'); // request input
  await page.keyboard.type('A keyboard tested request');
  await page.keyboard.press('Tab'); // insert secret
  await page.keyboard.press('Tab'); // scenario
  await page.keyboard.press('Tab'); // prohibited provider test
  await page.keyboard.press('Tab'); // evaluate request
  await page.keyboard.press('Enter');
  await expect(page.locator('.decision-card')).toContainText('Request allowed');
});

test('the four original templates load their own input and finish in Chromium', async ({ page }) => {
  await page.goto('/');
  await nav(page, 'Workflows').click();
  for (const [id, input] of [
    ['secure-request', 'product launch'],
    ['multi-model', 'Compare two'],
    ['resilient', 'recovery steps'],
    ['cloud-review', 'audit.enabled']
  ]) {
    await page.locator('#workflow-select').selectOption(id);
    await expect(page.getByLabel('Simulation input')).toHaveValue(new RegExp(input));
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await expect(page.locator('.execution-output')).toContainText('"state": "Completed"');
  }
});

test('fault simulation rejects a non-allowlisted fallback and filters its run', async ({ page }) => {
  await page.goto('/');
  await nav(page, 'Operations').click();
  await page.getByLabel('Provider fault').selectOption('denied');
  await page.getByRole('button', { name: 'Run fault scenario' }).click();
  await expect(page.locator('.execution-output')).toContainText('Fallback denied by policy');
  await nav(page, 'Operations').click();
  await page.getByLabel('Search runs').fill('no match');
  await expect(page.getByText('No executions match these filters.')).toBeVisible();
  await page.getByLabel('Search runs').fill('resilient');
  await page.getByLabel('Status', { exact: true }).selectOption('Failed');
  await page.getByLabel('Workflow filter').selectOption('resilient');
  await page.getByRole('button', { name: 'Details' }).click();
  await expect(page.getByRole('dialog')).toContainText('Circuit breaker · open');
  await expect(page.getByRole('dialog')).toContainText('Fallback denied simulation');
  await expectNoAxeViolations(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Details' })).toBeFocused();
  await page.getByRole('button', { name: 'Clear history' }).click();
  await page.getByRole('button', { name: 'Confirm clear' }).click();
  await expect(page.getByText('No execution history')).toBeVisible();
});

test('duplicates and deletes a saved workflow, ignores obsolete history, and resets the demo', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('test-initialized')) {
      localStorage.setItem('pg-runs', JSON.stringify([{ runId: 'legacy', type: 'state' }]));
      localStorage.setItem('test-initialized', '1');
    }
  });
  await page.goto('/');
  await nav(page, 'Workflows').click();
  await page.getByRole('button', { name: 'Duplicate', exact: true }).click();
  await expect(page.getByLabel('Workflow name')).toHaveValue('Secure AI Request copy');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByText('More actions', { exact: true }).click();
  await page.getByRole('button', { name: 'Delete saved workflow' }).click();
  await page.getByRole('button', { name: 'Keep data' }).click();
  await page.getByRole('button', { name: 'Delete saved workflow' }).click();
  await page.getByRole('button', { name: 'Confirm delete' }).click();
  await expect(page.getByLabel('Workflow name')).toHaveValue('Secure AI Request');
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await page.getByRole('button', { name: 'Confirm reset' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Overview');
});

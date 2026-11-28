import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  testMatch: /.*\.spec\.js/,
  expect: { timeout: 30000 }, // 3D parts load after the page shows; slow laptops need more than 5 s
  use: { baseURL: 'http://localhost:4173/', viewport: { width: 1366, height: 860 } },
  webServer: { command: 'npm run build && npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173/', reuseExistingServer: true, timeout: 120000 },
});

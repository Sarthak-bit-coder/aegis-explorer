// The officer app's browser tests on their own port, so they never run against another checkout's server.
//   npx playwright test -c playwright.app.config.js
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests', testMatch: /(police|fleet|officer)\.spec\.js/, outputDir: 'test-results/app',
  use: { baseURL: 'http://localhost:4183/', viewport: { width: 1366, height: 860 } },
  webServer: { command: 'npm run build && npm run preview -- --port 4183 --strictPort', url: 'http://localhost:4183/', reuseExistingServer: false, timeout: 180000 },
});

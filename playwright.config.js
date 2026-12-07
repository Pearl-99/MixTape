const { defineConfig } = require('@playwright/test')
module.exports = defineConfig({
  testDir: './e2e',
  timeout: 60000,
  workers: 1,
  outputDir: '.local/browser-results',
  reporter: 'list',
  use: {
    baseURL: process.env.TEST_BASE_URL || 'http://localhost:5173',
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
    trace: 'off',
  },
})

import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  timeout: 45_000,
  use: {
    baseURL: 'http://localhost:4173',
    channel: process.env.PW_CHROMIUM ? undefined : 'chrome',
    timezoneId: 'Asia/Kolkata',
    locale: 'en-IN',
    trace: 'retain-on-failure',
  },
  workers: 3,
  projects: (['light', 'dark'] as const).flatMap((colorScheme) =>
    [
      { name: 'desktop', use: { viewport: { width: 1920, height: 1080 } } },
      ...[
        { width: 430, height: 932 },
        { width: 412, height: 915 },
        { width: 390, height: 844 },
      ].map((viewport) => ({
        name: 'phone-' + viewport.width,
        use: { viewport, hasTouch: true, isMobile: true },
      })),
      { name: 'laptop', use: { viewport: { width: 1366, height: 850 } } },
      { name: 'tablet', use: { viewport: { width: 820, height: 1080 }, hasTouch: true } },
      {
        name: 'phone',
        use: {
          viewport: { width: 320, height: 640 },
          hasTouch: true,
          isMobile: true,
          reducedMotion: 'reduce' as const,
        },
      },
    ].map(({ name, use }) => ({
      name: colorScheme === 'light' ? name : name + '-dark',
      use: { ...use, colorScheme },
    })),
  ),
  webServer: {
    reuseExistingServer: true,
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
  },
})

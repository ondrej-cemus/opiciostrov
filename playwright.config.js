import { defineConfig } from "@playwright/test";

// npm test          → všechny testy (hra přes vývojový server + oba produkční buildy)
// npm run test:hra  → jen herní testy
// npm run test:build→ jen kontrola produkčních buildů (web i offline soubor)
// Testy kreslí softwarově (SwiftShader). Výkonová čísla z nich NEJSOU měření skutečného GPU.
export default defineConfig({
  testDir: "tests",
  timeout: 240_000,
  expect: { timeout: 20_000 },
  workers: 1,
  reporter: [["list"]],
  outputDir: "test-results",
  use: {
    channel: "chrome",
    // Chybějící tlačítko má selhat rychle a srozumitelně, ne čekat do konce limitu testu.
    actionTimeout: 30_000,
    navigationTimeout: 60_000,
    viewport: { width: 800, height: 500 },
    launchOptions: {
      args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--allow-file-access-from-files", "--autoplay-policy=no-user-gesture-required"],
    },
  },
  projects: [
    { name: "hra", testDir: "tests/hra", use: { baseURL: "http://127.0.0.1:5199/" } },
    { name: "build", testDir: "tests/build", use: { baseURL: "http://127.0.0.1:5198/" } },
  ],
  webServer: [
    {
      command: "npx vite --host 127.0.0.1",
      env: { OPICE_TEST: "1" },
      url: "http://127.0.0.1:5199/",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: "npm run build && npm run build:single && npx vite preview --host 127.0.0.1",
      url: "http://127.0.0.1:5198/",
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
});

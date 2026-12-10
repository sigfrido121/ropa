import { chromium } from "playwright";

/**
 * Emulated-device screenshots of the built shell.
 *
 * Uses the Chrome already installed on the machine (`channel: "chrome"`), so no
 * browser download is needed. Safari-specific checks still require a real device.
 *
 *   bun run build && python3 -m http.server 4173 --directory dist
 *   bun scripts/shots.ts
 */
const url = process.env.URL ?? "http://127.0.0.1:4173/";
const outDir = process.env.OUT_DIR ?? "/tmp";

const DEVICES = [
  { name: "iphone", width: 390, height: 844, dsf: 3 },
  { name: "ipad", width: 834, height: 1194, dsf: 2 },
];

const browser = await chromium.launch({ channel: "chrome" });

for (const device of DEVICES) {
  const context = await browser.newContext({
    viewport: { width: device.width, height: device.height },
    deviceScaleFactor: device.dsf,
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
  });

  const page = await context.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);

  const metrics = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    layoutScrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }));

  await page.screenshot({ path: `${outDir}/ropa-${device.name}.png` });

  // Scroll the screen body so the translucent bar and the inline title appear.
  await page.mouse.move(device.width / 2, device.height / 2);
  await page.mouse.wheel(0, 320);
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${outDir}/ropa-${device.name}-scrolled.png` });

  console.log(device.name, JSON.stringify(metrics));
  await context.close();
}

// Tab switch: proves state changes without a reload and the grouped list renders.
const phone = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  colorScheme: "dark",
});
const page = await phone.newPage();
await page.goto(url, { waitUntil: "networkidle" });
await page.getByRole("button", { name: "Lugares" }).click();
await page.waitForTimeout(250);
await page.screenshot({ path: `${outDir}/ropa-iphone-places.png` });
await phone.close();

await browser.close();

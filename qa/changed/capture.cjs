const { chromium } = require('playwright');

(async () => {
  // Set env for Chromium in VM
  process.env.LD_LIBRARY_PATH = '/workspace/chats/ad09ed0f28c4313560fcc252/.chromedeps/root/usr/lib/x86_64-linux-gnu:/workspace/chats/ad09ed0f28c4313560fcc252/.chromedeps/root/lib/x86_64-linux-gnu';
  process.env.FONTCONFIG_FILE = '/workspace/chats/ad09ed0f28c4313560fcc252/.chromedeps/fonts/fonts.conf';

  const browser = await chromium.launch({ headless: true });
  const url = 'https://flowpoint-ai-34xv5f.freebuff.site';

  // Mobile context
  const mobCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1',
  });
  const mobPage = await mobCtx.newPage();

  // Desktop context
  const descCtx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  });
  const descPage = await descCtx.newPage();

  // Common: turn off smooth scroll, hide fixed/sticky for section shots
  await mobPage.addInitScript(() => {
    document.documentElement.style.scrollBehavior = 'auto';
  });
  await descPage.addInitScript(() => {
    document.documentElement.style.scrollBehavior = 'auto';
  });

  async function captureFirstScreen(page, label, outDir) {
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await page.screenshot({
      path: `${outDir}/${label}-first.jpg`,
      quality: 78,
    });
    console.log(`Captured first screen: ${label}`);
  }

  async function captureSection(page, sectionSelector, outDir, pageName) {
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);

    await page.evaluate((sel) => {
      const element = document.querySelector(sel);
      if (element) element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, sectionSelector);
    await page.waitForTimeout(500);

    const fullHeight = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return 0;
      return el.scrollHeight;
    }, sectionSelector);

    // Screenshot full section (will split later if needed)
    await page.screenshot({
      path: `${outDir}/${pageName}-full.jpg`,
      quality: 78,
    });

    console.log(`Captured section full: ${pageName} (height≈${fullHeight}px)`);
  }

  // HOME
  console.log('=== Capturing HOME ===');
  await captureFirstScreen(mobPage, 'home', 'qa/changed/home-mobile');
  await captureFirstScreen(descPage, 'home', 'qa/changed/home-desktop');
  await captureSection(mobPage, '.hero', 'qa/changed/home-mobile', 'home-hero');
  await captureSection(descPage, '.hero', 'qa/changed/home-desktop', 'home-hero');
  await captureSection(mobPage, '.video-section', 'qa/changed/home-mobile', 'home-video');
  await captureSection(descPage, '.video-section', 'qa/changed/home-desktop', 'home-video');
  await captureSection(mobPage, '.sign-off, .stamp-3d', 'qa/changed/home-mobile', 'home-3d');
  await captureSection(descPage, '.sign-off, .stamp-3d', 'qa/changed/home-desktop', 'home-3d');

  // PRODUCT
  console.log('=== Capturing PRODUCT ===');
  await captureFirstScreen(mobPage, 'product', 'qa/changed/product-mobile');
  await captureFirstScreen(descPage, 'product', 'qa/changed/product-desktop');
  await captureSection(mobPage, '.product-verb', 'qa/changed/product-mobile', 'product-verb');
  await captureSection(descPage, '.product-verb', 'qa/changed/product-desktop', 'product-verb');

  // PACKAGES
  console.log('=== Capturing PACKAGES ===');
  await captureFirstScreen(mobPage, 'packages', 'qa/changed/packages-mobile');
  await captureFirstScreen(descPage, 'packages', 'qa/changed/packages-desktop');
  await captureSection(mobPage, '.package-card', 'qa/changed/packages-mobile', 'packages-card');
  await captureSection(descPage, '.package-card', 'qa/changed/packages-desktop', 'packages-card');

  // TRUST
  console.log('=== Capturing TRUST ===');
  await captureFirstScreen(mobPage, 'trust', 'qa/changed/trust-mobile');
  await captureFirstScreen(descPage, 'trust', 'qa/changed/trust-desktop');
  await captureSection(mobPage, '.trust-strip', 'qa/changed/trust-mobile', 'trust-strip');
  await captureSection(descPage, '.trust-strip', 'qa/changed/trust-desktop', 'trust-strip');
  await captureSection(mobPage, '.trust-3d, .stamp-3d', 'qa/changed/trust-mobile', 'trust-3d');
  await captureSection(descPage, '.trust-3d, .stamp-3d', 'qa/changed/trust-desktop', 'trust-3d');

  await mobCtx.close();
  await descCtx.close();
  await browser.close();
  console.log('=== Done ===');
})();
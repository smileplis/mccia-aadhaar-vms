const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

async function run() {
  // Ensure output directories exist
  fs.mkdirSync('/home/jules/verification/screenshots', { recursive: true });
  fs.mkdirSync('/home/jules/verification/videos', { recursive: true });

  const browser = await chromium.launch();
  const context = await browser.newContext({
    recordVideo: {
      dir: '/home/jules/verification/videos',
    }
  });
  const page = await context.newPage();

  page.on('console', msg => console.log('Browser console:', msg.text()));
  page.on('pageerror', err => console.log('Browser error:', err));

  // Catch unhandled dialogs (like alerts) which would prove XSS exists
  let alertFired = false;
  page.on('dialog', async dialog => {
    console.log(`Dialog triggered: ${dialog.message()}`);
    alertFired = true;
    await dialog.dismiss();
  });

  console.log('Navigating to http://localhost:3000');
  await page.goto('http://localhost:3000');

  // Wait for the page to be fully loaded
  await page.waitForLoadState('networkidle');

  console.log('Triggering showSuccess with XSS payload in photo...');
  await page.evaluate(() => {
    // Call the showSuccess function directly with an XSS payload
    window.showSuccess({
      name: 'Test Security',
      company: 'Defense Inc',
      mobile: '1234567890',
      photo: '"><img src=x onerror=alert("XSS")>'
    });
  });

  await page.waitForTimeout(2000); // Give time for rendering and potential alert

  if (alertFired) {
    console.error('FAILED: XSS payload executed!');
  } else {
    console.log('SUCCESS: XSS payload did not execute (safe DOM manipulation used).');
  }

  // Take a screenshot of the success view
  const screenshotPath = '/home/jules/verification/screenshots/verification.png';
  await page.screenshot({ path: screenshotPath });

  // Get the video path
  const videoPath = await page.video().path();
  console.log(`Video saved to: ${videoPath}`);

  await context.close();
  await browser.close();
  console.log('Verification script completed.');
}

run().catch(console.error);

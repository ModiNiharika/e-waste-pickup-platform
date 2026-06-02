const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));
  
  await page.goto('http://localhost:8000/schedule.html');
  // wait for it
  await page.waitForTimeout(1000);
  
  await page.fill('#fullName', 'Test Name');
  await page.fill('#phone', '9876543210');
  await page.fill('#addr-flat', 'Flat 1');
  await page.fill('#addr-area', 'Area 1');
  await page.fill('#addr-city', 'Vizag');
  await page.fill('#addr-pincode', '530001');
  
  await page.click('#submit-btn');
  await page.waitForSelector('#review-confirm-btn', { state: 'visible' });
  await page.click('#review-confirm-btn');
  
  await page.waitForTimeout(1000);
  const successVisible = await page.isVisible('#success-overlay');
  const formVisible = await page.isVisible('#pickup-form');
  
  console.log('Success Overlay Visible (1s):', successVisible);
  console.log('Form Visible (1s):', formVisible);
  
  await page.waitForTimeout(3000);
  const successVisible3s = await page.isVisible('#success-overlay');
  const formVisible3s = await page.isVisible('#pickup-form');
  
  console.log('Success Overlay Visible (4s):', successVisible3s);
  console.log('Form Visible (4s):', formVisible3s);
  
  if (errors.length > 0) {
      console.log('Errors:', errors);
  }
  await browser.close();
})();

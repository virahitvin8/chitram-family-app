const puppeteer = require('puppeteer');
(async () => {
  const browser = await puppeteer.launch({ args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1024, height: 1024, deviceScaleFactor: 2 });
  await page.goto('file://' + __dirname + '/render-logo.html');
  const el = await page.$('.logo');
  await el.screenshot({ path: 'app-icon.png', omitBackground: true });
  await browser.close();
  console.log('Icon rendered!');
})();

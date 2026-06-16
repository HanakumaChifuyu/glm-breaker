import { chromium } from "playwright";

const browser = await chromium.launch({ headless: false });

const page = await browser.newContext().then((ctx) => ctx.newPage());
await page.goto("https://open.bigmodel.cn/glm-coding");
console.log(await page.title());
await page.pause();
await browser.close();

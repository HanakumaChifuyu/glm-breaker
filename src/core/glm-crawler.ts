import { chromium, type Browser, type Page } from "playwright";

import {
  clickInOrder,
  parseInstruction,
  recognizeText,
  toAbsoluteCoords,
} from "./automation.js";

const GLM_URL = "https://open.bigmodel.cn/glm-coding";

export interface GLMPageOptions {
  /** CDP endpoint of a running browser, defaults to local dev instance. */
  cdpEndpoint: string;
  /** Path to the Playwright storage-state JSON file for auth cookies. */
  storageStatePath: string;
  /** Path to the helper.js bypass script injected via addInitScript. */
  helperScriptPath: string;
}

/**
 * Create a Playwright page pre-configured for the GLM subscription flow:
 * connect to a browser, restore auth state, inject the anti-limit bypass
 * script, and navigate to the GLM coding page.
 *
 * @returns The browser instance and the ready page.
 */
export async function createGLMPage(opts: GLMPageOptions): Promise<{
  browser: Browser;
  page: Page;
}> {
  const browser = await chromium.connectOverCDP(opts.cdpEndpoint);
  const context = await browser.newContext({
    storageState: opts.storageStatePath,
  });
  context.addInitScript({ path: opts.helperScriptPath });

  const page = await context.newPage();
  await page.goto(GLM_URL, { waitUntil: "domcontentloaded" });

  return { browser, page };
}

/**
 * Orchestrate the full captcha-solving flow on the GLM subscription page:
 * intercept the prehandle & captcha-image requests, run OCR, map coordinates
 * to page pixels, parse the click instruction, and click characters in order.
 */
export async function solveCaptcha(page: Page): Promise<void> {
  const [response, img] = await Promise.all([
    page.waitForResponse(
      (res) =>
        res.url().includes("cap_union_prehandle") &&
        res.request().method() === "GET",
      { timeout: 10000 },
    ),
    page.waitForResponse((res) =>
      res.url().includes("cap_union_new_getcapbysig"),
    ),
    page.getByRole("button", { name: "特惠订阅" }).nth(1).click(),
  ]);

  const chars = await recognizeText(Buffer.from(await img.body()));
  console.log("OCR result:", JSON.stringify(chars, null, 2));

  const captchaLocator = page.locator(".tencent-captcha-dy__verify-bg-img");
  await captchaLocator.waitFor({ state: "visible" });
  const captchaBox = await captchaLocator.boundingBox();
  if (!captchaBox) throw new Error("captcha bounding box not found");

  const absoluteChars = toAbsoluteCoords(chars, captchaBox);
  console.log("Absolute coords:", JSON.stringify(absoluteChars, null, 2));

  const rawBody = await response.text();
  const targetChars = parseInstruction(rawBody);
  console.log("Target chars:", targetChars);

  await clickInOrder(page, targetChars, absoluteChars);
}

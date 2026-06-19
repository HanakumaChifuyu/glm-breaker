import { chromium, type Page } from "playwright";

import repl from "node:repl";
import path from "path";
import { fileURLToPath } from "url";
import { recognizeText } from "./ocr.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const browser = await chromium.connectOverCDP("http://localhost:9222");
// const browser = await chromium.connectOverCDP("ws://127.0.0.1:9222");
const context = await browser.newContext({
  storageState: path.join(__dirname, "auth.json"),
});

// 添加一个脚本用来绕过抢票的限制
const scriptPath = path.join(__dirname, "helper.js");
context.addInitScript({ path: scriptPath });

const page = await context.newPage();
const replServer = repl.start({
  prompt: "CDPconsole > ",
});
context.storageState({ path: path.join(__dirname, "auth.json") });
replServer.context.page = page;
replServer.context.context = context;
replServer.context.recognizeText = recognizeText;

page.goto("https://open.bigmodel.cn/glm-coding", {
  waitUntil: "domcontentloaded",
});

page.getByRole("button", { name: "即刻订阅 " }).click();

// 设置监听器抓取需要识别的文字内容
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
replServer.context.response = response;
// 点击购买按钮，弹出验证码

const chars = await recognizeText(await img.body());
console.log("OCR result:", JSON.stringify(chars, null, 2));

// 获取条形码元素位置及坐标
const captchaLocator = page.locator(".tencent-captcha-dy__verify-bg-img");
await captchaLocator.waitFor({ state: "visible" });
const captchaBox = await captchaLocator.boundingBox();

type CharWithCenter = [string, [number, number]];
type BoundingBox = { x: number; y: number; width: number; height: number };

function toAbsoluteCoords(
  chars: CharWithCenter[],
  box: BoundingBox,
): CharWithCenter[] {
  return chars.map(([char, [rx, ry]]) => [
    char,
    [box.x + rx * box.width, box.y + ry * box.height],
  ]);
}

const absoluteChars = toAbsoluteCoords(chars, captchaBox!);
console.log("Absolute coords:", JSON.stringify(absoluteChars, null, 2));

function parseInstruction(raw: string): string[] {
  const match = raw.match(/"instruction"\s*:\s*"([^"]+)"/);
  if (!match) return [];
  const instruction = match[1]; // e.g. "请依次点击：撑 惩 尺 "
  const chars = instruction!.split(/[：:]/)[1];
  return chars!.trim().split(/\s+/);
}

async function clickInOrder(
  page: Page,
  order: string[],
  coords: CharWithCenter[],
) {
  const coordMap = new Map(coords);
  for (const ch of order) {
    const pos = coordMap.get(ch);
    if (!pos) {
      console.warn(`char "${ch}" not found in coords, skipping`);
      continue;
    }
    const [x, y] = pos;
    console.log(`clicking "${ch}" at (${x.toFixed(1)}, ${y.toFixed(1)})`);
    await page.mouse.click(x, y);
    await page.waitForTimeout(300);
  }
}

// example: parse the prehandle response body
const rawBody = await response.text();
const targetChars = parseInstruction(rawBody);
console.log("Target chars:", targetChars);

await clickInOrder(page, targetChars, absoluteChars);

replServer.on("exit", async () => {
  await browser.close();
  process.exit();
});

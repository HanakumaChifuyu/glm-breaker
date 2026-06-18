import { chromium } from "playwright";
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
page.getByRole("button", { name: "特惠订阅" }).nth(1).click();

const captchaElement = page.locator(".tencent-captcha-dy__verify-bg-img");
captchaElement.waitFor({ state: "visible" });
await captchaElement.screenshot({
  path: path.join(__dirname, "current_captcha.png"),
});

await recognizeText(path.join(__dirname, "current_captcha.png").toString());

replServer.on("exit", async () => {
  await browser.close();
  process.exit();
});

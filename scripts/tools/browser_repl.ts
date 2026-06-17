import { chromium } from "playwright";
import repl from "node:repl";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const browser = await chromium.connectOverCDP("http://localhost:9222");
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

context.storageState();
replServer.context.page = page;
replServer.context.context = context;

page.goto("https://open.bigmodel.cn/glm-coding");
const button = page.getByRole("button", { name: "即刻订阅 " });
button.click();

replServer.on("exit", async () => {
  await browser.close();
  process.exit();
});

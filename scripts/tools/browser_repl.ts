import repl from "node:repl";
import path from "path";
import { fileURLToPath } from "url";
import { createGLMPage, solveCaptcha } from "../../src/core/glm-crawler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { browser, page } = await createGLMPage({
  cdpEndpoint: "http://localhost:9222",
  storageStatePath: path.join(__dirname, "auth.json"),
  helperScriptPath: path.join(__dirname, "helper.js"),
});

const replServer = repl.start({ prompt: "CDPconsole > " });
replServer.context.page = page;
replServer.context.context = page.context();

// Persist auth state on exit
const authPath = path.join(__dirname, "auth.json");
replServer.on("exit", async () => {
  await page.context().storageState({ path: authPath });
  await browser.close();
  process.exit();
});

await solveCaptcha(page);

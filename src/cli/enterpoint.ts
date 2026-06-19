import { Command } from "commander";
import { saveAuthState } from "../core/glm-crawler.js";

const program = new Command();

program
  .name("glm-breaker")
  .description("GLM subscription automation toolkit")
  .version("1.0.0");

program
  .command("save-auth")
  .description("Save auth credentials by logging into GLM manually in the browser")
  .requiredOption("--path <path>", "File path for the storage-state JSON")
  .requiredOption(
    "--cdp-endpoint <url>",
    "CDP endpoint of a running browser (e.g. http://localhost:9222)",
  )
  .action(async (options) => {
    try {
      await saveAuthState(options.path, options.cdpEndpoint);
      process.exit(0);
    } catch (err) {
      console.error("Failed to save auth state:", err);
      process.exit(1);
    }
  });

program.parse();

import { Command } from "commander";
import { requireConfig, setConfigValue, showConfig } from "./config.js";
import { ApiClient } from "./client.js";
import { runSummary } from "./summary.js";
import { runProgress } from "./progress.js";
import { runAccountsList, runAccountUsage } from "./account.js";

const program = new Command();

program
  .name("sausage")
  .description("CLI tool for sub2api admin — query subscription progress, usage & account stats")
  .version("0.1.0")
  .option("--url <url>", "sub2api base URL (overrides config)")
  .option("--key <key>", "admin API key (overrides config)");

// --- config ---
const configCmd = program.command("config").description("Manage configuration");

configCmd
  .command("set <key> <value>")
  .description("Set a config value (baseUrl, adminKey)")
  .action((key: string, value: string) => {
    if (key !== "baseUrl" && key !== "adminKey") {
      console.error(`Unknown config key: ${key}. Valid keys: baseUrl, adminKey`);
      process.exit(1);
    }
    setConfigValue(key, value);
  });

configCmd
  .command("show")
  .description("Show current configuration")
  .action(() => {
    showConfig();
  });

// --- summary ---
program
  .command("summary")
  .description("Show subscriptions summary (overview of all subscriptions)")
  .action(async () => {
    const opts = program.opts();
    const config = requireConfig({ baseUrl: opts.url, adminKey: opts.key });
    const client = new ApiClient(config);
    try {
      await runSummary(client);
    } catch (e: any) {
      console.error(`Error: ${e.message}`);
      process.exit(1);
    }
  });

// --- progress ---
program
  .command("progress [subscription-id]")
  .description("Show subscription usage progress (omit ID to show all active)")
  .action(async (subscriptionId?: string) => {
    const opts = program.opts();
    const config = requireConfig({ baseUrl: opts.url, adminKey: opts.key });
    const client = new ApiClient(config);
    try {
      await runProgress(client, subscriptionId);
    } catch (e: any) {
      console.error(`Error: ${e.message}`);
      process.exit(1);
    }
  });

// --- accounts ---
const accountsCmd = program
  .command("accounts")
  .description("List all accounts");

accountsCmd
  .option("--platform <platform>", "Filter by platform")
  .option("--status <status>", "Filter by status")
  .option("--search <search>", "Search by name")
  .action(async (opts: { platform?: string; status?: string; search?: string }) => {
    const globalOpts = program.opts();
    const config = requireConfig({ baseUrl: globalOpts.url, adminKey: globalOpts.key });
    const client = new ApiClient(config);
    const filters: Record<string, string> = {};
    if (opts.platform) filters.platform = opts.platform;
    if (opts.status) filters.status = opts.status;
    if (opts.search) filters.search = opts.search;
    try {
      await runAccountsList(client, Object.keys(filters).length > 0 ? filters : undefined);
    } catch (e: any) {
      console.error(`Error: ${e.message}`);
      process.exit(1);
    }
  });

// --- account ---
program
  .command("account <id>")
  .description("Show usage details for a specific account")
  .option("--source <source>", "Usage source: active (default) or passive")
  .action(async (id: string, opts: { source?: string }) => {
    const globalOpts = program.opts();
    const config = requireConfig({ baseUrl: globalOpts.url, adminKey: globalOpts.key });
    const client = new ApiClient(config);
    let source: "active" | "passive" | undefined;
    if (opts.source) {
      if (opts.source !== "active" && opts.source !== "passive") {
        console.error(`Invalid --source: ${opts.source}. Valid values: active, passive`);
        process.exit(1);
      }
      source = opts.source;
    }
    try {
      await runAccountUsage(client, id, source);
    } catch (e: any) {
      console.error(`Error: ${e.message}`);
      process.exit(1);
    }
  });

program.parse();

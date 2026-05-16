import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import pc from "picocolors";

const CONFIG_DIR = join(homedir(), ".sausage");
const CONFIG_FILE = join(CONFIG_DIR, "config.json");

export interface Config {
  baseUrl: string;
  adminKey: string;
}

export function getConfig(overrides?: Partial<Config>): Config {
  let fileConfig: Partial<Config> = {};
  if (existsSync(CONFIG_FILE)) {
    try {
      fileConfig = JSON.parse(readFileSync(CONFIG_FILE, "utf-8"));
    } catch {
      // ignore parse errors
    }
  }

  const baseUrl =
    overrides?.baseUrl ||
    process.env.SUB2API_BASE_URL ||
    fileConfig.baseUrl ||
    "";

  const adminKey =
    overrides?.adminKey ||
    process.env.SUB2API_ADMIN_KEY ||
    fileConfig.adminKey ||
    "";

  return { baseUrl, adminKey };
}

export function requireConfig(overrides?: Partial<Config>): Config {
  const config = getConfig(overrides);
  const missing: string[] = [];
  if (!config.baseUrl) missing.push("baseUrl");
  if (!config.adminKey) missing.push("adminKey");

  if (missing.length > 0) {
    console.error(
      pc.red(`Missing configuration: ${missing.join(", ")}`) +
        "\n\n" +
        pc.yellow("Run one of:") +
        "\n" +
        pc.dim("  sausage config set baseUrl <url>") +
        "\n" +
        pc.dim("  sausage config set adminKey <key>") +
        "\n\n" +
        pc.dim("Or set environment variables: SUB2API_BASE_URL, SUB2API_ADMIN_KEY")
    );
    process.exit(1);
  }

  return config;
}

export function setConfigValue(key: string, value: string): void {
  if (!existsSync(CONFIG_DIR)) {
    mkdirSync(CONFIG_DIR, { recursive: true });
  }

  let config: Record<string, string> = {};
  if (existsSync(CONFIG_FILE)) {
    try {
      config = JSON.parse(readFileSync(CONFIG_FILE, "utf-8"));
    } catch {
      // start fresh
    }
  }

  config[key] = value;
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2) + "\n");
  console.log(pc.green(`Set ${key} = ${maskSecret(key, value)}`));
}

export function showConfig(): void {
  const config = getConfig();

  if (!config.baseUrl && !config.adminKey) {
    console.log(pc.yellow("No configuration found."));
    console.log(pc.dim(`Config file: ${CONFIG_FILE}`));
    return;
  }

  console.log(pc.bold("Current configuration:"));
  if (config.baseUrl) console.log(`  baseUrl:  ${config.baseUrl}`);
  else console.log(`  baseUrl:  ${pc.dim("(not set)")}`);
  if (config.adminKey) console.log(`  adminKey: ${maskSecret("adminKey", config.adminKey)}`);
  else console.log(`  adminKey: ${pc.dim("(not set)")}`);
  console.log(pc.dim(`\nConfig file: ${CONFIG_FILE}`));
}

function maskSecret(key: string, value: string): string {
  if (key.toLowerCase().includes("key") || key.toLowerCase().includes("secret")) {
    if (value.length <= 8) return "****";
    return value.slice(0, 4) + "****" + value.slice(-4);
  }
  return value;
}

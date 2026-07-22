import { ApiClient, type AdminAccount, type AccountUsageInfo, type UsageProgress } from "./client.js";
import { newTable, printHeader, colorPercent, progressBar, formatReset, formatTime, truncate } from "./render.js";
import pc from "picocolors";

export async function runAccountsList(client: ApiClient, filters?: Record<string, string>): Promise<void> {
  printHeader("Accounts");

  const { items: accounts } = await client.listAllAccounts(filters);
  if (accounts.length === 0) {
    console.log(pc.yellow("No accounts found."));
    return;
  }

  console.log(pc.dim(`  Total: ${accounts.length} accounts\n`));

  const table = newTable([
    "ID", "Name", "Platform", "Type", "Status", "Sched", "RPM", "Last Used", "Groups"
  ]);

  for (const a of accounts) {
    const statusIcon =
      a.status === "active" ? pc.green("●") :
      a.status === "error" ? pc.red("●") :
      pc.yellow("●");

    const schedulable = a.schedulable ? pc.green("✓") : pc.dim("✗");
    const rpm = a.current_rpm != null ? String(a.current_rpm) : pc.dim("-");
    const lastUsed = a.last_used_at ? pc.dim(formatTime(a.last_used_at)) : pc.dim("-");
    const groupNames = (a.groups || []).map((g) => g.name).join(", ") || pc.dim("-");

    table.push([
      String(a.id),
      truncate(a.name, 20),
      a.platform,
      a.type,
      `${statusIcon} ${a.status}`,
      schedulable,
      rpm,
      lastUsed,
      truncate(groupNames, 24),
    ]);
  }

  console.log(table.toString());
}

export async function runAccountUsage(client: ApiClient, accountId: string, source?: "active" | "passive"): Promise<void> {
  const id = Number(accountId);
  if (isNaN(id)) {
    console.error(pc.red(`Invalid account ID: ${accountId}`));
    process.exit(1);
  }

  // Get account info first
  const { items: accounts } = await client.listAllAccounts();
  const account = accounts.find((a) => a.id === id);
  if (!account) {
    console.error(pc.red(`Account #${id} not found.`));
    process.exit(1);
  }

  printHeader(`Account #${id} — ${account.name}`);

  // Account overview
  console.log(
    pc.dim("  Platform: ") + pc.white(account.platform) +
    pc.dim("  Type: ") + pc.white(account.type) +
    pc.dim("  Status: ") + (account.status === "active" ? pc.green(account.status) : pc.red(account.status))
  );
  if (account.current_window_cost != null) {
    console.log(pc.dim("  Window Cost: ") + pc.white(`$${account.current_window_cost.toFixed(2)}`));
  }
  if (account.error_message) {
    console.log(pc.red(`  Error: ${account.error_message}`));
  }

  // Resolve usage source: explicit --source wins; otherwise setup-token
  // accounts default to passive since active mode can't fetch their 7d
  // windows (setup-token has no profile scope, estimateSetupTokenUsage
  // only builds the five_hour window).
  const effectiveSource = source ?? (account.type === "setup-token" ? "passive" : "active");

  // Get usage
  let usage: AccountUsageInfo;
  try {
    usage = await client.getAccountUsage(id, effectiveSource);
  } catch (e: any) {
    console.log(pc.yellow(`\n  Usage data unavailable: ${e.message}`));
    return;
  }

  const sourceSuffix = usage.source ? ` (source: ${usage.source})` : "";
  console.log(pc.dim(`  Updated: ${formatTime(usage.updated_at)}${sourceSuffix}`));

  if (usage.subscription_tier) {
    console.log(pc.dim("  Tier: ") + pc.bold(usage.subscription_tier) + (usage.subscription_tier_raw ? pc.dim(` (${usage.subscription_tier_raw})`) : ""));
  }

  if (usage.is_forbidden) {
    console.log(pc.red("  ⚠ Account is FORBIDDEN"));
  }

  // Time-window usage table
  console.log();
  const windowEntries: [string, UsageProgress][] = [];
  if (usage.five_hour) windowEntries.push(["5 Hour", usage.five_hour]);
  if (usage.seven_day) windowEntries.push(["7 Day", usage.seven_day]);
  if (usage.seven_day_sonnet) windowEntries.push(["7 Day Sonnet", usage.seven_day_sonnet]);
  if (usage.seven_day_fable) windowEntries.push(["7 Day Fable", usage.seven_day_fable]);

  if (windowEntries.length > 0) {
    const table = newTable(["Window", "Requests", "Usage", "Resets In"]);
    for (const [label, w] of windowEntries) {
      const reqInfo = w.used_requests != null && w.limit_requests != null
        ? `${w.used_requests}/${w.limit_requests}`
        : pc.dim("-");
      table.push([
        pc.bold(label),
        reqInfo,
        progressBar(w.utilization) + " " + colorPercent(w.utilization),
        pc.dim(formatReset(w.remaining_seconds)),
      ]);
    }
    console.log(table.toString());
  }

  // Gemini windows
  const geminiEntries: [string, UsageProgress][] = [];
  if (usage.gemini_shared_daily) geminiEntries.push(["Shared Daily", usage.gemini_shared_daily]);
  if (usage.gemini_pro_daily) geminiEntries.push(["Pro Daily", usage.gemini_pro_daily]);
  if (usage.gemini_flash_daily) geminiEntries.push(["Flash Daily", usage.gemini_flash_daily]);

  if (geminiEntries.length > 0) {
    console.log(pc.bold("\n  Gemini Windows:"));
    const table = newTable(["Window", "Requests", "Usage", "Resets In"]);
    for (const [label, w] of geminiEntries) {
      const reqInfo = w.used_requests != null && w.limit_requests != null
        ? `${w.used_requests}/${w.limit_requests}`
        : pc.dim("-");
      table.push([
        pc.bold(label),
        reqInfo,
        progressBar(w.utilization) + " " + colorPercent(w.utilization),
        pc.dim(formatReset(w.remaining_seconds)),
      ]);
    }
    console.log(table.toString());
  }

  // Antigravity quota
  if (usage.antigravity_quota && Object.keys(usage.antigravity_quota).length > 0) {
    console.log(pc.bold("\n  Antigravity Quota:"));
    const table = newTable(["Model", "Usage", "Reset At"]);
    for (const [model, q] of Object.entries(usage.antigravity_quota)) {
      table.push([
        truncate(model, 30),
        progressBar(q.utilization) + " " + colorPercent(q.utilization),
        pc.dim(formatTime(q.reset_time)),
      ]);
    }
    console.log(table.toString());
  }

  console.log();
}

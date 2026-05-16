import { ApiClient, type AdminSubscription } from "./client.js";
import { newTable, printHeader, colorUsd, colorPercent, progressBar, formatTime, truncate } from "./render.js";
import pc from "picocolors";

export async function runSummary(client: ApiClient): Promise<void> {
  printHeader("Subscriptions Summary");

  const { items: subs } = await client.listAllSubscriptions();
  const active = subs.filter((s) => s.status === "active");

  if (subs.length === 0) {
    console.log(pc.yellow("No subscriptions found."));
    return;
  }

  // Overview line
  const totalDaily = active.reduce((s, x) => s + (x.daily_usage_usd ?? 0), 0);
  const totalWeekly = active.reduce((s, x) => s + (x.weekly_usage_usd ?? 0), 0);
  const totalMonthly = active.reduce((s, x) => s + (x.monthly_usage_usd ?? 0), 0);
  console.log(
    pc.bold(`  Total: ${subs.length}`) + pc.dim(" subscriptions, ") +
    pc.bold(`${active.length}`) + pc.dim(" active")
  );
  console.log(
    pc.dim("  Daily: ") + pc.white(`$${totalDaily.toFixed(2)}`) +
    pc.dim("  Weekly: ") + pc.white(`$${totalWeekly.toFixed(2)}`) +
    pc.dim("  Monthly: ") + pc.white(`$${totalMonthly.toFixed(2)}`) +
    "\n"
  );

  const table = newTable([
    "ID", "Group", "User", "Status",
    "Daily", "Weekly", "Monthly",
    "Expires"
  ]);

  for (const s of subs) {
    const group = (s as AdminSubscription & { group?: { name?: string } | null }).group;
    const user = (s as AdminSubscription & { user?: { email?: string; username?: string } | null }).user;
    const groupName = group?.name || `#${s.group_id}`;
    const userName = user?.email || user?.username || `#${s.user_id}`;

    const statusColor = s.status === "active" ? pc.green : s.status === "expired" ? pc.red : pc.yellow;

    table.push([
      String(s.id),
      truncate(groupName, 16),
      truncate(userName, 20),
      statusColor(s.status),
      s.daily_usage_usd != null ? `$${s.daily_usage_usd.toFixed(2)}` : pc.dim("-"),
      s.weekly_usage_usd != null ? `$${s.weekly_usage_usd.toFixed(2)}` : pc.dim("-"),
      s.monthly_usage_usd != null ? `$${s.monthly_usage_usd.toFixed(2)}` : pc.dim("-"),
      formatTime(s.expires_at),
    ]);
  }

  console.log(table.toString());
}

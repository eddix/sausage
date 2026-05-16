import { ApiClient, type SubscriptionProgressInfo } from "./client.js";
import { newTable, printHeader, colorPercent, progressBar, formatReset, formatTime } from "./render.js";
import pc from "picocolors";

export async function runProgress(client: ApiClient, subscriptionId?: string): Promise<void> {
  if (subscriptionId) {
    await showSingle(client, Number(subscriptionId));
  } else {
    await showAll(client);
  }
}

async function showAll(client: ApiClient): Promise<void> {
  printHeader("Subscriptions Progress");

  const { items: subs } = await client.listAllSubscriptions({ status: "active" });
  if (subs.length === 0) {
    console.log(pc.yellow("No active subscriptions."));
    return;
  }

  for (const sub of subs) {
    try {
      const info = await client.getSubscriptionProgress(sub.id);
      renderProgressCard(info);
    } catch (e: any) {
      const group = sub.group?.name || `#${sub.group_id}`;
      console.log(pc.red(`  ✗ #${sub.id} (${group}): ${e.message}`));
    }
  }
}

async function showSingle(client: ApiClient, id: number): Promise<void> {
  printHeader(`Subscription #${id} Progress`);

  const info = await client.getSubscriptionProgress(id);
  renderProgressCard(info, true);
}

function renderProgressCard(info: SubscriptionProgressInfo, verbose = false): void {
  const { subscription: sub, progress: p } = info;
  const groupName = (sub as any).group?.name || p.group_name || `#${sub.group_id}`;

  console.log(
    pc.bold(`  #${sub.id}`) + pc.dim(" │ ") +
    pc.cyan(groupName) + pc.dim(" │ ") +
    pc.dim(`expires in ${p.expires_in_days}d`)
  );

  const table = newTable(["Window", "Used", "Limit", "Remaining", "Usage", "Resets In"]);

  for (const [label, w] of [
    ["Daily", p.daily],
    ["Weekly", p.weekly],
    ["Monthly", p.monthly],
  ] as [string, typeof p.daily][]) {
    if (!w) continue;
    table.push([
      pc.bold(label),
      `$${w.used_usd.toFixed(2)}`,
      `$${w.limit_usd.toFixed(2)}`,
      `$${w.remaining_usd.toFixed(2)}`,
      progressBar(w.percentage) + " " + colorPercent(w.percentage),
      pc.dim(formatReset(w.resets_in_seconds)),
    ]);
  }

  console.log(table.toString());

  if (verbose) {
    console.log(
      pc.dim(`  Window Start: D ${formatTime(sub.daily_window_start)} / W ${formatTime(sub.weekly_window_start)} / M ${formatTime(sub.monthly_window_start)}`)
    );
    console.log(
      pc.dim(`  Expires: ${formatTime(sub.expires_at)}`) +
      pc.dim(`  Updated: ${formatTime(sub.updated_at)}`)
    );
  }
  console.log();
}

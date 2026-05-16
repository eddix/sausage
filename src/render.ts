import Table from "cli-table3";
import pc from "picocolors";

export function colorPercent(pct: number): string {
  const s = pct.toFixed(1) + "%";
  if (pct >= 90) return pc.red(s);
  if (pct >= 70) return pc.yellow(s);
  return pc.green(s);
}

export function colorUsd(used: number, limit: number): string {
  const pct = limit > 0 ? (used / limit) * 100 : 0;
  const s = "$" + used.toFixed(2);
  if (pct >= 90) return pc.red(s);
  if (pct >= 70) return pc.yellow(s);
  return s;
}

export function progressBar(pct: number, width = 20): string {
  const filled = Math.round((pct / 100) * width);
  const empty = width - filled;
  const color = pct >= 90 ? pc.red : pct >= 70 ? pc.yellow : pc.green;
  return color("█".repeat(filled)) + pc.dim("░".repeat(empty));
}

export function formatReset(seconds: number): string {
  if (seconds <= 0) return "now";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 24) {
    const d = Math.floor(h / 24);
    const rh = h % 24;
    return `${d}d ${rh}h`;
  }
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function formatTime(iso?: string | null): string {
  if (!iso) return pc.dim("-");
  try {
    const d = new Date(iso);
    return d.toLocaleString("zh-CN", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function formatShortTime(iso?: string | null): string {
  if (!iso) return pc.dim("-");
  try {
    const d = new Date(iso);
    return d.toLocaleString("zh-CN", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return s.slice(0, max - 1) + "…";
}

export function newTable(headers: string[], options?: { colWidths?: number[] }): Table.Table {
  return new Table({
    head: headers.map((h) => pc.bold(pc.white(h))),
    style: { head: [], border: ["gray"], "padding-left": 1, "padding-right": 1 },
    chars: {
      top: "─",
      "top-mid": "┬",
      "top-left": "┌",
      "top-right": "┐",
      bottom: "─",
      "bottom-mid": "┴",
      "bottom-left": "└",
      "bottom-right": "┘",
      left: "│",
      "left-mid": "├",
      mid: "─",
      "mid-mid": "┼",
      right: "│",
      "right-mid": "┤",
      middle: "│",
    },
    ...options,
  });
}

export function printHeader(title: string): void {
  const line = "═".repeat(title.length + 4);
  console.log("\n" + pc.cyan("╔" + line + "╗"));
  console.log(pc.cyan("║") + pc.bold(`  ${title}  `) + pc.cyan("║"));
  console.log(pc.cyan("╚" + line + "╝") + "\n");
}

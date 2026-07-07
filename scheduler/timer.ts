import { info, step } from "../utils/logger.js";
import { sleep } from "../utils/retry.js";

export function parseTime(timeStr: string): Date {
  // Expect ISO-like: "2026-07-08T09:00:00" or "HH:MM"
  if (timeStr.includes("T")) {
    return new Date(timeStr);
  }
  // "HH:MM" — use today
  const [h, m] = timeStr.split(":").map(Number);
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), h ?? 0, m ?? 0, 0);
}

export function msUntil(target: Date): number {
  return Math.max(0, target.getTime() - Date.now());
}

export async function waitUntil(target: Date | string): Promise<void> {
  const targetDate = typeof target === "string" ? parseTime(target) : target;
  const ms = msUntil(targetDate);

  if (ms <= 0) {
    info("Target time already passed. Starting immediately.");
    return;
  }

  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  step(`Waiting ${minutes}m ${seconds}s until ${targetDate.toLocaleTimeString()}...`);

  // Log countdown every 30s
  const interval = setInterval(() => {
    const remaining = msUntil(targetDate);
    if (remaining <= 0) {
      clearInterval(interval);
      return;
    }
    const remMin = Math.floor(remaining / 60000);
    const remSec = Math.floor((remaining % 60000) / 1000);
    info(`Countdown: ${remMin}m ${remSec}s remaining`);
  }, 30000);

  await sleep(ms);
  clearInterval(interval);
  step("Target time reached! Starting registration watch.");
}

export function calculateNextPollDelay(
  baseIntervalMs: number,
  attempt: number,
  backoffMs: number
): number {
  return baseIntervalMs + attempt * backoffMs;
}
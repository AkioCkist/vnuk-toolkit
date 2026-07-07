import { info, warn } from "./logger.js";

export async function retry<T>(
  fn: () => Promise<T>,
  options: { maxRetries?: number; backoffMs?: number; label?: string } = {}
): Promise<T> {
  const { maxRetries = 3, backoffMs = 2000, label = "operation" } = options;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (e) {
      const err = e instanceof Error ? e.message : String(e);
      if (attempt === maxRetries) {
        warn(`${label} failed after ${maxRetries} attempts: ${err}`);
        throw e;
      }
      warn(`${label} attempt ${attempt}/${maxRetries} failed: ${err}. Retrying in ${backoffMs}ms...`);
      await sleep(backoffMs * attempt);
    }
  }
  throw new Error("unreachable");
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
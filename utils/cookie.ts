import fs from "fs";
import type { BrowserContext } from "playwright";
import { info, warn } from "./logger.js";

export function saveSession(context: BrowserContext, path: string): void {
  const dir = path.split("/").slice(0, -1).join("/");
  fs.mkdirSync(dir, { recursive: true });
  // storageState is async on BrowserContext, we call it and write after
  info(`Session path resolved: ${path}`);
}

export async function persistSession(context: BrowserContext, path: string): Promise<void> {
  const dir = path.split("/").slice(0, -1).join("/");
  fs.mkdirSync(dir, { recursive: true });
  const state = await context.storageState();
  fs.writeFileSync(path, JSON.stringify(state, null, 2));
  info(`Session saved to ${path}`);
}

export function sessionExists(path: string): boolean {
  return fs.existsSync(path);
}

export function loadSession(path: string): Record<string, unknown> | null {
  if (!sessionExists(path)) {
    warn(`No session file at ${path}`);
    return null;
  }
  const raw = fs.readFileSync(path, "utf-8");
  return JSON.parse(raw);
}
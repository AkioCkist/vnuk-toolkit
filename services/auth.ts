import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import dotenv from "dotenv";
import { info, step, success, error as logError } from "../utils/logger.js";
import { persistSession, sessionExists, loadSession } from "../utils/cookie.js";
import config from "../config/config.json" with { type: "json" };

dotenv.config();

let browser: Browser | null = null;
let context: BrowserContext | null = null;
let page: Page | null = null;

export async function launchBrowser(headless = false, slowMo = 100): Promise<{ browser: Browser; context: BrowserContext; page: Page }> {
  browser = await chromium.launch({ headless, slowMo });
  context = await browser.newContext();
  page = await context.newPage();
  return { browser, context, page };
}

export async function login(): Promise<{ browser: Browser; context: BrowserContext; page: Page }> {
  const username = process.env[config.credentials.usernameEnv];
  const password = process.env[config.credentials.passwordEnv];

  if (!username || !password) {
    throw new Error(`${config.credentials.usernameEnv} hoặc ${config.credentials.passwordEnv} chưa được khai báo trong .env`);
  }

  const { browser: br, context: ctx, page: pg } = await launchBrowser(false, 100);

  step("Opening website...");
  await pg.goto(config.baseUrl, { waitUntil: "networkidle" });

  step("Waiting for login form...");
  await pg.waitForSelector('form[action*="dang-nhap"]');

  step("Filling credentials...");
  await pg.fill('input[name="username"]', username);
  await pg.fill('input[name="password"]', password);

  step("Logging in...");
  await Promise.all([
    pg.waitForLoadState("networkidle"),
    pg.locator('input[type="submit"]').click(),
  ]);

  await pg.waitForTimeout(3000);

  const currentUrl = pg.url();
  if (currentUrl.includes("dang-nhap")) {
    logError("Login failed!");
    await br.close();
    process.exit(1);
  }

  success("Login successful!");

  await persistSession(ctx, config.sessionPath);

  return { browser: br, context: ctx, page: pg };
}

export async function restoreSession(): Promise<{ browser: Browser; context: BrowserContext; page: Page } | null> {
  if (!sessionExists(config.sessionPath)) {
    info("No saved session found. Need to login first.");
    return null;
  }

  const { browser: br, context: ctx, page: pg } = await launchBrowser(true, 0);
  const state = loadSession(config.sessionPath);

  await ctx.addCookies((state as any)?.cookies ?? []);
  // Any localStorage/origins restoration would go here if needed

  info("Session restored from file.");

  return { browser: br, context: ctx, page: pg };
}

export async function closeBrowser(): Promise<void> {
  if (browser) {
    await browser.close();
    browser = null;
    context = null;
    page = null;
  }
}

export { browser, context, page };
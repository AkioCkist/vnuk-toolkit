import dotenv from "dotenv";
import { info, step, success, warn, error as logError } from "./utils/logger.js";
import { login, restoreSession, closeBrowser } from "./services/auth.js";
import { watch } from "./scheduler/polling.js";
import { waitUntil, parseTime } from "./scheduler/timer.js";
import { sendAlert } from "./notifier/telegram.js";
import config from "./config/config.json" with { type: "json" };
import type { Browser, BrowserContext, Page } from "playwright";

dotenv.config();

const REGISTRATION_TIME = process.env.REGISTRATION_TIME;
const TARGET_COURSES = process.env.TARGET_COURSES
  ? process.env.TARGET_COURSES.split(",").map((s) => s.trim()).filter(Boolean)
  : config.targetCourses;

interface Session {
  browser: Browser;
  context: BrowserContext;
  page: Page;
}

async function run(): Promise<void> {
  info("========================================");
  info("  Credit Bot - Auto Course Registration");
  info("========================================");
  info(`Target courses: ${TARGET_COURSES.length > 0 ? TARGET_COURSES.join(", ") : "(any open course)"}`);

  if (REGISTRATION_TIME) {
    info(`Registration window: ${REGISTRATION_TIME}`);
    await waitUntil(parseTime(REGISTRATION_TIME));
  }

  step("Accessing website & authenticating...");

  let session: Session | null = null;

  // Try restoring saved session first
  try {
    session = await restoreSession();
    if (session) {
      // Validate session
      await session.page.goto(config.baseUrl, { waitUntil: "networkidle", timeout: 15000 });
      await session.page.waitForTimeout(3000);
      const url = session.page.url();

      if (url.includes("dang-nhap")) {
        warn("Saved session expired. Falling back to fresh login...");
        await closeBrowser();
        session = null;
      } else {
        success("Session restored successfully.");
      }
    }
  } catch {
    warn("Failed to restore session. Will perform fresh login.");
  }

  // Fresh login if needed
  if (!session) {
    session = await login();
  }

  const { page } = session;

  step("Starting registration watch...");
  await sendAlert("🔔 Credit Bot started watching for course registration.");

  try {
    await watch(page, TARGET_COURSES);
  } catch (e) {
    logError(`Watch loop error: ${e instanceof Error ? e.message : String(e)}`);
  }

  await sendAlert("🛑 Credit Bot finished.");
  await closeBrowser();
  info("Bot finished.");
}

run().catch((e) => {
  logError(`Fatal: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});
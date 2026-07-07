import config from "../../config/config.json" with { type: "json" };
import { closeBrowser, login, restoreSession } from "../../services/auth.js";
import { navigateToEvaluation } from "../../services/evaluation.js";
import { info, step, success, warn } from "../../utils/logger.js";
import type { Browser, BrowserContext, Page } from "playwright";

interface Session {
  browser: Browser;
  context: BrowserContext;
  page: Page;
}

async function bootstrapSession(): Promise<Session> {
  let session: Session | null = null;

  try {
    session = await restoreSession();
    if (session) {
      await session.page.goto(config.baseUrl, { waitUntil: "networkidle", timeout: 15000 });
      await session.page.waitForTimeout(3000);

      if (session.page.url().includes("dang-nhap")) {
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

  if (!session) {
    session = await login();
  }

  return session;
}

export async function runCourseEvaluation(): Promise<void> {
  info("========================================");
  info("  Credit Bot - Auto Course Evaluation");
  info("========================================");

  step("Accessing website & authenticating...");
  const session = await bootstrapSession();

  step("Opening course evaluation page...");
  await navigateToEvaluation(session.page);

  info("Course evaluation flow scaffold is ready. Add the next steps here.");
  await closeBrowser();
  info("Bot finished.");
}
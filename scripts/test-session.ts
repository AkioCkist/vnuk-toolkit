import { restoreSession, closeBrowser } from "../services/auth.js";
import { scrapeCourseList, coursesReport } from "../services/course.js";
import { info, success, warn, error as logError } from "../utils/logger.js";

(async () => {
  info("Testing saved session...");

  const result = await restoreSession();

  if (!result) {
    logError("No session found. Run login.ts first.");
    process.exit(1);
  }

  const { page } = result;

  await page.goto("http://daotao.vnuk.udn.vn/", { waitUntil: "networkidle" });
  await page.waitForTimeout(3000);

  const url = page.url();
  if (url.includes("dang-nhap")) {
    logError("Session expired. Re-login required.");
    await closeBrowser();
    process.exit(1);
  }

  success("Session is valid!");

  try {
    const courses = await scrapeCourseList(page);
    info(`\nCourses found:\n${coursesReport(courses)}`);
  } catch {
    warn("Could not scrape courses (may not be on registration page).");
  }

  await closeBrowser();
})();
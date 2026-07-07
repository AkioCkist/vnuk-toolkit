import type { Page } from "playwright";
import { info, success, warn, step } from "../utils/logger.js";
import { enterActiveModule, scrapeCourseList, getSelectableCourses, coursesReport } from "../services/course.js";
import { registerMultiple, confirmRegistration } from "../services/register.js";
import { sendAlert } from "../notifier/telegram.js";
import config from "../config/config.json" with { type: "json" };

export async function watch(page: Page, targetCodes: string[]): Promise<void> {
  step("Entering module & scraping course list...");

  const entered = await enterActiveModule(page);
  if (!entered) {
    warn("Could not enter any module. Aborting.");
    return;
  }

  const allCourses = await scrapeCourseList(page);
  info(`\nCourse list:\n${coursesReport(allCourses)}`);

  const limit = config.registerLimit || 11;
  const toRegister = getSelectableCourses(allCourses, limit, targetCodes);

  if (toRegister.length === 0) {
    info("No selectable courses found.");
    await sendAlert("No selectable courses available.");
    return;
  }

  info(`\nWill attempt to register ${toRegister.length} course(s):`);
  for (const c of toRegister) {
    info(`  ${c.code} | ${c.name} | hp_id=${c.hpId}`);
  }

  await sendAlert(`Found ${toRegister.length} selectable courses:\n${coursesReport(toRegister)}`);

  const result = await registerMultiple(page, toRegister);

  if (result.success.length > 0) {
    success(`\nSuccessfully registered: ${result.success.map((c) => `${c.code} - ${c.name}`).join(", ")}`);
    await sendAlert(`✅ Registered: ${result.success.map((c) => c.code).join(", ")}`);
  }

  if (result.failed.length > 0) {
    warn(`\nFailed: ${result.failed.map((c) => `${c.code} - ${c.name}`).join(", ")}`);
    await sendAlert(`❌ Failed: ${result.failed.map((c) => c.code).join(", ")}`);
  }

  // Confirm registration by clicking "Đăng ký tín chỉ" button
  if (result.success.length > 0) {
    const confirmed = await confirmRegistration(page);
    if (confirmed) {
      await sendAlert(`✅ Registration confirmed!`);
    }
  }

  info(`\nDone. ${result.success.length} succeeded, ${result.failed.length} failed out of ${toRegister.length} attempted.`);
}
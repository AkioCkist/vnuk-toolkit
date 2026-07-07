import type { Page } from "playwright";
import { info, success, warn, error as logError } from "../utils/logger.js";
import { retry } from "../utils/retry.js";
import type { CourseInfo, PopupClassInfo } from "./course.js";
import { scrapePopupClasses, popupReport } from "./course.js";

export async function clickSelectButton(page: Page, course: CourseInfo): Promise<boolean> {
  info(`Clicking "Chọn" for ${course.code} - ${course.name} (hp_id=${course.hpId})`);

  const selector = `a.bnt_dk.link_pop[hp_id="${course.hpId}"]`;
  const btn = page.locator(selector).first();

  if ((await btn.count()) === 0) {
    warn(`Select button not found for ${course.code}`);
    return false;
  }

  await btn.click();
  info(`Popup triggered for ${course.code}`);
  return true;
}

export async function selectPopupClass(page: Page): Promise<boolean> {
  const popupClasses = await scrapePopupClasses(page);

  if (popupClasses.length === 0) {
    warn("No classes available in popup.");
    return false;
  }

  info(`Popup classes:\n${popupReport(popupClasses)}`);

  const selectable = popupClasses.filter((c) => c.selectable);

  if (selectable.length === 0) {
    warn("All popup classes are full.");
    return false;
  }

  // Pick the first selectable class
  const target = selectable[0]!;
  info(`Selecting: ${target.className} (${target.registered}/${target.capacity})`);

  const selector = `a.bnt_dk.chon_lhp[hp_id="${target.hpId}"]`;
  const btn = page.locator(selector).first();

  if ((await btn.count()) === 0) {
    warn(`Popup select button not found for hp_id=${target.hpId}`);
    return false;
  }

  await btn.click();
  await page.waitForTimeout(2000);

  success(`Registered: ${target.className}`);
  return true;
}

export async function dismissPopup(page: Page): Promise<void> {
  // Try to close any open popup/modal
  const closeBtn = page.locator(".close, .btn-close, [data-dismiss=\"modal\"], .swal2-close").first();
  if ((await closeBtn.count()) > 0) {
    await closeBtn.click();
    await page.waitForTimeout(500);
  }
}

export async function registerCourse(
  page: Page,
  course: CourseInfo
): Promise<boolean> {
  info(`Registering ${course.code} - ${course.name}`);

  try {
    await retry(
      async () => {
        const clicked = await clickSelectButton(page, course);
        if (!clicked) throw new Error("Select button not available");

        await page.waitForTimeout(1500);

        const ok = await selectPopupClass(page);
        if (!ok) throw new Error("No selectable class in popup");
      },
      { maxRetries: 1, backoffMs: 2000, label: `register ${course.code}` }
    );

    return true;
  } catch (e) {
    logError(`Failed to register ${course.code}: ${e instanceof Error ? e.message : String(e)}`);
    await dismissPopup(page);
    return false;
  }
}

export async function registerMultiple(
  page: Page,
  courses: CourseInfo[]
): Promise<{ success: CourseInfo[]; failed: CourseInfo[] }> {
  const succeeded: CourseInfo[] = [];
  const failed: CourseInfo[] = [];

  for (const course of courses) {
    const ok = await registerCourse(page, course);
    if (ok) {
      succeeded.push(course);
    } else {
      failed.push(course);
    }
    // Small pause between registrations
    await page.waitForTimeout(1000);
  }

  return { success: succeeded, failed };
}
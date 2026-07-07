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
    await closePopup(page);
    return false;
  }

  info(`Popup classes:\n${popupReport(popupClasses)}`);

  const selectable = popupClasses.filter((c) => c.selectable);

  if (selectable.length === 0) {
    warn("All popup classes are full (Hết chỗ). Closing popup and skipping...");
    await closePopup(page);
    return false;
  }

  // Pick the first selectable class
  const target = selectable[0]!;
  info(`Selecting: ${target.className} (${target.registered}/${target.capacity})`);

  const selector = `a.bnt_dk.chon_lhp[hp_id="${target.hpId}"]`;
  const btn = page.locator(selector).first();

  if ((await btn.count()) === 0) {
    warn(`Popup select button not found for hp_id=${target.hpId}`);
    await closePopup(page);
    return false;
  }

  await btn.click();
  await page.waitForTimeout(2000);

  success(`Registered: ${target.className}`);
  return true;
}

export async function closePopup(page: Page): Promise<void> {
  const closeBtn = page.locator("a.fancybox-close").first();
  if ((await closeBtn.count()) > 0) {
    await closeBtn.click();
    await page.waitForTimeout(500);
    info("Popup closed.");
  }
}

export async function dismissPopup(page: Page): Promise<void> {
  // Try to close any open popup/modal
  const closeBtn = page.locator(".close, .btn-close, [data-dismiss=\"modal\"], .swal2-close, a.fancybox-close").first();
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

export async function confirmRegistration(page: Page): Promise<boolean> {
  info("Looking for 'Đăng ký tín chỉ' button to confirm registration...");

  // Try multiple selectors for the confirm button
  let confirmBtn = page.locator(".grid_dangky a").first();
  
  if ((await confirmBtn.count()) === 0) {
    // Alternative: look for any link containing "Đăng ký tín chỉ"
    confirmBtn = page.locator("a:has-text('Đăng ký tín chỉ')").first();
  }

  if ((await confirmBtn.count()) === 0) {
    warn("Confirmation button 'Đăng ký tín chỉ' not found.");
    return false;
  }

  info("Clicking 'Đăng ký tín chỉ' button...");
  await confirmBtn.click();
  await page.waitForTimeout(1500);

  // Wait for confirmation popup to be visible
  info("Waiting for confirmation popup...");
  const popupWrapper = page.locator(".divPopup_wrapper").first();
  
  try {
    await popupWrapper.waitFor({ state: "visible", timeout: 5000 });
  } catch {
    warn("Confirmation popup did not appear.");
    return false;
  }

  // Click "Đồng ý" button
  const agreeBtn = page.locator("#popup_ok").first();

  if ((await agreeBtn.count()) === 0) {
    warn("Confirmation popup 'Đồng ý' button not found.");
    return false;
  }

  info("Clicking 'Đồng ý' button...");
  await agreeBtn.click({ force: true });

  // Wait for page to refresh and check for success message
  info("Waiting for registration to complete...");
  await page.waitForTimeout(2000);

  const successMsg = page.locator("#msg.show_success").first();
  
  try {
    await successMsg.waitFor({ state: "visible", timeout: 10000 });
    const msgText = await successMsg.textContent();
    
    if (msgText?.includes("Đăng ký tín chỉ thành công")) {
      success("✅ Registration confirmed: Đăng ký tín chỉ thành công!");
      return true;
    } else {
      warn(`Unexpected message: ${msgText}`);
      return false;
    }
  } catch {
    warn("Success message 'Đăng ký tín chỉ thành công' not found. Registration may have failed.");
    return false;
  }
}
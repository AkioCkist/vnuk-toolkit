import type { Page } from "playwright";
import { info, success } from "../utils/logger.js";
import config from "../config/config.json" with { type: "json" };

export interface CourseInfo {
  rowIndex: number;
  code: string;
  name: string;
  credits: string;
  theoryClasses: string;
  practiceClasses: string;
  selectable: boolean;
  hpId: string;
  khungId: string;
}

export interface PopupClassInfo {
  rowIndex: number;
  className: string;
  registered: number;
  capacity: number;
  lecturer: string;
  schedule: string;
  selectable: boolean;
  hpId: string;
  lopTh: string;
}

// ---- Module list (tblKhaosat on dang-ky-tin-chi.html) ----

export interface ModuleInfo {
  id: number;
  name: string;
  startDate: string;
  endDate: string;
  detailUrl: string;
}

export async function scrapeModuleList(page: Page): Promise<ModuleInfo[]> {
  info("Scraping module list from tblKhaosat...");

  const modules = await page.evaluate(() => {
    const rows = document.querySelectorAll("table.tblKhaosat tbody tr");
    const results: Array<{
      id: number;
      name: string;
      startDate: string;
      endDate: string;
      detailUrl: string;
    }> = [];

    for (const row of rows) {
      const cells = row.querySelectorAll("td");
      if (cells.length < 5) continue;

      const id = parseInt((cells[0]?.textContent ?? "").trim(), 10) || 0;
      const name = (cells[1]?.textContent ?? "").trim();
      const startDate = (cells[2]?.textContent ?? "").trim();
      const endDate = (cells[3]?.textContent ?? "").trim();
      const detailLink = cells[4]?.querySelector("a") as HTMLAnchorElement | null;
      const detailUrl = detailLink?.href ?? "";

      results.push({ id, name, startDate, endDate, detailUrl });
    }

    return results;
  });

  info(`Found ${modules.length} module(s).`);
  return modules;
}

export async function enterActiveModule(page: Page): Promise<boolean> {
  await navigateToRegistration(page);

  const activeRow = page.locator("table.tblKhaosat tbody tr.active").first();
  if ((await activeRow.count()) > 0) {
    const detailLink = activeRow.locator('a:has-text("Chi tiết")');
    await detailLink.click();
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(2000);
    success("Entered active module detail page.");
    return true;
  }

  const modules = await scrapeModuleList(page);
  if (modules.length > 0 && modules[0]?.detailUrl) {
    info(`Entering module: ${modules[0]!.name}`);
    await page.goto(modules[0].detailUrl, { waitUntil: "networkidle" });
    await page.waitForTimeout(2000);
    return true;
  }

  info("No module found.");
  return false;
}

// ---- Menu navigation ----

export async function navigateToRegistration(page: Page): Promise<void> {
  info("Navigating to home page...");
  await page.goto(config.baseUrl, { waitUntil: "networkidle", timeout: 15000 });
  await page.waitForTimeout(2000);

  info("Opening menu: Đăng ký học → Đăng ký tín chỉ...");

  const parentLi = page.locator("#Mainmenu > ul > li").nth(2);
  await parentLi.hover();
  await page.waitForTimeout(500);

  const creditLink = parentLi.locator("ul > li > a").filter({ hasText: /đăng ký tín chỉ/i });
  await creditLink.click();

  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2000);
  info("Arrived at dang-ky-tin-chi.html");
}

// ---- Course list scraping (detail module page) ----

export async function scrapeCourseList(page: Page): Promise<CourseInfo[]> {
  info("Scraping course list from module detail page...");

  const courses = await page.evaluate(() => {
    const rows = document.querySelectorAll("table.tblKhaosat tbody tr");
    const results: Array<{
      rowIndex: number;
      code: string;
      name: string;
      credits: string;
      theoryClasses: string;
      practiceClasses: string;
      selectable: boolean;
      hpId: string;
      khungId: string;
    }> = [];
    let idx = 0;

    for (const row of rows) {
      const cells = row.querySelectorAll("td");
      if (cells.length < 10) continue;
      idx++;

      const code = (cells[1]?.textContent ?? "").trim();
      const name = (cells[2]?.textContent ?? "").trim().replace(/\s*<br>\s*/g, " ");
      const credits = (cells[6]?.textContent ?? "").trim();
      const theoryClasses = (cells[7]?.textContent ?? "").trim();
      const practiceClasses = (cells[8]?.textContent ?? "").trim();

      const selectLink = cells[9]?.querySelector("a.bnt_dk.link_pop") as HTMLAnchorElement | null;
      const selectable = selectLink !== null;
      const hpId = selectLink?.getAttribute("hp_id") ?? "";
      const khungId = selectLink?.getAttribute("khung_id") ?? "";

      results.push({ rowIndex: idx, code, name, credits, theoryClasses, practiceClasses, selectable, hpId, khungId });
    }

    return results;
  });

  info(`Scraped ${courses.length} courses (${courses.filter((c) => c.selectable).length} selectable).`);
  return courses;
}

export function getSelectableCourses(courses: CourseInfo[], limit: number, targets: string[]): CourseInfo[] {
  const selectable = courses.filter((c) => c.selectable);

  if (targets.length > 0) {
    const matched = selectable.filter((c) => targets.includes(c.code));
    return matched.slice(0, limit || matched.length);
  }

  return selectable.slice(0, limit || selectable.length);
}

export function coursesReport(courses: CourseInfo[]): string {
  return courses
    .map(
      (c) =>
        `${c.code} | ${c.name} | ${c.credits}tc | ${c.selectable ? "CÓ THỂ CHỌN" : "đã hủy"}`
    )
    .join("\n");
}

export function popupReport(classes: PopupClassInfo[]): string {
  return classes
    .map(
      (c) =>
        `${c.className} | ${c.registered}/${c.capacity} | ${c.selectable ? "CÓ THỂ CHỌN" : "đầy"}`
    )
    .join("\n");
}

// ---- Popup class scraping ----

export async function scrapePopupClasses(page: Page): Promise<PopupClassInfo[]> {
  info("Scraping popup class list...");

  // Wait for the popup table to render
  await page.waitForSelector("table.tblKhaosat tbody tr.main-item", { timeout: 10000 });
  await page.waitForTimeout(500);

  const classes = await page.evaluate(() => {
    const rows = document.querySelectorAll("table.tblKhaosat tbody tr.main-item");
    const results: Array<{
      rowIndex: number;
      className: string;
      registered: number;
      capacity: number;
      lecturer: string;
      schedule: string;
      selectable: boolean;
      hpId: string;
      lopTh: string;
    }> = [];
    let idx = 0;

    for (const row of rows) {
      const cells = row.querySelectorAll("td");
      if (cells.length < 6) continue;
      idx++;

      const className = (cells[1]?.textContent ?? "").trim();
      const regCapRaw = (cells[2]?.textContent ?? "").trim(); // e.g. "(4/39)"
      const regMatch = regCapRaw.match(/\((\d+)\/(\d+)\)/);
      const registered = regMatch ? parseInt(regMatch[1]!, 10) : 0;
      const capacity = regMatch ? parseInt(regMatch[2]!, 10) : 0;
      const lecturer = (cells[3]?.textContent ?? "").trim();
      const schedule = (cells[4]?.textContent ?? "").trim();

      const selectLink = cells[5]?.querySelector("a.bnt_dk.chon_lhp") as HTMLAnchorElement | null;
      const selectable = selectLink !== null;
      const hpId = selectLink?.getAttribute("hp_id") ?? "";
      const lopTh = selectLink?.getAttribute("lop_th") ?? "";

      results.push({ rowIndex: idx, className, registered, capacity, lecturer, schedule, selectable, hpId, lopTh });
    }

    return results;
  });

  info(`Popup: ${classes.length} class(es) found.`);
  return classes;
}
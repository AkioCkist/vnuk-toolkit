import type { Page } from "playwright";
import { info } from "../utils/logger.js";
import config from "../config/config.json" with { type: "json" };

export async function navigateToEvaluation(page: Page): Promise<void> {
  info("Navigating to home page...");
  await page.goto(config.baseUrl, { waitUntil: "networkidle", timeout: 15000 });
  await page.waitForTimeout(2000);

  info("Opening menu: Cá nhân → Đánh giá lớp học phần...");

  const parentLi = page.locator("#Mainmenu > ul > li").filter({ hasText: /cá nhân/i }).first();
  await parentLi.hover();
  await page.waitForTimeout(500);

  const evaluationLink = parentLi.locator("ul > li > a").filter({ hasText: /đánh giá lớp học phần/i });
  await evaluationLink.click();

  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2000);
  info("Arrived at danh-gia-lop-hoc-phan.html");
}
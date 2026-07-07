import { error as logError, warn } from "../utils/logger.js";
import { askMenuChoice } from "./menu.js";
import { runCourseEvaluation } from "../features/evaluation/index.js";
import { runCourseRegistration } from "../features/registration/index.js";
import { runGpaAutomation } from "../features/gpa/index.js";
import { runTuitionAutomation } from "../features/tuition/index.js";

const MENU_HANDLERS: Record<string, () => Promise<void>> = {
  "1": runCourseEvaluation,
  "2": runCourseRegistration,
  "3": runGpaAutomation,
  "4": runTuitionAutomation,
};

export async function main(): Promise<void> {
  const choice = await askMenuChoice();
  const handler = MENU_HANDLERS[choice];

  if (!handler) {
    warn("Invalid choice. Exiting.");
    return;
  }

  try {
    await handler();
  } catch (e) {
    logError(`Fatal: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  }
}
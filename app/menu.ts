import readline from "node:readline/promises";
import { info } from "../utils/logger.js";
import { printBanner } from "./banner.js";

export interface MenuItem {
  key: string;
  label: string;
}

export const MENU_ITEMS: MenuItem[] = [
  { key: "1", label: "1. Auto danh gia lop hoc phan" },
  { key: "2", label: "2. Auto dang ki tin chi" },
  { key: "3", label: "3. Auto cham diem GPA" },
  { key: "4", label: "4. Auto get hoc phi" },
];

export function printMenu(): void {
  printBanner();

  for (const item of MENU_ITEMS) {
    info(item.label);
  }
}

export async function askMenuChoice(): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  try {
    printMenu();
    return (await rl.question("Chon chuc nang (1-4): ")).trim();
  } finally {
    rl.close();
  }
}
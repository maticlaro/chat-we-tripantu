import { readFileSync } from "node:fs";
import { config } from "../config.js";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export function loadFaqItems(): FaqItem[] {
  const raw = readFileSync(config.faqPath, "utf-8");
  return JSON.parse(raw) as FaqItem[];
}

export function findFaqById(id: string): FaqItem | undefined {
  return loadFaqItems().find((item) => item.id === id);
}

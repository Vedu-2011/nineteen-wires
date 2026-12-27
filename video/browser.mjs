// Playwright's own headless browser, never the real Chrome. Muted.
import { chromium } from "@playwright/test";
export const launch = (args = []) => chromium.launch({ headless: true, args: ["--mute-audio", ...args] });
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

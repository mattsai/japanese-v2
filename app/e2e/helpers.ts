import { expect, type Page, type TestInfo } from "@playwright/test";

export const SECTIONS = [
  { id: "verbs", tab: "Verbos" },
  { id: "adjectives", tab: "Adjetivos" },
  { id: "kanji", tab: "Kanji" },
  { id: "n5", tab: "N5" },
] as const;

export async function shot(page: Page, info: TestInfo, name: string) {
  await page.waitForTimeout(600); // let springs settle so the picture shows the resting layout
  await page.screenshot({ path: `e2e/screenshots/${info.project.name}-${name}.png` });
}

export async function openSection(page: Page, tab: string) {
  await page.getByRole("tab", { name: new RegExp(tab) }).click();
  await expect(page.getByTestId("btn-classify")).toBeVisible();
}

/** Drags the front card past the decision threshold; returns after the card has flown. */
export async function dragCard(page: Page, dx: number, midShot?: () => Promise<void>) {
  const card = page.getByTestId("swipe-card");
  const before = await card.textContent();
  const box = (await card.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx * 0.4, y, { steps: 8 });
  if (midShot) await midShot();
  await page.mouse.move(x + dx, y, { steps: 8 });
  await page.mouse.up();
  // Settle before the next drag, or it would grab the departing card: a new front card is up and
  // the old one has finished flying out.
  await expect(card).not.toHaveText(before ?? "");
  await expect(page.getByTestId("swipe-card-exiting")).toHaveCount(0);
}

/** The live (not exiting) choice buttons of the current question. */
export const liveChoices = (page: Page) => page.locator('[data-testid="choice"][aria-disabled="false"]');

/** Answers with the first choice; returns whether it was right. */
export async function answerFirst(page: Page): Promise<boolean> {
  await liveChoices(page).first().click();
  // The previous sheet may still be sliding out for a moment.
  await expect(page.getByTestId("btn-next")).toHaveCount(1);
  await expect(page.getByTestId("btn-next")).toBeVisible();
  return (await page.getByText("¡Correcto! ✨").count()) > 0;
}

export async function startExam(page: Page, size: "10" | "20" = "10") {
  await page.getByTestId("btn-exam").click();
  await page.getByTestId("filter-all").click();
  await page.getByTestId(`size-${size}`).click();
  await page.getByTestId("btn-start").click();
  await expect(page.getByTestId("exam-question")).toBeVisible();
}

/** Asserts every Japanese text fits on one line and the page has no horizontal scroll. */
export async function expectNoOverflow(page: Page, where: string) {
  await page.evaluate(() => document.fonts.ready);
  const problems = await page.evaluate(() => {
    const out: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>("[data-ja]")) {
      if (!el.isConnected || el.getClientRects().length === 0) continue;
      const sizes = [el, ...el.querySelectorAll("*")].map((e) => parseFloat(getComputedStyle(e).fontSize));
      const fontSize = Math.max(...sizes);
      if (el.scrollWidth > el.clientWidth + 1) out.push(`overflow ${el.scrollWidth}>${el.clientWidth}: ${el.textContent}`);
      // offsetHeight ignores transforms (cards scale while animating).
      if (el.offsetHeight > fontSize * 1.9) out.push(`wraps: ${el.textContent}`);
    }
    // Inline Japanese inside prose (explanations, hints) must not break across lines.
    for (const el of document.querySelectorAll<HTMLElement>("span[lang=ja]")) {
      if (getComputedStyle(el).display === "inline" && el.getClientRects().length > 1) out.push(`inline wraps: ${el.textContent}`);
    }
    const doc = document.documentElement;
    if (doc.scrollWidth > doc.clientWidth) out.push(`page scrolls sideways ${doc.scrollWidth}>${doc.clientWidth}`);
    return out;
  });
  expect(problems, where).toEqual([]);
}

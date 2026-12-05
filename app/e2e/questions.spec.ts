import { expect, test, type Page } from "@playwright/test";
import { expectNoOverflow } from "./helpers";

// Deterministic layout coverage: the test-only /e2e-harness route renders the real QuestionCard and
// ChoiceGrid for EVERY question (verbs: verb x target x politeness; adjectives/kanji: both directions),
// plus worst-case strings at the fitLimits.ts lengths, inside the same width wrapper as AppShell.

const PAGE = 250;

async function load(page: Page, query: string): Promise<number> {
  await page.goto(`/e2e-harness/?${query}`);
  const root = page.locator("[data-total]");
  await expect(root).not.toHaveAttribute("data-total", "-1");
  return Number(await root.getAttribute("data-total"));
}

async function expectCardsFit(page: Page, where: string) {
  const bad = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-testid="harness-case"] .puffy, [data-testid="choice"]')]
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.closest<HTMLElement>("[data-key]")?.dataset.key ?? "?"),
  );
  expect(bad, where).toEqual([]);
}

test("limit strings and the longest catalog strings fit", async ({ page }) => {
  expect(await load(page, "mode=limits")).toBe(4);
  await expectNoOverflow(page, "limits");
  await expectCardsFit(page, "limits");
  const grid = (key: string) => page.locator(`[data-key="${key}"] [data-testid="choice"]`).first().locator("..");
  await expect(grid("limit-1col")).toHaveClass(/grid-cols-1/);
  await expect(grid("limit-2col")).toHaveClass(/grid-cols-2/);
});

const RUNS = [
  { section: "verbs", rng: 0.1 }, // verbs have one direction; rng only picks distractors
  { section: "adjectives", rng: 0.1 },
  { section: "adjectives", rng: 0.9 },
  { section: "kanji", rng: 0.1 },
  { section: "kanji", rng: 0.9 },
  { section: "n5", rng: 0.1 }, // n5 has no direction coin; one run renders every sentence once
];

for (const { section, rng } of RUNS) {
  test(`every ${section} question fits (rng ${rng})`, async ({ page }) => {
    test.setTimeout(300_000);
    let total = Infinity;
    let seen = 0;
    for (let offset = 0; offset < total; offset += PAGE) {
      total = await load(page, `section=${section}&rng=${rng}&offset=${offset}&limit=${PAGE}`);
      const n = await page.getByTestId("harness-case").count();
      expect(n).toBe(Math.min(PAGE, total - offset));
      seen += n;
      await expectNoOverflow(page, `${section} offset ${offset}`);
      await expectCardsFit(page, `${section} offset ${offset}`);
    }
    expect(seen).toBe(total);
    expect(total).toBeGreaterThan(0);
  });
}

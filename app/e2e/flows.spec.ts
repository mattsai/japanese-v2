import { expect, test } from "@playwright/test";
import { answerFirst, dragCard, liveChoices, openSection, SECTIONS, shot, startExam } from "./helpers";

for (const s of SECTIONS) {
  test(`${s.id}: classify 5, exam 10, results, marks`, async ({ page }, info) => {
    await page.goto("/");
    await openSection(page, s.tab);
    await shot(page, info, `${s.id}-home`);

    await page.getByTestId("btn-classify").click();
    await expect(page.getByTestId("swipe-card")).toBeVisible();
    await dragCard(page, 180, () => shot(page, info, `${s.id}-classify-drag`));
    await dragCard(page, -180);
    await dragCard(page, 180);
    await page.getByTestId("btn-known").click();
    await page.getByTestId("btn-unknown").click();
    await expect(page.getByText("✓ 3 · ✗ 2")).toBeVisible();

    // Undo re-shows the last card fully opaque and takes its mark back.
    await page.getByTestId("btn-undo").click();
    await expect(page.getByTestId("swipe-card")).toHaveCSS("opacity", "1");
    await expect(page.getByText("✓ 3 · ✗ 1")).toBeVisible();
    await page.getByTestId("btn-unknown").click();
    await expect(page.getByText("✓ 3 · ✗ 2")).toBeVisible();

    await page.getByRole("button", { name: /Kawaii Nihongo owo/ }).click();
    await startExam(page, "10");

    let sawWrong = false;
    let sawRight = false;
    for (let i = 0; i < 40 && !(await page.getByTestId("exam-result").isVisible()); i++) {
      // Progress total stays at the original round size even with retries.
      await expect(page.getByText(/^\d+ \/ 10$/)).toBeVisible();
      const right = await answerFirst(page);
      if (right && !sawRight) await shot(page, info, `${s.id}-exam-right`);
      if (!right && !sawWrong) await shot(page, info, `${s.id}-exam-wrong`);
      sawRight ||= right;
      sawWrong ||= !right;
      await expect(page.getByTestId("btn-next")).toBeFocused();
      await page.getByTestId("btn-next").click();
      await expect(liveChoices(page).first().or(page.getByTestId("exam-result"))).toBeVisible();
    }
    await expect(page.getByTestId("exam-result")).toBeVisible();
    await shot(page, info, `${s.id}-result`);

    await page.getByRole("button", { name: /Kawaii Nihongo owo/ }).click();
    await page.getByTestId("btn-marks").click();
    await expect(page.getByTestId("mark-row").first()).toBeVisible();
    await shot(page, info, `${s.id}-marks`);
  });
}

test("'Me los sé' with fresh storage is disabled and offers Clasificar", async ({ page }, info) => {
  await page.goto("/");
  await page.getByTestId("btn-exam").click();
  await expect(page.getByTestId("filter-known")).toBeDisabled();
  await expect(page.getByTestId("filter-known")).toContainText("0");
  await expect(page.getByTestId("filter-empty")).toBeVisible();
  await expect(page.getByTestId("filter-all")).toHaveAttribute("aria-pressed", "true");
  await shot(page, info, "exam-setup-empty");
  await page.getByTestId("btn-go-classify").click();
  await expect(page.getByTestId("swipe-card")).toBeVisible();
});

test("a very long 'Todas' round asks once before starting; tabs hide mid-exam", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("btn-exam").click();
  await page.getByTestId("size-all").click();
  await page.getByTestId("btn-start").click();
  await expect(page.getByTestId("btn-start")).toContainText("¿Seguro?");
  await expect(page.getByTestId("exam-question")).toBeHidden();
  await page.getByTestId("btn-start").click();
  await expect(page.getByTestId("exam-question")).toBeVisible();
  await expect(page.getByRole("tablist")).toBeHidden();
});

test("reload keeps progress", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("btn-classify").click();
  await page.getByTestId("btn-known").click();
  await page.getByTestId("btn-known").click();
  await page.reload();
  await page.getByTestId("btn-exam").click();
  await expect(page.getByTestId("filter-known")).toBeEnabled();
  await expect(page.getByTestId("filter-known")).toContainText("2");
});

test("back button walks up screens instead of leaving the app", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("btn-exam").click();
  await page.getByTestId("btn-start").click();
  await expect(page.getByTestId("exam-question")).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId("btn-start")).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId("btn-classify")).toBeVisible();

  await page.getByTestId("btn-marks").click();
  await page.goBack();
  await expect(page.getByTestId("btn-classify")).toBeVisible();

  // In-app jump home from a deep screen leaves no stale entries behind.
  await page.getByTestId("btn-exam").click();
  await page.getByTestId("btn-start").click();
  await page.getByTestId("btn-exit").click();
  await expect(page.getByTestId("btn-classify")).toBeVisible();
  expect(await page.evaluate(() => (history.state as { depth?: number } | null)?.depth ?? 0)).toBe(0);
});

test("Redes dialog: focus on close, Escape closes", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Redes" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cerrar redes" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("hint ladder: 1st tap shows the reading, 2nd the text hint", async ({ page }) => {
  await page.goto("/");
  await openSection(page, SECTIONS[0].tab);
  await startExam(page, "10");
  const hintBtn = page.getByTestId("btn-hint");
  // Find a question that offers both steps (some forms have no romaji or no hint).
  for (let i = 0; i < 10; i++) {
    // The previous question exits before the next mounts: wait for live choices so the hint button exists.
    await expect(liveChoices(page).first()).toBeVisible();
    await expect(page.getByTestId("prompt-hint")).toHaveCount(0);
    if ((await hintBtn.count()) > 0 && (await hintBtn.textContent())?.includes("lectura")) {
      await hintBtn.click();
      await expect(page.getByTestId("prompt-reading")).toBeVisible();
      await expect(page.getByTestId("prompt-hint")).toHaveCount(0);
      if ((await hintBtn.count()) > 0) {
        await hintBtn.click();
        await expect(page.getByTestId("prompt-hint")).toBeVisible();
        await expect(hintBtn).toHaveCount(0);
        return;
      }
    }
    await answerFirst(page);
    await page.getByTestId("btn-next").click();
  }
  throw new Error("no question offered both hint steps");
});

test("real mode: no hints or feedback mid-exam, verdict and breakdown at the end", async ({ page }) => {
  await page.goto("/");
  await openSection(page, "N5");
  await page.getByTestId("btn-exam").click();
  await expect(page.getByTestId("time-5")).toHaveCount(0); // N5 is untimed
  await page.getByTestId("size-custom").click();
  await page.getByTestId("size-input").fill("6");
  await page.getByTestId("mode-real").click();
  await page.getByTestId("btn-start").click();
  for (let i = 0; i < 6; i++) {
    await expect(page.getByText(new RegExp(`^${i + 1} / 6$`))).toBeVisible();
    await expect(page.getByTestId("btn-hint")).toHaveCount(0);
    await liveChoices(page).first().click();
    await expect(page.getByTestId("feedback-sheet")).toHaveCount(0);
  }
  await expect(page.getByTestId("exam-verdict")).toBeVisible();
  await expect(page.getByTestId("exam-result")).toBeVisible();
});

test("hard difficulty: running out of time counts as wrong", async ({ page }) => {
  await page.goto("/");
  await openSection(page, "Adjetivos");
  await page.getByTestId("btn-exam").click();
  await page.getByTestId("time-5").click();
  await page.getByTestId("size-10").click();
  await page.getByTestId("btn-start").click();
  await expect(page.getByTestId("timer")).toBeVisible();
  await expect(page.getByText("¡Se acabó el tiempo! ⏰")).toBeVisible({ timeout: 8000 });
  await expect(page.getByTestId("timer-secs")).toHaveText("0s"); // frozen at what was left
});

// Regression: on the phone the timer drew as an empty track (no fill, no number) from the first question.
for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`medium difficulty: counter, seconds and a filled bar are visible (${reducedMotion})`, async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto("/");
    await openSection(page, "Adjetivos");
    await page.getByTestId("btn-exam").click();
    await page.getByTestId("time-10").click();
    await page.getByTestId("size-10").click();
    await page.getByTestId("btn-start").click();
    await expect(page.getByText(/^1 \/ 10$/)).toBeVisible();
    await expect(page.getByTestId("exam-mode-chip")).toBeVisible();
    await expect(page.getByTestId("exam-mode-chip")).toContainText("10s");
    const timer = page.getByTestId("timer");
    await expect(timer).toBeVisible();
    await expect(page.getByTestId("timer-secs")).toHaveText(/^(10|9)s$/);
    await page.waitForTimeout(1200);
    await expect(page.getByTestId("timer-secs")).toHaveText(/^(9|8)s$/);
    // The fill must still cover most of the track (it used to be scaleX(0) right away).
    const track = (await timer.locator("> div").boundingBox())!;
    const fill = (await page.getByTestId("timer-fill").boundingBox())!;
    expect(track.height).toBeGreaterThanOrEqual(12);
    expect(fill.width / track.width).toBeGreaterThan(0.6);
    // Part of the question card: right above the prompt, inside the same card.
    const question = (await page.getByTestId("exam-question").boundingBox())!;
    expect(question.y - (track.y + track.height)).toBeLessThan(40);
    expect(question.y).toBeGreaterThan(track.y);
    await shot(page, info, `timer-medio-${reducedMotion}`);
  });
}


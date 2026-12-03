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

    // Undo re-shows the last card fully opaque.
    await page.getByTestId("btn-undo").click();
    await expect(page.getByTestId("swipe-card")).toHaveCSS("opacity", "1");
    await page.getByTestId("btn-unknown").click();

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

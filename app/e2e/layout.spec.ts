import { expect, test } from "@playwright/test";
import { answerFirst, expectNoOverflow, liveChoices, openSection, SECTIONS, startExam } from "./helpers";

for (const s of SECTIONS) {
  test(`${s.id}: Japanese text fits on every screen`, async ({ page }) => {
    await page.goto("/");
    await openSection(page, s.tab);
    await expectNoOverflow(page, "home");

    await page.getByTestId("btn-classify").click();
    await expect(page.getByTestId("swipe-card")).toBeVisible();
    for (let i = 0; i < 5; i++) {
      await expectNoOverflow(page, `classify card ${i}`);
      await page.getByTestId("btn-known").click();
    }

    // Marks lists every item (勉強する, 自転車, おもしろい, ...).
    await page.getByRole("button", { name: /Kawaii Nihongo owo/ }).click();
    await page.getByTestId("btn-marks").click();
    await expect(page.getByTestId("mark-row").first()).toBeVisible();
    await expectNoOverflow(page, "marks");
  });
}

const ROUNDS = 4;
for (const s of SECTIONS) {
  test(`${s.id}: exam questions and answers fit, sheet stays on screen`, async ({ page }, info) => {
    const rounds = s.id === "verbs" && info.project.name === "phone-360" ? ROUNDS : 1;
    test.setTimeout(rounds * 120_000);
    await page.goto("/");
    await openSection(page, s.tab);
    for (let r = 0; r < rounds; r++) {
      await startExam(page, "20");
      for (let i = 0; i < 60 && !(await page.getByTestId("exam-result").isVisible()); i++) {
        await expectNoOverflow(page, `round ${r} q${i} before`);
        await answerFirst(page);
        await expectNoOverflow(page, `round ${r} q${i} answered`);
        const next = page.getByTestId("btn-next");
        await expect(next).toBeInViewport({ ratio: 1 });
        // The whole feedback sheet (explanation + button) fits the viewport once its spring settles.
        const vh = page.viewportSize()!.height;
        await expect
          .poll(async () => {
            const b = (await page.getByTestId("feedback-sheet").boundingBox())!;
            return b.y >= 0 && b.y + b.height <= vh + 1 ? "on screen" : `top ${b.y} bottom ${b.y + b.height} > ${vh} `;
          })
          .toBe("on screen");
        await next.click();
        await expect(liveChoices(page).first().or(page.getByTestId("exam-result"))).toBeVisible();
      }
      await expect(page.getByTestId("exam-result")).toBeVisible();
      await page.getByRole("button", { name: /Kawaii Nihongo owo/ }).click();
    }
  });
}

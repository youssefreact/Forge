import { test, expect } from "@playwright/test";

test.describe("Website Cost Calculator (Personal Branded Estimate & SEO)", () => {
  test("Arabic RTL EG store + shipping + bilingual shows itemized 27,428 EGP with zero research leakage", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/ar/tools/website-cost-calculator", {
      waitUntil: "networkidle",
    });

    await expect(page.locator("h1")).toHaveText("حاسبة تكلفة إنشاء موقع إلكتروني");

    await page.locator("#estimator-market").click();
    await page.getByRole("option", { name: /مصر/ }).click();
    await page.getByRole("button", { name: /^متجر إلكتروني/ }).click();
    await page.getByLabel(/ربط شركة شحن واحدة/).check();
    await page.getByLabel(/لغة ثانية/).check();
    await page.getByRole("button", { name: "احسب تكلفة مشروعي" }).click();

    const sheet = page.locator(".estimator-print-sheet");
    await expect(sheet).toContainText("27,428", { timeout: 15000 });
    await expect(sheet).toContainText("22,500");
    await expect(sheet).toContainText("1,071");
    await expect(sheet).toContainText("3,857");
    await expect(sheet).toContainText("✓ مشمولة");
    await expect(sheet).toContainText("+20 10 9833 7262");

    const html = await page.content();
    expect(html.toLowerCase()).not.toContain("local-v3");
    expect(html.toLowerCase()).not.toContain("clutch.co");

    expect(consoleErrors).toEqual([]);
  });

  test("English LTR consultation works before calculation and portal shows needs_scope without fake prices", async ({
    page,
  }) => {
    await page.goto("/en/tools/website-cost-calculator", {
      waitUntil: "networkidle",
    });

    await expect(page.locator("h1")).toHaveText("Website Cost Calculator");

    await page.getByRole("button", { name: "Request a consultation" }).first().click();
    await expect(page.getByText("Let's Discuss Your Idea")).toBeVisible();

    await page.getByRole("button", { name: /Customer Portal/ }).click();
    await page.getByRole("button", { name: "Calculate my project cost" }).click();

    const sheet = page.locator(".estimator-print-sheet");
    await expect(sheet).toContainText("Let's review your project scope before pricing", {
      timeout: 15000,
    });
  });
});

import { test, expect } from "@playwright/test";

test.describe("Website Cost Calculator (local-v3)", () => {
  test("Arabic RTL EG store computes EGP 22,500 and EG store + shipping + bilingual returns hybrid 27,428 EGP", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/ar/tools/website-cost-calculator", {
      waitUntil: "networkidle",
    });

    await expect(page.locator("h1")).toContainText("موقعك هيكلّف كام؟");

    await page.locator("#estimator-market").selectOption("EG");
    await page.getByRole("button", { name: /متجر إلكتروني/ }).click();
    await page.getByLabel(/راجعت السوق ونوع المشروع/).check();
    await page.getByRole("button", { name: "اعرض مرجع الأسعار" }).first().click();

    await expect(page.locator(".estimator-print-sheet")).toContainText("22,500", {
      timeout: 15000,
    });
    await expect(page.locator(".estimator-print-sheet")).toContainText("EGP");

    // Add shipping + bilingual -> hybrid (headline ~27,400, range 22,500–32,357, exact 27,428 in breakdown)
    await page.getByLabel(/ربط شركة شحن واحدة/).check();
    await page.getByLabel(/لغة ثانية/).check();
    await page.getByRole("button", { name: "تحديث المرجع" }).first().click();

    await expect(page.locator(".estimator-print-sheet")).toContainText("27,400", {
      timeout: 15000,
    });
    await expect(page.locator(".estimator-print-sheet")).toContainText("32,357");
    await page.getByRole("button", { name: /كيف حسبناها؟/ }).first().click();
    await expect(page.locator(".estimator-print-sheet")).toContainText("27,428");

    expect(consoleErrors).toEqual([]);
  });

  test("English LTR India store is computable in INR and Portal routes to manual_review", async ({
    page,
  }) => {
    await page.goto("/en/tools/website-cost-calculator", {
      waitUntil: "networkidle",
    });

    await expect(page.locator("h1")).toContainText("What will your website cost?");

    await page.locator("#estimator-market").selectOption("IN");
    await page.getByRole("button", { name: /Online Store/ }).click();
    await page.getByLabel(/I reviewed the selected market/).check();
    await page.getByRole("button", { name: "View Price Reference" }).first().click();

    await expect(page.locator(".estimator-print-sheet")).toContainText("33,799", {
      timeout: 15000,
    });
    await expect(page.locator(".estimator-print-sheet")).toContainText("INR");

    // Switch to Portal -> manual_review with zero monetary figures
    await page.getByRole("button", { name: /Customer Portal/ }).click();
    await page.getByRole("button", { name: "Refresh Reference" }).first().click();

    await expect(page.locator(".estimator-print-sheet")).toContainText(
      "This project needs a technical review",
      { timeout: 15000 }
    );
  });
});

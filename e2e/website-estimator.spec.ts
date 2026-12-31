import { test, expect } from "@playwright/test";

test.describe("Website Cost Calculator", () => {
  test("Arabic RTL manual flow computes exact SA store estimate from backend", async ({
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

    // Select Saudi Arabia market
    await page.locator("#estimator-market").selectOption("SA");

    // Select Online Store project type
    await page.getByRole("button", { name: /متجر إلكتروني مخصص/ }).click();

    // Select add-ons: payment, shipping, coupon, bilingual
    await page.getByLabel(/بوابة دفع أونلاين واحدة/).check();
    await page.getByLabel(/ربط شركة شحن واحدة/).check();
    await page.getByLabel(/كوبونات وخصومات بسيطة/).check();
    await page.getByLabel(/لغة ثانية/).check();

    // Confirm and calculate
    await page.getByLabel(/راجعت النطاق والسوق/).check();
    await page.getByRole("button", { name: "احسب التقدير" }).click();

    // Assert exact server-computed SA store numbers
    await expect(page.getByText(/5,000|٥٬٠٠٠/)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/28,809|٢٨٬٨٠٩/)).toBeVisible();
    await expect(page.getByText(/12,665|١٢٬٦٦٥/)).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test("English LTR India market routes to manual review without money", async ({
    page,
  }) => {
    await page.goto("/en/tools/website-cost-calculator", {
      waitUntil: "networkidle",
    });

    await expect(page.locator("h1")).toContainText("What will your website cost?");

    await page.locator("#estimator-market").selectOption("IN");
    await page.getByLabel(/I reviewed the selected scope/).check();
    await page.getByRole("button", { name: "Calculate Estimate" }).click();

    await expect(
      page.getByText("This project needs a quick manual review")
    ).toBeVisible({ timeout: 15000 });
  });
});

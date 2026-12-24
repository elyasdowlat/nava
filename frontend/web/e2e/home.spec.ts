import { test, expect } from "@playwright/test";

/**
 * E2E tests — صفحهٔ خانه و ناوبری.
 * بخش F-02, F-10 سند MVP-SPEC.
 */

test.describe("Home page", () => {
  test("renders with RTL Persian", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
  });

  test("shows hero with app name", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1").first()).toContainText("نوا");
  });

  test("navigates to login page", async ({ page }) => {
    await page.goto("/");
    // Click on login link in header
    const loginLink = page.getByRole("link", { name: "ورود" }).first();
    await loginLink.click();
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test("navigates to signup page", async ({ page }) => {
    await page.goto("/");
    const signupLink = page.getByRole("link", { name: "ثبت‌نام" }).first();
    await signupLink.click();
    await expect(page).toHaveURL(/\/auth\/signup/);
  });
});

test.describe("Navigation", () => {
  test("header nav links work", async ({ page }) => {
    await page.goto("/");

    // Search link
    const searchLink = page.getByRole("link", { name: "جستجو" }).first();
    if (await searchLink.isVisible()) {
      await searchLink.click();
      await expect(page).toHaveURL(/\/search/);
    }
  });

  test("library page loads", async ({ page }) => {
    await page.goto("/library");
    await expect(page.locator("body")).toBeVisible();
  });
});

test.describe("Auth pages", () => {
  test("login page renders with phone/email tabs", async ({ page }) => {
    await page.goto("/auth/login");
    await expect(page.locator("h1")).toContainText("ورود");
    await expect(page.getByText("موبایل")).toBeVisible();
    await expect(page.getByText("ایمیل")).toBeVisible();
  });

  test("signup page renders", async ({ page }) => {
    await page.goto("/auth/signup");
    await expect(page.locator("h1")).toContainText("ثبت‌نام");
  });

  test("can switch between phone and email tabs on login", async ({ page }) => {
    await page.goto("/auth/login");
    // Click email tab
    await page.getByRole("button", { name: "ایمیل" }).click();
    // Email field should be visible
    await expect(page.getByLabel("ایمیل")).toBeVisible();
  });
});

test.describe("Search page", () => {
  test("search page renders", async ({ page }) => {
    await page.goto("/search");
    await expect(page.locator("h1")).toContainText("جستجو");
  });
});

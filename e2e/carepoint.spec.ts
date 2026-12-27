import { test, expect } from "@playwright/test";

test("patient portal loads and exposes login", async ({ page }) => {
  await page.goto("http://localhost:5173/");
  await expect(page.getByRole("heading", { name: /Your hospital visits/i })).toBeVisible();
  await page.goto("http://localhost:5173/login");
  await expect(page.getByLabel(/Email address/i)).toBeVisible();
});

test("doctor portal login is reachable", async ({ page }) => {
  await page.goto("http://localhost:5174/login");
  await expect(page.getByLabel(/Work email/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /Sign in/i })).toBeVisible();
});

test("admin portal login is reachable", async ({ page }) => {
  await page.goto("http://localhost:5175/login");
  await expect(page.getByLabel(/Admin email/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /Sign in/i })).toBeVisible();
});

test("backend health and directory API are reachable", async ({ request }) => {
  const health = await request.get("http://localhost:8080/actuator/health");
  expect(health.ok()).toBeTruthy();

  const departments = await request.get("http://localhost:8080/api/v1/departments");
  expect(departments.ok()).toBeTruthy();
  expect(await departments.json()).toBeInstanceOf(Array);
});

test("patient can log in and reach dashboard", async ({ page }) => {
  await page.goto("http://localhost:5173/login");
  await page.getByLabel(/Email address/i).fill("maya.patel@example.com");
  await page.getByLabel(/Password/i).fill("demo1234");
  await page.getByRole("button", { name: /^Sign in$/i }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("doctor can log in and reach dashboard", async ({ page }) => {
  await page.goto("http://localhost:5174/login");
  await page.getByLabel(/Work email/i).fill("elena.rossi@carepoint.example");
  await page.getByLabel(/Password/i).fill("demo1234");
  await page.getByRole("button", { name: /Sign in to Doctor Portal/i }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("admin can log in and reach dashboard", async ({ page }) => {
  await page.goto("http://localhost:5175/login");
  await page.getByLabel(/Admin email/i).fill("admin@carepoint.example");
  await page.getByLabel(/Password/i).fill("demo1234");
  await page.getByRole("button", { name: /Sign in to Admin Console/i }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

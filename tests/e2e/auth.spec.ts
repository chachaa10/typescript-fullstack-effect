import { expect, test } from "@playwright/test";

test("signs out and clears the session", async ({ page }) => {
  const email = `e2e-logout-${crypto.randomUUID()}@example.com`;
  const signUp = await page.request.post("/api/auth/sign-up/email", {
    data: { email, password: "password1234", name: "Logout Tester" },
  });
  expect(signUp.ok()).toBeTruthy();

  await page.goto("/");
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();
  await expect(page.locator('[data-hydrated="true"]')).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByText(`Signed in as ${email}`)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Sign out" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();

  const session = await page.request.get("/api/auth/get-session");
  expect(session.ok()).toBeTruthy();
  expect(await session.json()).toBeNull();
});

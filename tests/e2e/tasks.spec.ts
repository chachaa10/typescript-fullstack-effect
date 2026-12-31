import { expect, test, type Page } from "@playwright/test";

const password = "password1234";

const signUp = async (page: Page, email: string) => {
  const response = await page.request.post("/api/auth/sign-up/email", {
    data: { email, password, name: "Tasks Tester" },
  });
  expect(response.ok()).toBeTruthy();
};

const signOut = async (page: Page) => {
  await page.goto("/");
  await expect(page.locator('[data-hydrated="true"]')).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
};

test("health endpoint reports the active database driver", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBeTruthy();
  const body = (await response.json()) as { ok: boolean; driver: string };
  expect(body.ok).toBe(true);
  expect(["sqlite", "postgres"]).toContain(body.driver);
});

test("signed-out visitors see no tasks and cannot call the tasks API", async ({ page }) => {
  const email = `e2e-signed-out-${crypto.randomUUID()}@example.com`;
  await signUp(page, email);
  const created = await page.request.post("/api/tasks", { data: { title: "Private todo" } });
  expect(created.status()).toBe(201);
  const task = (await created.json()) as { id: string };

  await page.goto("/");
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();
  expect((await page.request.get("/api/tasks")).status()).toBe(200);

  await signOut(page);

  await expect(page.locator('[data-hydrated="true"]')).toBeVisible();
  await expect(page.getByText("Sign in to view and manage your tasks.")).toBeVisible();
  await expect(page.getByLabel("New task")).toHaveCount(0);
  await expect(page.getByRole("listitem")).toHaveCount(0);
  await expect(page.getByText("Private todo")).toHaveCount(0);

  expect((await page.request.get("/api/tasks")).status()).toBe(401);
  expect((await page.request.get(`/api/tasks/${task.id}`)).status()).toBe(401);
  expect((await page.request.post("/api/tasks", { data: { title: "Blocked" } })).status()).toBe(
    401,
  );
  expect(
    (await page.request.patch(`/api/tasks/${task.id}`, { data: { status: "done" } })).status(),
  ).toBe(401);
  expect((await page.request.delete(`/api/tasks/${task.id}`)).status()).toBe(401);
});

test("home page renders the task board for a signed-in user", async ({ page }) => {
  await signUp(page, `e2e-board-${crypto.randomUUID()}@example.com`);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Tasks" })).toBeVisible();
  await expect(page.getByLabel("New task")).toBeVisible();
});

test("creates, advances and deletes a task through the UI", async ({ page }) => {
  await signUp(page, `e2e-crud-${crypto.randomUUID()}@example.com`);
  const title = `E2E task ${crypto.randomUUID()}`;
  await page.goto("/");
  await expect(page.locator('[data-hydrated="true"]')).toBeVisible();
  await page.getByLabel("New task").fill(title);
  await page.getByRole("button", { name: "Add" }).click();

  const item = page.getByRole("listitem").filter({ hasText: title });
  await expect(item).toBeVisible();
  await expect(item).toContainText("[todo]");

  await item.getByRole("button", { name: "Advance" }).click();
  await expect(item).toContainText("[in_progress]");

  await item.getByRole("button", { name: "Delete" }).click();
  await expect(item).toHaveCount(0);
});

test("tasks are private to their owner", async ({ page }) => {
  const ownerEmail = `e2e-owner-${crypto.randomUUID()}@example.com`;
  const otherEmail = `e2e-other-${crypto.randomUUID()}@example.com`;
  await signUp(page, ownerEmail);
  const created = await page.request.post("/api/tasks", { data: { title: "Owner's todo" } });
  expect(created.status()).toBe(201);
  const task = (await created.json()) as { id: string };

  await signOut(page);
  await signUp(page, otherEmail);
  await page.goto("/");
  await expect(page.getByText(`Signed in as ${otherEmail}`)).toBeVisible();
  await expect(page.getByText("Owner's todo")).toHaveCount(0);
  const otherTasks = await page.request.get("/api/tasks");
  expect(await otherTasks.json()).toEqual([]);
  expect((await page.request.get(`/api/tasks/${task.id}`)).status()).toBe(404);
  expect(
    (await page.request.patch(`/api/tasks/${task.id}`, { data: { status: "done" } })).status(),
  ).toBe(404);
  expect((await page.request.delete(`/api/tasks/${task.id}`)).status()).toBe(404);

  await signOut(page);
  const signIn = await page.request.post("/api/auth/sign-in/email", {
    data: { email: ownerEmail, password },
  });
  expect(signIn.ok()).toBeTruthy();
  await page.reload();
  await expect(page.getByText("Owner's todo")).toBeVisible();
});

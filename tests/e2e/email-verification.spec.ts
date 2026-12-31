import { expect, test, type APIRequestContext } from "@playwright/test";

const mailpitUrl = process.env["MAILPIT_URL"] ?? "http://localhost:8025";

interface MailpitList {
  readonly messages: ReadonlyArray<{
    readonly ID: string;
    readonly To: ReadonlyArray<{ readonly Address: string }>;
  }>;
}

interface MailpitMessage {
  readonly Text: string;
}

const messagesFor = async (api: APIRequestContext, email: string) => {
  const response = await api.get(`${mailpitUrl}/api/v1/messages`);
  expect(response.ok()).toBeTruthy();
  return ((await response.json()) as MailpitList).messages.filter((message) =>
    message.To.some((recipient) => recipient.Address === email),
  );
};

const verificationLink = async (api: APIRequestContext, email: string): Promise<string> => {
  const first = (await messagesFor(api, email))[0];
  expect(first, "verification email in Mailpit").toBeDefined();
  const detail = await api.get(`${mailpitUrl}/api/v1/message/${first?.ID}`);
  const text = ((await detail.json()) as MailpitMessage).Text;
  const link = text.match(/https?:\/\/\S+\/api\/auth\/verify-email\?token=[^\s]+/)?.[0];
  expect(link, "verification link in email body").toBeDefined();
  return link ?? "";
};

const signUp = async (api: APIRequestContext, email: string) => {
  const response = await api.post("/api/auth/sign-up/email", {
    data: { email, password: "password1234", name: "Verification Tester" },
  });
  expect(response.ok()).toBeTruthy();
};

test("sends a verification email on sign-up and verifies the address", async ({ page }) => {
  const email = `e2e-verify-${crypto.randomUUID()}@example.com`;
  await signUp(page.request, email);
  await expect.poll(() => messagesFor(page.request, email).then((m) => m.length)).toBe(1);

  await page.goto("/");
  await expect(
    page.getByText(`Verify your email address using the link sent to ${email}.`),
  ).toBeVisible();

  await page.goto(await verificationLink(page.request, email));
  await expect(
    page.getByText(`Verify your email address using the link sent to ${email}.`),
  ).toHaveCount(0);

  const session = await page.request.get("/api/auth/get-session");
  const body = (await session.json()) as { user: { emailVerified: boolean } } | null;
  expect(body?.user.emailVerified).toBe(true);
});

test("resends a verification email from the auth status banner", async ({ page }) => {
  const email = `e2e-resend-${crypto.randomUUID()}@example.com`;
  await signUp(page.request, email);
  await expect.poll(() => messagesFor(page.request, email).then((m) => m.length)).toBe(1);

  await page.goto("/");
  await expect(page.locator('[data-hydrated="true"]')).toBeVisible();
  await page.getByRole("button", { name: "Resend verification email" }).click();

  await expect(page.getByText("Verification email sent.")).toBeVisible();
  await expect.poll(() => messagesFor(page.request, email).then((m) => m.length)).toBe(2);
});

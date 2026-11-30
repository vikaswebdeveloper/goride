import { expect, test } from "@playwright/test";

const stamp = Date.now();
const customer = { name: `Meera Nair ${stamp}`, email: `meera.${stamp}@example.com`, password: "Passw0rd!123", phone: "9876543210" };

test.describe.serial("admin sees train / flight bookings", () => {
  test("customer books and pays for a train", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("Full name").fill(customer.name);
    await page.getByLabel("Email").fill(customer.email);
    await page.getByLabel("Password").fill(customer.password);
    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL("**/dashboard");

    const d = new Date(Date.now() + 12 * 864e5).toISOString().slice(0, 10);
    await page.goto(`/transit?mode=TRAIN&fromId=delhi&toId=jaipur&journeyType=ONE_WAY&pickupDate=${d}&pickupTime=00:00`);
    await page.getByRole("link", { name: "Book", exact: true }).first().click();
    await page.waitForURL("**/checkout?**");
    await page.getByLabel("Mobile number").fill(customer.phone);
    await page.getByLabel(/Passengers/).fill("2");
    await page.getByRole("checkbox").click();
    await page.getByRole("button", { name: /^Pay/ }).last().click();
    await page.getByRole("button", { name: "Simulate successful payment" }).click();
    await page.waitForURL("**/bookings/*?confirmed=1");
    await expect(page.getByRole("heading", { name: "Booking confirmed!" })).toBeVisible();
  });

  test("admin finds it in bookings and analytics", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(process.env.SEED_ADMIN_EMAIL!);
    await page.getByLabel("Password").fill(process.env.SEED_ADMIN_PASSWORD!);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL("**/dashboard");

    await page.goto("/admin/bookings");
    await page.getByLabel("Search bookings").fill(`Meera Nair ${stamp}`);
    await expect(page.getByText(/Rajdhani|Shatabdi|Vande Bharat|Duronto|Superfast|Mail/).first()).toBeVisible();
    await page.getByRole("button", { name: "Manage" }).first().click();
    await expect(page.getByText("Train", { exact: true })).toBeVisible();

    // Analytics must not break on bookings without a car.
    await page.goto("/admin/dashboard");
    await expect(page.getByRole("heading", { name: "Business overview" })).toBeVisible();
    await expect(page.getByText("TRAIN / FLIGHT")).toBeVisible();
  });
});

import { expect, test, type Page } from "@playwright/test";

const stamp = Date.now();
const customer = { name: "Ravi Kumar", email: `ravi.${stamp}@example.com`, password: "Passw0rd!123", phone: "9876543210" };

async function pickPlace(page: Page, label: string, text: string, option: RegExp) {
  await page.getByLabel(label, { exact: true }).fill(text);
  await page.getByRole("option", { name: option }).first().click();
}

const inr = (s: string) => Number(s.replace(/[^\d.]/g, ""));

test.describe.serial("train & flight journey", () => {
  test("register", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("Full name").fill(customer.name);
    await page.getByLabel("Email").fill(customer.email);
    await page.getByLabel("Password").fill(customer.password);
    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL("**/dashboard");
  });

  test("mode tabs switch the form: no pickup time for train / flight", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByLabel("Pickup time")).toBeVisible();
    await page.getByRole("tab", { name: "Flight" }).click();
    await expect(page.getByLabel("Pickup time")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Search Flights" })).toBeVisible();
    await page.getByRole("tab", { name: "Train" }).click();
    await expect(page.getByRole("button", { name: "Search Trains" })).toBeVisible();
    await page.getByRole("tab", { name: "Cab" }).click();
    await expect(page.getByLabel("Pickup time")).toBeVisible();
  });

  test("search flights, compare modes, book, pay and cancel", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(customer.email);
    await page.getByLabel("Password").fill(customer.password);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL("**/dashboard");

    await page.goto("/");
    await page.getByRole("tab", { name: "Flight" }).click();
    await pickPlace(page, "From", "Delhi", /^Delhi/);
    await pickPlace(page, "To", "Mumbai", /Mumbai/);
    await page.getByRole("button", { name: "Search Flights" }).click();

    await page.waitForURL("**/transit?**");
    await expect(page.getByRole("heading", { name: /Delhi.*Mumbai/ })).toBeVisible();
    const compare = page.getByRole("region", { name: "Compare ways to travel" });
    await expect(compare.getByText("Cab")).toBeVisible();
    await expect(compare.getByText("Train")).toBeVisible();
    await expect(compare.getByText("Fastest")).toBeVisible();
    await expect(page.getByText(/flights? found/)).toBeVisible();
    await expect(page.getByText(/Demo timetable/)).toBeVisible();

    // Compare strip links to the cab results for the same trip
    await expect(compare.getByRole("link", { name: /Cab/ })).toHaveAttribute("href", /\/cars\?/);

    await page.getByRole("link", { name: "Book", exact: true }).first().click();
    await page.waitForURL("**/checkout?**");
    await expect(page.getByRole("heading", { name: "Flight" })).toBeVisible();
    await expect(page.getByText(/Convenience fee/)).toBeVisible();
    await expect(page.getByText(/Tolls & parking/)).toHaveCount(0);

    const total = () => page.locator("aside").getByText(/^Pay ₹/).or(page.getByRole("button", { name: /^Pay/ }).last()).first().innerText().then(inr);
    const t1 = await total();
    await page.getByLabel("Mobile number").fill(customer.phone);
    await page.getByLabel(/Passengers/).fill("3");
    await expect.poll(total).toBeGreaterThan(t1 * 2);
    await page.getByLabel(/Passengers/).fill("7");
    await page.getByRole("checkbox").click();
    await page.getByRole("button", { name: /^Pay/ }).last().click();
    await expect(page.getByText(/Maximum 6 passengers|at most 6|less than or equal to 6/i).first()).toBeVisible();
    await page.getByLabel(/Passengers/).fill("3");

    await page.getByRole("button", { name: /^Pay/ }).last().click();
    await expect(page.getByRole("heading", { name: "Payment simulator" })).toBeVisible();
    await page.getByRole("button", { name: "Simulate successful payment" }).click();

    await page.waitForURL("**/bookings/*?confirmed=1");
    await expect(page.getByRole("heading", { name: "Booking confirmed!" })).toBeVisible();
    await expect(page.getByText(/Economy/).first()).toBeVisible();
    await expect(page.getByText("Departure", { exact: true })).toBeVisible();
    await expect(page.getByText("Convenience fee")).toBeVisible();
    await expect(page.getByText(/Tolls & parking/)).toHaveCount(0);
    const bookingUrl = new URL(page.url()).pathname;

    const inv = await page.request.get(`${bookingUrl.replace("/bookings/", "/api/bookings/")}/invoice`);
    expect(inv.status()).toBe(200);
    const html = await inv.text();
    expect(html).toContain("Flight");
    expect(html).toContain("Economy");

    // Listed in My Bookings with the flight summary
    await page.goto("/bookings");
    await expect(page.getByText(/Economy/).first()).toBeVisible();

    // Cancel: search defaults to tomorrow, so this lands in the 12-48h transit tier (50%; a cab would give 90%)
    await page.goto(bookingUrl);
    await page.getByRole("button", { name: "Cancel booking" }).click();
    await expect(page.getByText(/12 to 48 hours before departure/)).toBeVisible();
    await expect(page.getByText("50%", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Yes, cancel" }).click();
    await expect(page.getByText("Cancelled", { exact: true }).first()).toBeVisible();
  });

  test("search trains and open checkout with a coupon", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(customer.email);
    await page.getByLabel("Password").fill(customer.password);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL("**/dashboard");

    await page.goto("/");
    await page.getByRole("tab", { name: "Train" }).click();
    await pickPlace(page, "From", "Delhi", /^Delhi/);
    await pickPlace(page, "To", "Jaipur", /Jaipur/);
    await page.getByRole("button", { name: "Search Trains" }).click();
    await page.waitForURL("**/transit?**mode=TRAIN**");
    await expect(page.getByText(/trains? found/)).toBeVisible();
    await page.getByRole("link", { name: "Book", exact: true }).first().click();
    await page.waitForURL("**/checkout?**");
    await expect(page.getByRole("heading", { name: "Train" })).toBeVisible();
    await page.getByPlaceholder("Coupon code").fill("WELCOME10");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText("WELCOME10 applied")).toBeVisible();
    await expect(page.getByText(/Discount \(WELCOME10\)/)).toBeVisible();
  });

  test("transit pages handle bad input and short routes gracefully", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(customer.email);
    await page.getByLabel("Password").fill(customer.password);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL("**/dashboard");
    await page.goto("/transit?mode=FLIGHT");
    await expect(page.getByText("Please check your search")).toBeVisible();
    const d = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10);
    await page.goto(`/transit?mode=FLIGHT&fromId=delhi&toId=noida&journeyType=ONE_WAY&pickupDate=${d}&pickupTime=00:00`);
    await expect(page.getByText("No flights available")).toBeVisible();
    await page.goto("/checkout?transportMode=FLIGHT&fromId=delhi&toId=mumbai&journeyType=ONE_WAY&pickupDate=" + d + "&pickupTime=00:00&serviceId=ZZ-1&classCode=ECO");
    await expect(page.getByText(/no longer available/)).toBeVisible();
  });
});

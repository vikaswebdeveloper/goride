import { expect, test, type Page } from "@playwright/test";

/** Every <img> inside `scope` has finished loading with real pixels (catches missing / broken photo files). */
async function expectImagesLoaded(page: Page, scope: string, atLeast = 1) {
  await page.locator(`${scope} img`).first().waitFor();
  await expect.poll(async () => page.locator(`${scope} img`).evaluateAll((els) => els.filter((e) => !(e as HTMLImageElement).complete || (e as HTMLImageElement).naturalWidth === 0).length), { timeout: 20_000 }).toBe(0);
  expect(await page.locator(`${scope} img`).count()).toBeGreaterThanOrEqual(atLeast);
}

const future = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

test.describe("interests", () => {
  test("home shows interest tiles that lead to different destinations", async ({ page }) => {
    await page.goto("/");
    const section = page.getByRole("region", { name: "Find things to do by interest" });
    for (const label of ["Outdoors", "Food", "Culture", "Water"]) await expect(section.getByRole("link", { name: label })).toBeVisible();
    await expectImagesLoaded(page, "#interest-h ~ ul", 4);

    await section.getByRole("link", { name: "Food" }).click();
    await page.waitForURL("**/explore/food");
    await expect(page.getByRole("heading", { name: "Food destinations" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Hyderabad", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Manali", exact: true })).toHaveCount(0);
    await expectImagesLoaded(page, "#dest-h ~ div", 4);

    await page.getByRole("link", { name: "Outdoors" }).first().click();
    await page.waitForURL("**/explore/outdoors");
    await expect(page.getByRole("heading", { name: "Manali", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Hyderabad", exact: true })).toHaveCount(0);
  });

  test.describe("each interest page", () => {
    for (const [slug, first] of [["outdoors", "Munnar"], ["food", "Amritsar"], ["culture", "Varanasi"], ["water", "Pondicherry"]] as const) {
      test(`${slug}: lists destinations with working photos`, async ({ page }) => {
        await page.goto(`/explore/${slug}`);
        await expect(page.getByRole("heading", { name: first, exact: true })).toBeVisible();
        await expectImagesLoaded(page, "#dest-h ~ div", 4);
      });
    }
  });

  test("'Plan a trip' pre-fills the destination on the home search", async ({ page }) => {
    await page.goto("/explore/water");
    await page.getByRole("link", { name: "Plan a trip to Goa" }).click();
    await page.waitForURL("**/?toId=goa**");
    await expect(page.getByLabel("To", { exact: true })).toHaveValue(/Goa/);
  });

  test("unknown interest is a 404 and /explore redirects", async ({ page }) => {
    expect((await page.goto("/explore/nope"))?.status()).toBe(404);
    await page.goto("/explore");
    await expect(page).toHaveURL(/\/explore\/outdoors$/);
  });
});

test.describe("vehicle photos", () => {
  test("popular cars on the home page use real photos", async ({ page }) => {
    await page.goto("/");
    const cars = page.locator("article img");
    await cars.first().waitFor();
    const srcs = await cars.evaluateAll((els) => els.map((e) => decodeURIComponent((e as HTMLImageElement).src)));
    expect(srcs.length).toBeGreaterThan(0);
    expect(srcs.every((s) => /\/cars\/[a-z]+\.jpg/.test(s) && !s.includes(".svg"))).toBe(true);
    await expectImagesLoaded(page, "article", 1);
  });

  test("car results show photos", async ({ page }) => {
    await page.goto(`/cars?fromId=delhi&toId=jaipur&journeyType=ONE_WAY&pickupDate=${future(10)}&pickupTime=09:00`);
    await expect(page.getByRole("link", { name: "Book Now" }).first()).toBeVisible();
    await expectImagesLoaded(page, "article", 3);
  });

  for (const [mode, text] of [["TRAIN", /trains? found/], ["FLIGHT", /flights? found/]] as const) {
    test(`${mode.toLowerCase()} results show a photo per service`, async ({ page }) => {
      await page.goto(`/transit?mode=${mode}&fromId=delhi&toId=mumbai&journeyType=ONE_WAY&pickupDate=${future(10)}&pickupTime=00:00`);
      await expect(page.getByText(text)).toBeVisible();
      await expectImagesLoaded(page, "article", 2);
      const srcs = await page.locator("article img").evaluateAll((els) => els.map((e) => decodeURIComponent((e as HTMLImageElement).src)));
      expect(srcs.every((s) => s.includes(`/transit/${mode === "TRAIN" ? "train" : "flight"}-`))).toBe(true);
    });
  }
});

test("photo credits page lists every group", async ({ page }) => {
  await page.goto("/credits");
  for (const h of ["Popular routes", "Things to do", "Cars", "Trains and flights"]) await expect(page.getByRole("heading", { name: h })).toBeVisible();
  await expect(page.getByRole("link", { name: /^CC BY/ }).first()).toBeVisible();
  // every credit links to a Commons file page
  const hrefs = await page.locator("li a[href*='commons.wikimedia.org']").count();
  expect(hrefs).toBeGreaterThanOrEqual(30);
});

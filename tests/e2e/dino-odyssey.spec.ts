import { test, expect, type Page } from "@playwright/test";
test.beforeEach(({ page }) => {
  page.on("pageerror", (error) => {
    throw error;
  });
});
const SAVE = "team-arcade:dino-odyssey:save:v1";
async function position(page: Page, key = SAVE) {
  return page.evaluate((key) => {
    const w = JSON.parse(localStorage.getItem(key)!) as {
      players: Record<
        string,
        {
          x: number;
          y: number;
          z: number;
          form: string;
          inventory: Record<string, number>;
          unlocks: string[];
          planet: boolean;
          vehicle: string | null;
        }
      >;
    };
    return w.players["local-explorer"]!;
  }, key);
}
test("Dino local adventure opens without a room, keeps a safe camp and restores movement", async ({
  page,
}) => {
  let roomRequests = 0;
  page.on("request", (r) => {
    if (r.url().includes("/api/rooms")) roomRequests++;
  });
  await page.goto("/?play=dino-odyssey");
  await expect(page.locator(".do-viewport canvas")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Dino Odyssey", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("♥ 100")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.down("a");
  await page.waitForTimeout(900);
  await page.keyboard.up("a");
  await expect.poll(async () => (await position(page)).x).toBeLessThan(-1);
  const before = await position(page);
  await page.reload();
  await expect(page.locator(".do-viewport canvas")).toBeVisible();
  expect((await position(page)).x).toBe(before.x);
  expect(roomRequests).toBe(0);
  await page.getByRole("button", { name: "First person · V" }).click();
  await expect(
    page.getByRole("button", { name: "Third person · V" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "morph", exact: true }).click();
  await expect(page.locator(".do-cages button")).toHaveCount(6);
  await page.locator(".do-cages button").first().click();
  await expect(page.getByRole("alert")).toContainText("morpher");
});
test("Dino Designer Lab tests forms, building, races and space in a separate save", async ({
  page,
}, info) => {
  await page.goto("/?play=dino-odyssey&lab=1");
  await expect(page.locator(".do-viewport canvas")).toBeVisible();
  await page.getByRole("button", { name: "designer", exact: true }).click();
  for (const name of ["all", "morpher", "sticks", "magic"])
    await page
      .locator(".do-panel")
      .getByRole("button", { name, exact: true })
      .click();
  await page.getByRole("button", { name: "morph", exact: true }).click();
  await expect(page.locator(".do-cages canvas")).toHaveCount(6);
  await page.screenshot({
    path: info.outputPath("morph-cages.png"),
    fullPage: true,
  });
  await page
    .locator(".do-cages button")
    .filter({ hasText: "Pteranodon" })
    .click();
  await expect
    .poll(async () => (await position(page, `${SAVE}:lab`)).form)
    .toBe("pteranodon");
  await page.locator(".do-viewport").click({ position: { x: 200, y: 200 } });
  await page.keyboard.down(" ");
  await page.waitForTimeout(900);
  await page.keyboard.up(" ");
  await expect
    .poll(async () => (await position(page, `${SAVE}:lab`)).y)
    .toBeGreaterThan(3);
  await page
    .getByRole("button", { name: "Return to human", exact: true })
    .click();
  await page.getByRole("button", { name: "designer", exact: true }).click();
  await page.getByRole("combobox", { name: "Teleport" }).selectOption("camp");
  await page.getByRole("button", { name: "build", exact: true }).click();
  await page.getByRole("button", { name: "Place block", exact: true }).click();
  await expect(page.locator(".do-panel")).toContainText("1/96 placed");
  await page.getByRole("button", { name: "Remove block", exact: true }).click();
  await expect(page.locator(".do-panel")).toContainText("0/96 placed");
  await page.getByRole("button", { name: "designer", exact: true }).click();
  await page
    .getByRole("button", { name: "Test air race", exact: true })
    .click();
  await expect(page.locator(".do-race")).toContainText("AIR RACE");
  await page
    .getByRole("button", { name: "Test sea race", exact: true })
    .click();
  await expect(page.locator(".do-race")).toContainText("SEA RACE");
  await page
    .getByRole("button", { name: "Test land race", exact: true })
    .click();
  await expect(page.locator(".do-race")).toContainText("LAND RACE");
  await page.getByRole("button", { name: "planet", exact: true }).click();
  await expect(page.locator(".do-location")).toContainText("VIRIDIA");
  await page.getByRole("button", { name: "travel", exact: true }).click();
  await page
    .getByRole("button", { name: "Dismount / leave vehicle", exact: true })
    .click();
  await expect
    .poll(async () => (await position(page, `${SAVE}:lab`)).vehicle)
    .toBeNull();
  await page.screenshot({
    path: info.outputPath("alien-planet.png"),
    fullPage: true,
  });
  expect(
    await page.evaluate((key) => localStorage.getItem(key), SAVE),
  ).toBeNull();
  await page.goto("/?play=dino-odyssey");
  await expect(page.locator(".do-location")).toContainText("DINOSAUR ISLAND");
  await page.keyboard.down("a");
  await page.waitForTimeout(500);
  await page.keyboard.up("a");
  await expect.poll(async () => (await position(page)).unlocks.length).toBe(0);
});
test("Dino phone controls move, fit and release safely", async ({
  browser,
}, info) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.goto("/?play=dino-odyssey");
  await expect(page.locator(".do-viewport canvas")).toBeVisible();
  const button = page.getByRole("button", { name: "←", exact: true });
  const box = (await button.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(600);
  await page.mouse.up();
  await expect.poll(async () => (await position(page)).x).toBeLessThan(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: info.outputPath("phone-island.png"),
    fullPage: true,
  });
  await context.close();
});

import { DINO_FORMS } from "@team-arcade/shared";
import { createDinoState } from "@team-arcade/games/dino-odyssey";
import { test, expect, type Page } from "@playwright/test";
test.beforeEach(({ page }) => {
  page.on("pageerror", (error) => {
    throw error;
  });
});
const SAVE = "team-arcade:dino-odyssey:save:v1";
async function position(page: Page, key = SAVE) {
  await page.waitForFunction((key) => localStorage.getItem(key) !== null, key);
  return page.evaluate((key) => {
    const w = JSON.parse(localStorage.getItem(key)!) as {
      players: Record<
        string,
        {
          health: number;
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
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/?play=dino-odyssey");
  await expect(page.locator(".do-viewport canvas")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Dino Odyssey", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("♥ 100")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.down("a");
  await expect.poll(async () => (await position(page)).x).toBeLessThan(-1);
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
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/?play=dino-odyssey&lab=1");
  await expect(page.locator(".do-viewport canvas")).toBeVisible();
  await page.getByRole("button", { name: "designer", exact: true }).click();
  for (const name of ["all", "morpher", "sticks", "magic"])
    await page
      .locator(".do-panel")
      .getByRole("button", { name, exact: true })
      .click();
  await page.getByRole("button", { name: "morph", exact: true }).click();
  await expect(page.locator(".do-cages img")).toHaveCount(6);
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
  await expect
    .poll(async () => (await position(page, `${SAVE}:lab`)).y)
    .toBeGreaterThan(3);
  await page.keyboard.up(" ");
  await page
    .getByRole("button", { name: "Return to human", exact: true })
    .click();
  await expect
    .poll(async () => (await position(page, `${SAVE}:lab`)).y)
    .toBeLessThan(1.2);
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
  await expect.poll(async () => (await position(page)).x).toBeLessThan(0);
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

test("Dino phone-only human jumps the amber hurdle with simultaneous movement and vertical fingers", async ({
  browser,
}, info) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const fixture = createDinoState(
    {
      players: [
        {
          id: "local-explorer",
          displayName: "Explorer",
          isHost: true,
          connected: true,
          score: 0,
        },
      ],
      now: Date.now(),
      random: () => 0.5,
    },
    "11111111-1111-4111-8111-111111111111",
  );
  Object.assign(fixture.players["local-explorer"]!, {
    x: 0,
    y: 2,
    z: -4.7,
    quests: { velociraptor: 1 },
  });
  await page.addInitScript(
    ({ key, state }) => {
      localStorage.setItem(key, state);
    },
    { key: SAVE, state: JSON.stringify(fixture) },
  );
  await page.goto("/?play=dino-odyssey");
  await expect(page.locator(".do-viewport canvas")).toBeVisible({
    timeout: 20000,
  });
  const up = (await page
    .getByRole("button", { name: "↑", exact: true })
    .boundingBox())!;
  const jump = (await page
    .getByRole("button", { name: "Rise / Jump", exact: true })
    .boundingBox())!;
  const movement = { id: 1, x: up.x + up.width / 2, y: up.y + up.height / 2 };
  const vertical = {
    id: 2,
    x: jump.x + jump.width / 2,
    y: jump.y + jump.height / 2,
  };
  await page.evaluate(() => {
    const released: Array<string | null> = [];
    (
      window as unknown as { releasedDinoContacts: typeof released }
    ).releasedDinoContacts = released;
    document.addEventListener("pointerup", (event) =>
      released.push((event.target as HTMLElement).getAttribute("aria-label")),
    );
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [movement],
  });
  await page.waitForTimeout(220);
  const before = await position(page);
  expect(before.y).toBeCloseTo(2);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [movement, vertical],
  });
  await expect.poll(async () => (await position(page)).y).toBeGreaterThan(2.6);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [vertical],
  });
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { releasedDinoContacts: Array<string | null> })
          .releasedDinoContacts,
    ),
  ).toEqual(["Rise / Jump"]);
  await expect.poll(async () => (await position(page)).z).toBeLessThan(-6.45);
  const progress = await page.evaluate(
    (key) =>
      (
        JSON.parse(localStorage.getItem(key)!) as {
          players: Record<string, { quests: { velociraptor: number } }>;
        }
      ).players["local-explorer"]!.quests.velociraptor,
    SAVE,
  );
  expect(progress).toBe(2);
  await page.screenshot({ path: info.outputPath("phone-hurdle-crossed.png") });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [movement],
  });
  const stopped = (await position(page)).z;
  await page.waitForTimeout(600);
  expect((await position(page)).z).toBeCloseTo(stopped, 2);
  await context.close();
});

test("Dino destination round trip keeps both built structures visible and persisted", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const world = createDinoState(
    {
      players: [
        {
          id: "local-explorer",
          displayName: "Explorer",
          isHost: true,
          connected: true,
          score: 0,
        },
      ],
      now: Date.now(),
      random: () => 0.5,
    },
    "11111111-1111-4111-8111-111111111111",
  );
  Object.assign(world.players["local-explorer"]!, {
    vehicle: "spaceship",
    x: 8,
    y: 2,
    z: 10,
    unlocks: [...DINO_FORMS],
  });
  world.blocks = [
    [10, 1, 6, "wood", "local-explorer", false],
    [10, 2, 6, "wood", "local-explorer", false],
    [10, 3, 6, "lamp", "local-explorer", false],
    [5, 1, 5, "stone", "local-explorer", true],
    [5, 2, 5, "stone", "local-explorer", true],
    [5, 3, 5, "stone", "local-explorer", true],
    [6, 3, 5, "stone", "local-explorer", true],
    [7, 3, 5, "stone", "local-explorer", true],
    [7, 2, 5, "stone", "local-explorer", true],
    [7, 1, 5, "stone", "local-explorer", true],
  ];
  await page.addInitScript(
    ({ key, state }) => localStorage.setItem(key, state),
    { key: SAVE, state: JSON.stringify(world) },
  );
  await page.goto("/?play=dino-odyssey");
  await expect(page.locator(".do-viewport canvas")).toBeVisible({
    timeout: 20000,
  });
  await page
    .locator(".do-viewport canvas")
    .screenshot({ path: info.outputPath("builds-island-before.png") });
  await page.getByRole("button", { name: "travel", exact: true }).click();
  await page
    .getByRole("button", { name: "Travel to Viridia", exact: true })
    .click();
  await expect(page.locator(".do-location")).toContainText("VIRIDIA");
  await page
    .locator(".do-viewport canvas")
    .screenshot({ path: info.outputPath("builds-viridia.png") });
  await page
    .getByRole("button", { name: "Return to Dinosaur Island", exact: true })
    .click();
  await expect(page.locator(".do-location")).toContainText("DINOSAUR ISLAND");
  await page
    .locator(".do-viewport canvas")
    .screenshot({ path: info.outputPath("builds-island-return.png") });
  const blocks = await page.evaluate(
    (key) =>
      (JSON.parse(localStorage.getItem(key)!) as { blocks: unknown[] }).blocks,
    SAVE,
  );
  expect(blocks).toEqual(world.blocks);
});
test("Dino stationary mountain exposure advances while healthy camp remains silent", async ({
  browser,
}) => {
  const world = createDinoState(
    {
      players: [
        {
          id: "local-explorer",
          displayName: "Explorer",
          isHost: true,
          connected: true,
          score: 0,
        },
      ],
      now: Date.now(),
      random: () => 0.5,
    },
    "11111111-1111-4111-8111-111111111111",
  );
  world.time = 6;
  Object.assign(world.players["local-explorer"]!, { x: 8, y: 1, z: -15 });
  const exposed = await browser.newContext();
  const mountain = await exposed.newPage();
  await mountain.addInitScript(
    ({ key, state }) => localStorage.setItem(key, state),
    { key: SAVE, state: JSON.stringify(world) },
  );
  await mountain.goto("/?play=dino-odyssey");
  await expect(mountain.locator(".do-viewport canvas")).toBeVisible({
    timeout: 20000,
  });
  await expect
    .poll(async () => (await position(mountain)).health)
    .toBeLessThan(99);
  expect((await position(mountain)).x).toBe(8);
  expect((await position(mountain)).z).toBe(-15);
  await exposed.close();
  Object.assign(world.players["local-explorer"]!, { x: 0, y: 1, z: 5 });
  const safe = await browser.newContext();
  const camp = await safe.newPage();
  await camp.addInitScript(
    ({ key, state }) => localStorage.setItem(key, state),
    { key: SAVE, state: JSON.stringify(world) },
  );
  await camp.goto("/?play=dino-odyssey");
  await expect(camp.locator(".do-viewport canvas")).toBeVisible({
    timeout: 20000,
  });
  await camp.waitForTimeout(1000);
  expect((await position(camp)).health).toBe(100);
  const sequence = await camp.evaluate(
    (key) =>
      (
        JSON.parse(localStorage.getItem(key)!) as {
          players: Record<string, { sequence: number }>;
        }
      ).players["local-explorer"]!.sequence,
    SAVE,
  );
  expect(sequence).toBe(0);
  await safe.close();
});

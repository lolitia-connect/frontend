import { expect, type Page, test } from "@playwright/test";
import {
  mockLayoutApi,
  signInFixture,
} from "../../../../tests/e2e/layout.fixtures";

const firstRuleName = `Regional-${"streaming".repeat(12)}`;
const bindingOrder = [firstRuleName, "Office", "LAN"];

async function openGroupTree(page: Page, baseURL: string) {
  await mockLayoutApi(page);
  const rules = [
    { id: "11", name: "LAN" },
    { id: "12", name: firstRuleName },
    { id: "13", name: "Office" },
  ];
  const groups = [
    {
      id: "10",
      name: "Media",
      type: "select",
      builtin_key: "",
      enabled: true,
      config: {},
      rule_set_ids: [],
    },
    {
      id: "11",
      name: "Streaming",
      type: "select",
      builtin_key: "",
      parent_id: "10",
      enabled: true,
      config: {},
      rule_set_ids: [12, 13, 11],
    },
    {
      id: "1",
      name: "Proxy",
      type: "select",
      builtin_key: "proxy",
      enabled: true,
      config: {},
      rule_set_ids: [],
    },
    {
      id: "34",
      name: "Final",
      type: "select",
      builtin_key: "final",
      enabled: true,
      config: {},
      rule_set_ids: [],
    },
    {
      id: "2",
      name: "Direct",
      type: "select",
      builtin_key: "direct",
      enabled: true,
      config: {},
      rule_set_ids: [13],
    },
    {
      id: "35",
      name: "Auto",
      type: "url-test",
      builtin_key: "auto",
      enabled: true,
      config: { hidden: true },
      rule_set_ids: [],
    },
  ];
  await page.route(/\/v1\/admin\/subscribe\/rule-set\/list\b/, (route) =>
    route.fulfill({
      json: { code: 200, data: { list: rules, total: rules.length } },
    })
  );
  await page.route(/\/v1\/admin\/subscribe\/proxy-group\/list\b/, (route) =>
    route.fulfill({
      json: { code: 200, data: { list: groups, total: groups.length } },
    })
  );
  await signInFixture(page, baseURL);
  await page.goto("/dashboard/subscribe/proxy-groups");
  await page.getByRole("button", { name: "Expand group", exact: true }).click();
}

test("proxy group separators span the scrollable table and distinguish nested rows by color", async ({
  page,
  baseURL,
}) => {
  await openGroupTree(page, baseURL!);
  const table = page.locator("div.overflow-x-auto.rounded-lg");
  const rowFor = (name: string) =>
    page
      .getByRole("group", { name, exact: true })
      .locator("xpath=ancestor::div[@style][1]");
  await expect(
    rowFor("Media").locator('[data-slot="group-leaf-indicator"]')
  ).toHaveCount(0);
  for (const name of ["Auto", "Direct", "Proxy", "Final", "Streaming"]) {
    await expect(
      rowFor(name).locator('[data-slot="group-leaf-indicator"]')
    ).toBeVisible();
  }
  const rootNames = ["Auto", "Direct", "Proxy", "Media", "Final"];
  await expect(
    page.getByRole("button", { name: /Reorder (Auto|Direct|Proxy|Final)$/ })
  ).toHaveCount(0);
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    const rootRows = await Promise.all(
      rootNames.map(async (name) => {
        const group = page.getByRole("group", { name, exact: true });
        const box = (await group.boundingBox())!;
        return { name, top: box.y };
      })
    );
    expect(rootRows.map((row) => row.name)).toEqual(rootNames);
    expect(rootRows.map((row) => row.top)).toEqual(
      [...rootRows.map((row) => row.top)].sort((a, b) => a - b)
    );
    const tableWidth = await table
      .locator(":scope > div")
      .evaluate((node) => Math.round(node.getBoundingClientRect().width));
    for (const name of rootNames) {
      const row = page
        .getByRole("group", { name, exact: true })
        .locator("xpath=ancestor::div[@style][1]/..");
      await expect(row).toHaveClass(/border-b/);
      const metrics = await row.evaluate((node) => ({
        rowWidth: Math.round(node.getBoundingClientRect().width),
        borderWidth: getComputedStyle(node).borderBottomWidth,
      }));
      expect(metrics.borderWidth).toBe("1px");
      expect(metrics.rowWidth).toBe(tableWidth);
    }
    const childRow = page
      .getByRole("group", { name: "Streaming", exact: true })
      .locator("xpath=ancestor::div[@style][1]/..");
    await expect(childRow).toHaveClass(/bg-default-50\/40/);
    await expect(childRow).not.toHaveClass(/border-b/);
    if (width < tableWidth) {
      expect(
        await table.evaluate((node) => node.scrollWidth)
      ).toBeGreaterThanOrEqual(tableWidth);
    }
  }
});

test("desktop binding summaries show the first bound name and reveal the ordered list on hover", async ({
  page,
  baseURL,
}) => {
  await openGroupTree(page, baseURL!);
  const summary = page.getByRole("button", {
    name: "Rule sets for Streaming (3)",
  });
  const first = summary.getByText(firstRuleName, { exact: true });
  await expect(first).toHaveCSS("white-space", "nowrap");
  await expect(first).toHaveCSS("text-overflow", "ellipsis");
  expect(await first.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(
    true
  );
  const more = summary.getByText("+2", { exact: true });
  await expect(more).toBeVisible();
  await expect(summary).not.toContainText(/Office|LAN/);
  await expect(
    page.getByRole("button", { name: "Rule sets for Direct (1)" })
  ).toHaveText("Office");
  await expect(
    page.getByText("No rule sets", { exact: true }).first()
  ).toBeVisible();
  await expect(page.getByText("MATCH", { exact: true })).toBeVisible();

  await more.hover();
  const tooltip = page.getByRole("tooltip");
  await expect(tooltip).toBeVisible();
  await expect(tooltip.getByRole("listitem")).toHaveText(bindingOrder);
});

test.describe("mobile binding summaries", () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 812 } });

  test("the total beside a child group opens its ordered list on tap", async ({
    page,
    baseURL,
  }) => {
    await openGroupTree(page, baseURL!);
    const label = "Rule sets for Streaming (3)";
    const total = page.getByRole("button", { name: label });
    await expect(total).toHaveText("3");
    await expect(total).toBeInViewport({ ratio: 1 });
    await expect(page.getByText(firstRuleName, { exact: true })).toHaveCount(0);
    await expect(page.getByText("+2", { exact: true })).toHaveCount(0);
    await expect(page.getByText("0", { exact: true }).first()).toBeVisible();

    await total.tap();
    const dialog = page.getByRole("dialog", { name: label });
    await expect(dialog).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByRole("listitem")).toHaveText(bindingOrder);
    await page.touchscreen.tap(4, 4);
    await expect(dialog).toBeHidden();
  });
});

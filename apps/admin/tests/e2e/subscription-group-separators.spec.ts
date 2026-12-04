import { expect, test } from "@playwright/test";
import {
  mockLayoutApi,
  signInFixture,
} from "../../../../tests/e2e/layout.fixtures";

test("proxy group separators span the scrollable table and distinguish nested rows by color", async ({
  page,
  baseURL,
}) => {
  await mockLayoutApi(page);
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
      rule_set_ids: [],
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
      rule_set_ids: [],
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
    route.fulfill({ json: { code: 200, data: { list: [], total: 0 } } })
  );
  await page.route(/\/v1\/admin\/subscribe\/proxy-group\/list\b/, (route) =>
    route.fulfill({
      json: { code: 200, data: { list: groups, total: groups.length } },
    })
  );
  await signInFixture(page, baseURL!);
  await page.goto("/dashboard/subscribe/proxy-groups");

  const table = page.locator("div.overflow-x-auto.rounded-lg");
  await expect(
    page.getByRole("group", { name: "Auto", exact: true })
  ).toBeVisible();
  await page.getByRole("button", { name: "Expand all", exact: true }).click();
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

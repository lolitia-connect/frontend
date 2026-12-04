import { expect, test } from "@playwright/test";
import {
  mockLayoutApi,
  signInFixture,
} from "../../../../tests/e2e/layout.fixtures";

test("rule sets referenced by proxy groups cannot be deleted", async ({
  page,
  baseURL,
}) => {
  await mockLayoutApi(page);
  const records = [
    {
      id: "1",
      name: "Media",
      type: "list",
      enabled: true,
      url: "https://example.test/media.list",
      rules: [],
    },
  ];
  const groups = [
    { id: "1", name: "Media", rule_set_ids: [1] },
    { id: "2", name: "Streaming", rule_set_ids: [1] },
  ];
  await page.route(/\/v1\/admin\/subscribe\/rule-set\/list\b/, (route) =>
    route.fulfill({
      json: { code: 200, data: { list: records, total: records.length } },
    })
  );
  await page.route(/\/v1\/admin\/subscribe\/proxy-group\/list\b/, (route) =>
    route.fulfill({
      json: { code: 200, data: { list: groups, total: groups.length } },
    })
  );
  await page.route(/\/v1\/admin\/subscribe\/rule-set$/, (route) => {
    const body = route.request().postDataJSON();
    if (route.request().method() === "DELETE") {
      const index = records.findIndex((record) => record.id === body.id);
      if (index >= 0) records.splice(index, 1);
    }
    return route.fulfill({ json: { code: 200, data: {} } });
  });
  await signInFixture(page, baseURL!);
  await page.goto("/dashboard/subscribe/rule-sets");

  const row = page.getByRole("row").filter({ hasText: "Media" });
  await expect(row).toContainText("Media, Streaming");
  const deleteButton = row.getByRole("button", { name: /cannot be deleted/ });
  await expect(deleteButton).toBeDisabled();
  await deleteButton.click({ force: true });
  await expect(records).toHaveLength(1);

  groups.forEach((group) => {
    group.rule_set_ids = [];
  });
  await page.reload();
  const unreferencedRow = page.getByRole("row").filter({ hasText: "Media" });
  const enabledDelete = unreferencedRow.getByRole("button", {
    name: "Delete",
    exact: true,
  });
  await expect(enabledDelete).toBeEnabled();
  await enabledDelete.click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(records).toHaveLength(0);
});

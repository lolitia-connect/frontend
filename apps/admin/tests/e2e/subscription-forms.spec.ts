import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import {
  account,
  expectNoPageOverflow,
  mockLayoutApi,
  signInFixture,
} from "../../../../tests/e2e/layout.fixtures";

test.use({ reducedMotion: "reduce" });

const gb = 1024 ** 3;

async function openClientTemplates(page: Page, baseURL: string) {
  await mockLayoutApi(page);
  await signInFixture(page, baseURL);
  await page.goto("/dashboard/subscribe");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Add Client" });
  await sheet.getByRole("tab", { name: "Templates" }).click();
  return sheet;
}

test("client template field help opens from the padded trigger and keeps lists inside a solid tooltip", async ({
  page,
  baseURL,
}) => {
  await page.route(
    "https://cdn.jsdelivr.net/npm/monaco-editor@*/min/vs/loader.js",
    (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: "window.require = Object.assign(() => {}, { config() {} });",
      })
  );
  const sheet = await openClientTemplates(page, baseURL!);
  for (const [theme, width] of [
    ["dark", 1440],
    ["light", 375],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate((value) => {
      document.documentElement.classList.remove("dark", "light");
      document.documentElement.setAttribute("data-theme", value);
    }, theme);

    for (const name of ["URL Scheme template", "Go Template Syntax"]) {
      const trigger = sheet.getByRole("button", { name, exact: true });
      await trigger.hover({ position: { x: 2, y: 2 } });
      const tooltip = page.getByRole("tooltip").filter({ hasText: name });
      await expect(tooltip).toBeVisible();
      const bounds = (await tooltip.boundingBox())!;
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
      expect(
        await tooltip.evaluate((node) => {
          const context = document.createElement("canvas").getContext("2d")!;
          context.fillStyle = getComputedStyle(node).backgroundColor;
          context.fillRect(0, 0, 1, 1);
          return context.getImageData(0, 0, 1, 1).data[3];
        })
      ).toBe(255);
      for (const list of await tooltip.getByRole("list").all()) {
        await expect(list).toHaveCSS("list-style-type", "disc");
        expect(
          await list.evaluate((node) => {
            const item = node.querySelector("li")!;
            return (
              item.getBoundingClientRect().left -
              node.getBoundingClientRect().left
            );
          })
        ).toBeGreaterThanOrEqual(12);
      }
      await page.mouse.move(0, 0);
      await expect(tooltip).toBeHidden();
    }
  }

  const field = sheet.getByRole("textbox", { name: "URL Scheme", exact: true });
  await field.focus();
  await page.keyboard.press("Shift+Tab");
  await expect(
    sheet.getByRole("button", { name: "URL Scheme template" })
  ).toBeFocused();
  await expect(
    page.getByRole("tooltip").filter({ hasText: "URL Scheme template" })
  ).toBeVisible();
});

test("client settings actions fit below the title on a narrow screen", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await mockLayoutApi(page);
  await signInFixture(page, baseURL!);
  await page.goto("/dashboard/subscribe");
  const title = page.getByRole("heading", { name: "Client Management" });
  await expect(title).toBeVisible();
  const repo = page.getByRole("link", { name: "Template Repo" });
  const add = page.getByRole("button", { name: "Add", exact: true });
  const linkBox = (await repo.boundingBox())!;
  const addBox = (await add.boundingBox())!;
  expect(addBox.y).toBeGreaterThanOrEqual(linkBox.y + linkBox.height);
  expect(addBox.x + addBox.width).toBeLessThanOrEqual(320);
  await add.click();
  await expect(page.getByRole("dialog", { name: "Add Client" })).toBeVisible();
});

test("client template editor fills the viewport and returns to the sheet with its draft and undo history", async ({
  page,
  baseURL,
}) => {
  const monacoDirectory = dirname(
    createRequire(import.meta.url).resolve("monaco-editor/package.json")
  );
  await page.route(
    "https://cdn.jsdelivr.net/npm/monaco-editor@*/min/vs/**",
    (route) => {
      const asset = new URL(route.request().url()).pathname.split(
        "/min/vs/"
      )[1]!;
      return route.fulfill({
        headers: { "access-control-allow-origin": "*" },
        path: resolve(monacoDirectory, "min", "vs", asset),
      });
    }
  );
  await page.setViewportSize({ width: 1280, height: 800 });
  const sheet = await openClientTemplates(page, baseURL!);
  const editor = page.locator(".monaco-editor");
  await expect(editor).toBeVisible({ timeout: 20_000 });
  const inlineHeight = (await editor.boundingBox())!.height;
  const editorBackground = await editor.evaluate((node) => {
    const sample = document.createElement("span");
    sample.style.backgroundColor = "var(--background)";
    node.append(sample);
    const color = getComputedStyle(sample).backgroundColor;
    sample.remove();
    return color;
  });
  await expect(editor.locator(".sticky-widget")).toHaveCSS(
    "background-color",
    editorBackground
  );
  await expect(editor.locator(".sticky-widget")).toHaveCSS(
    "background-color",
    editorBackground
  );
  await expect
    .poll(async () =>
      editor.locator(".sticky-widget").evaluate((node) => {
        const styles = getComputedStyle(node, "::after");
        return [styles.backgroundColor, styles.left, styles.width];
      })
    )
    .toEqual([editorBackground, "100%", "14px"]);
  for (const part of [
    ".editor-scrollable > .scrollbar.vertical",
    ".editor-scrollable > .scrollbar.horizontal",
  ]) {
    await expect(editor.locator(part)).toHaveCSS(
      "background-color",
      "rgba(0, 0, 0, 0)"
    );
  }
  await sheet.getByRole("button", { name: "Enter fullscreen" }).click();
  const fullscreen = page.getByRole("dialog", { name: "Go Template Editor" });
  await expect(fullscreen).toBeVisible();
  expect(await fullscreen.boundingBox()).toEqual({
    x: 0,
    y: 0,
    width: 1280,
    height: 800,
  });

  const lines = editor.locator(".view-lines");
  await lines.click();
  await page.keyboard.insertText("templateDraft");
  await expect(lines).toHaveText("templateDraft");
  await page.keyboard.press("Escape");
  await expect(fullscreen).toBeHidden();
  await expect(sheet).toBeVisible();
  await expect(lines).toHaveText("templateDraft");
  await expect
    .poll(async () => (await editor.boundingBox())?.height)
    .toBe(inlineHeight);

  await sheet.getByRole("button", { name: "Enter fullscreen" }).click();
  await fullscreen.getByRole("button", { name: "Exit fullscreen" }).click();
  await expect(fullscreen).toBeHidden();
  await expect(sheet).toBeVisible();
  await expect
    .poll(async () => (await editor.boundingBox())?.height)
    .toBe(inlineHeight);
  await lines.click();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(lines).toHaveText("");
});

test("built-in outlets only offer Edit and retain multiple rule set bindings", async ({
  page,
  baseURL,
}) => {
  await mockLayoutApi(page);
  const rules = [
    { id: "11", name: "LAN" },
    { id: "12", name: "Office" },
  ];
  const groups = [
    { id: "1", name: "Renamed proxy", builtin_key: "proxy" },
    { id: "2", name: "Renamed direct", builtin_key: "direct" },
    { id: "3", name: "Media", builtin_key: "" },
  ].map((group) => ({
    ...group,
    enabled: true,
    type: "select",
    rule_set_ids: [] as number[],
  }));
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
  await page.route(/\/v1\/admin\/subscribe\/proxy-group$/, (route) => {
    const { id, rule_set_ids } = route.request().postDataJSON();
    const group = groups.find((item) => item.id === id)!;
    group.rule_set_ids = rule_set_ids;
    return route.fulfill({ json: { code: 200, data: group } });
  });
  await signInFixture(page, baseURL!);
  await page.goto("/dashboard/subscribe/proxy-groups");

  for (const name of ["Renamed proxy", "Renamed direct"]) {
    const actions = page.getByRole("group", { name, exact: true });
    await expect(
      actions.getByRole("button", { name: "Edit", exact: true })
    ).toBeVisible();
    await expect(actions.getByRole("switch")).toHaveCount(0);
    await expect(
      actions.getByRole("button", { name: /add child|delete/i })
    ).toHaveCount(0);
  }
  const media = page.getByRole("group", { name: "Media", exact: true });
  await expect(media.getByRole("switch")).toBeVisible();
  await expect(media.getByRole("button", { name: /add child/i })).toBeVisible();
  const actionHeight = await page
    .getByRole("button", { name: "Add", exact: true })
    .evaluate((button) => getComputedStyle(button).height);
  for (const button of [
    ...(await media.getByRole("button").all()),
    page.getByRole("button", { name: "Expand all", exact: true }),
    page.getByRole("button", { name: "Collapse all", exact: true }),
  ]) {
    await expect(button).toHaveCSS("height", actionHeight);
  }

  const edit = page
    .getByRole("group", { name: "Renamed direct", exact: true })
    .getByRole("button", { name: "Edit" });
  await edit.click();
  const dialog = page.getByRole("dialog", { name: /edit group/i });
  const picker = dialog.getByRole("button", { name: /bound rule sets/i });
  const removeLAN = dialog.getByRole("button", {
    name: "Remove LAN",
    exact: true,
  });
  const removeOffice = dialog.getByRole("button", {
    name: "Remove Office",
    exact: true,
  });
  const save = dialog.getByRole("button", { name: "Save", exact: true });
  await picker.click();
  for (const rule of rules) {
    await page.getByRole("option", { name: rule.name, exact: true }).click();
  }
  await page.keyboard.press("Escape");
  await expect(removeLAN).toBeVisible();
  await expect(removeOffice).toBeVisible();
  await save.click();
  await expect(dialog).toHaveCount(0);
  expect(groups[1]?.rule_set_ids).toEqual([11, 12]);
  await edit.click();
  await removeLAN.click();
  await expect(removeLAN).toHaveCount(0);
  await expect(picker).toHaveAttribute("aria-expanded", "false");
  await picker.click();
  await expect(
    page.getByRole("option", { name: "LAN", exact: true })
  ).not.toHaveAttribute("aria-selected", "true");
  await expect(
    page.getByRole("option", { name: "Office", exact: true })
  ).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Escape");
  await save.click();
  await expect(dialog).toHaveCount(0);
  expect(groups[1]?.rule_set_ids).toEqual([12]);
  await edit.click();
  await removeOffice.press("Enter");
  await expect(picker).toBeFocused();
  await expect(picker).toHaveText("Select rule sets");
});
test("special group roles stay pinned and group type fields save their active parameters", async ({
  page,
  baseURL,
}) => {
  await mockLayoutApi(page);
  const groups = [
    {
      id: "8",
      name: "Auto",
      type: "url-test",
      builtin_key: "auto",
      config: { hidden: true, idle_timeout: 900 },
    },
    {
      id: "7",
      name: "Regular",
      type: "select",
      builtin_key: "",
      config: { default: "Existing outlet" },
    },
    {
      id: "9",
      name: "Final",
      type: "select",
      builtin_key: "final",
      config: {},
    },
  ].map((group) => ({ ...group, enabled: true, rule_set_ids: [] }));
  await page.route(/\/v1\/admin\/subscribe\/proxy-group\/list\b/, (route) =>
    route.fulfill({
      json: { code: 200, data: { list: groups, total: groups.length } },
    })
  );
  await page.route(/\/v1\/admin\/subscribe\/proxy-group$/, (route) => {
    const body = route.request().postDataJSON();
    Object.assign(groups.find((g) => g.id === body.id)!, body);
    return route.fulfill({ json: { code: 200, data: body } });
  });
  await signInFixture(page, baseURL!);
  await page.goto("/dashboard/subscribe/proxy-groups");
  const edit = (name: string) =>
    page
      .getByRole("group", { name, exact: true })
      .getByRole("button", { name: "Edit", exact: true })
      .click();
  const dialog = page.getByRole("dialog");
  const type = dialog.getByRole("button", { name: /Type/ });
  await edit("Auto");
  await expect(type).toBeDisabled();
  const hideGroup = dialog.getByRole("switch", {
    name: "Hide group",
    exact: true,
  });
  await expect(hideGroup).toBeChecked();
  await expect(
    dialog.getByLabel(/idle timeout|interrupt existing/i)
  ).toHaveCount(0);
  await dialog.getByText("Hide group", { exact: true }).click();
  await expect(hideGroup).not.toBeChecked();
  await dialog
    .getByRole("spinbutton", { name: "Tolerance (ms)", exact: true })
    .fill("85");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(groups[0]?.config).toMatchObject({
    hidden: false,
    tolerance: 85,
    idle_timeout: 900,
  });
  await expect(
    page.getByRole("button", { name: /Reorder (Auto|Final)$/ })
  ).toHaveCount(0);
  await edit("Regular");
  await expect(
    dialog.getByLabel(/default outbound|interrupt existing/i)
  ).toHaveCount(0);
  await type.click();
  await page.getByRole("option", { name: "URL test", exact: true }).click();
  await dialog
    .getByRole("spinbutton", { name: "Tolerance (ms)", exact: true })
    .fill("90");
  await type.click();
  await page.getByRole("option", { name: "Load balance", exact: true }).click();
  await expect(dialog.getByText(/sing-box/i)).toHaveCount(0);
  await expect(
    dialog.getByRole("spinbutton", { name: "Tolerance (ms)", exact: true })
  ).toHaveCount(0);
  await dialog.getByRole("button", { name: /Balancing strategy/ }).click();
  await page.getByRole("option", { name: "round-robin", exact: true }).click();
  await dialog
    .getByRole("spinbutton", { name: "Test interval (seconds)", exact: true })
    .fill("120");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(groups[1]).toMatchObject({
    type: "load-balance",
    config: { interval: 120, strategy: "round-robin" },
  });
  expect(groups[1]?.config).not.toHaveProperty("tolerance");
  await edit("Regular");
  await expect(
    dialog.getByRole("button", { name: /Balancing strategy/ })
  ).toHaveText("round-robin");
});

test("dragging group branches and keyboard sorting children persist only sibling order", async ({
  page,
  baseURL,
}) => {
  await mockLayoutApi(page);
  const groups = [
    { id: "1", name: "Media", parent_id: undefined },
    { id: "3", name: "Films", parent_id: "1" },
    { id: "4", name: "Sports", parent_id: "1" },
    { id: "2", name: "Games", parent_id: undefined },
  ];
  const orders: Record<string, string[]> = {
    root: ["1", "2"],
    "1": ["3", "4"],
  };
  const writes: { parent_id?: string; ids: string[] }[] = [];
  await page.route(/\/v1\/admin\/subscribe\/proxy-group\/list\b/, (route) => {
    const ids = orders.root!.flatMap((id) => [id, ...(orders[id] ?? [])]);
    return route.fulfill({
      json: {
        code: 200,
        data: {
          total: ids.length,
          list: ids.map((id) => ({
            ...groups.find((g) => g.id === id),
            enabled: true,
            rule_set_ids: [],
          })),
        },
      },
    });
  });
  await page.route(/\/v1\/admin\/subscribe\/proxy-group\/sort$/, (route) => {
    const body = route.request().postDataJSON();
    writes.push(body);
    orders[body.parent_id ?? "root"] = body.ids;
    return route.fulfill({ json: { code: 200 } });
  });
  await signInFixture(page, baseURL!);
  await page.goto("/dashboard/subscribe/proxy-groups");
  const handle = (name: string) =>
    page.getByRole("button", { name: `Reorder ${name}`, exact: true });
  const expand = () =>
    page.getByRole("button", { name: "Expand all", exact: true }).click();
  await handle("Media").waitFor();
  await expand();
  const drag = async (from: string, to: string) => {
    const a = (await handle(from).boundingBox())!;
    const b = (await handle(to).boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 });
    await page.mouse.up();
  };
  await drag("Media", "Games");
  await expect.poll(() => writes[0]).toEqual({ ids: ["2", "1"] });
  await expect(handle("Films")).toBeEnabled();
  await handle("Films").focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Space");
  await expect
    .poll(() => writes[1])
    .toEqual({ parent_id: "1", ids: ["4", "3"] });
  await expect(handle("Films")).toBeEnabled();
  await drag("Films", "Games");
  await page.reload();
  await handle("Media").waitFor();
  await expand();
  await expect(page.getByRole("button", { name: /^Reorder / })).toHaveCount(4);
  expect(
    await page
      .getByRole("button", { name: /^Reorder / })
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("aria-label")))
  ).toEqual([
    "Reorder Games",
    "Reorder Media",
    "Reorder Sports",
    "Reorder Films",
  ]);
  expect(writes).toHaveLength(2);
});

async function openRuleSets(page: Page, baseURL: string, language = "en-US") {
  await mockLayoutApi(page);
  const records = [
    {
      id: "1",
      name: "Legacy",
      type: "custom-template-tag",
      enabled: true,
      url: `https://example.test/${"rules/".repeat(60)}domains.yaml`,
      behavior: "domain",
      format: "yaml",
      interval: 7200,
      rules: [] as string[],
    },
  ];
  await page.route(/\/v1\/admin\/subscribe\/rule-set\/list\b/, (route) =>
    route.fulfill({
      json: { code: 200, data: { list: records, total: records.length } },
    })
  );
  await page.route(/\/v1\/admin\/subscribe\/rule-set$/, (route) => {
    const body = route.request().postDataJSON();
    body.type ||= "list";
    if (route.request().method() === "POST")
      records.push({ ...body, id: String(records.length + 1) });
    else Object.assign(records.find((record) => record.id === body.id)!, body);
    return route.fulfill({ json: { code: 200, data: body } });
  });
  await signInFixture(page, baseURL, language);
  await page.goto("/dashboard/subscribe/rule-sets");
  return records;
}

test("rule set source tabs preserve drafts and save only the selected source", async ({
  page,
  baseURL,
}) => {
  const records = await openRuleSets(page, baseURL!);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("textbox", { name: "Type", exact: true })
  ).toHaveCount(0);
  const remote = dialog.getByRole("tab", {
    name: "Remote source (http)",
    exact: true,
  });
  const local = dialog.getByRole("tab", {
    name: "Local rules (inline)",
    exact: true,
  });
  const url = dialog.getByRole("textbox", { name: "Remote URL" });
  const entries = dialog.getByRole("textbox", { name: /Rule entries/ });
  const format = dialog.getByRole("textbox", { name: "File format" });
  const behavior = dialog.getByRole("button", { name: /Behavior/ });
  const interval = dialog.getByRole("spinbutton");
  const save = dialog.getByRole("button", { name: "Save", exact: true });
  const address = "https://example.test/private.list";
  const rules = ["DOMAIN-SUFFIX,home.test", "IP-CIDR,10.0.0.0/8"];
  await expect(remote).toHaveAttribute("aria-selected", "true");
  await expect(behavior).toHaveText("classical");
  await dialog
    .getByRole("textbox", { name: "Name", exact: true })
    .fill("Private");
  await url.fill("   ");
  await save.click();
  await expect(url).toBeFocused();
  await url.fill(address);
  await expect(format).toHaveValue("text");
  await expect(entries).toBeHidden();
  await local.click();
  await expect(behavior).toHaveText("classical");
  await expect(url).toBeHidden();
  await expect(format).toBeHidden();
  await expect(interval).toBeHidden();
  await entries.fill(` ${rules[0]}\n\n${rules[1]} `);
  await remote.click();
  await expect(url).toHaveValue(address);
  await local.click();
  await expect(entries).toHaveValue(` ${rules[0]}\n\n${rules[1]} `);
  await save.click();
  await expect(dialog).toHaveCount(0);
  expect(records[1]).toMatchObject({
    url: "",
    rules,
    format: "",
    interval: 0,
    behavior: "classical",
  });

  const row = page.getByRole("row").filter({ hasText: "Private" });
  await expect(row).toContainText("2 rules");
  const edit = row.getByRole("button", { name: "Edit", exact: true });
  await edit.click();
  await expect(local).toHaveAttribute("aria-selected", "true");
  await expect(entries).toHaveValue(rules.join("\n"));
  await remote.click();
  await expect(url).toBeEmpty();
  await url.fill(address);
  await save.click();
  await expect(dialog).toHaveCount(0);
  expect(records[1]).toMatchObject({
    url: address,
    rules: [],
    format: "text",
    interval: 86_400,
  });
  await expect(row).toContainText("Remote source");
  await edit.click();
  await expect(remote).toHaveAttribute("aria-selected", "true");
  await local.click();
  await expect(entries).toBeEmpty();
});

test.describe("Chinese rule set list", () => {
  test.use({ locale: "zh-CN" });

  test("rule set actions fit their Chinese labels and the basic behavior field updates the list", async ({
    page,
    baseURL,
  }) => {
    const records = await openRuleSets(page, baseURL!, "zh-CN");
    const row = page.getByRole("row").filter({ hasText: "Legacy" });
    const edit = row.getByRole("button", { name: "编辑", exact: true });
    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 800 });
      const actionHeight = await page
        .getByRole("button", { name: "添加", exact: true })
        .evaluate((button) => getComputedStyle(button).height);
      for (const button of [
        edit,
        row.getByRole("button", { name: "删除", exact: true }),
      ]) {
        await expect(button).toHaveCSS("height", actionHeight);
        await button.scrollIntoViewIfNeeded();
        const metrics = await button.evaluate((element) => {
          const text = document
            .createTreeWalker(element, NodeFilter.SHOW_TEXT)
            .nextNode()!;
          const range = document.createRange();
          range.selectNodeContents(text);
          const label = range.getBoundingClientRect();
          const bounds = element.getBoundingClientRect();
          return {
            lines: range.getClientRects().length,
            fits: label.left >= bounds.left && label.right <= bounds.right,
          };
        });
        expect(metrics).toEqual({ lines: 1, fits: true });
      }
      await expectNoPageOverflow(page);
    }
    await edit.click();
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("textbox", { name: "类型", exact: true })
    ).toHaveCount(0);
    const behavior = dialog.getByRole("button", { name: /行为/ });
    await expect(behavior).toHaveText("domain");
    await dialog.getByRole("tab", { name: "本地规则" }).click();
    await expect(behavior).toHaveText("classical");
    await dialog.getByRole("tab", { name: "网络来源" }).click();
    await expect(behavior).toHaveText("domain");
    await behavior.click();
    await page.getByRole("option", { name: "ipcidr", exact: true }).click();
    await dialog.getByRole("button", { name: "保存", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    expect(records[0]).toMatchObject({
      type: "custom-template-tag",
      behavior: "ipcidr",
      format: "yaml",
      interval: 7200,
    });
    await expect(row.getByText("ipcidr", { exact: true })).toBeVisible();
  });
});

const subscription = {
  id: "subscription-1",
  user_id: account.id,
  subscribe_id: "plan-1",
  subscribe: { id: "plan-1", name: "Monthly plan" },
  traffic: 100 * gb,
  traffic_unlimited: false,
  upload: 10 * gb,
  download: 20 * gb,
  expire_time: 0,
  status: 1,
  token: "test-token",
  short: "test-short",
  created_at: 1_700_000_000,
};

async function openSubscriptions(page: Page, baseURL: string) {
  const writes = await mockLayoutApi(page);
  await page.route(/\/v1\/admin\/user\/list(?:\?|$)/, (route) =>
    route.fulfill({ json: { code: 200, data: { list: [account], total: 1 } } })
  );
  await page.route(/\/v1\/admin\/subscribe\/list(?:\?|$)/, (route) =>
    route.fulfill({
      json: { code: 200, data: { list: [subscription.subscribe], total: 1 } },
    })
  );
  await page.route(/\/v1\/admin\/user\/subscribe(?:\?|$)/, async (route) => {
    if (route.request().method() !== "GET") {
      writes.push({
        path: new URL(route.request().url()).pathname,
        body: route.request().postDataJSON(),
      });
    }
    await route.fulfill({
      json: { code: 200, data: { list: [subscription], total: 1 } },
    });
  });
  await signInFixture(page, baseURL);
  await page.goto("/dashboard/user", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Subscription", exact: true }).click();
  const list = page.getByRole("dialog", { name: /Subscription List/ });
  await expect(list.locator('[role="grid"]')).not.toHaveAttribute(
    "aria-busy",
    "true"
  );
  await expect(
    list.getByRole("button", { name: "Edit", exact: true })
  ).toBeVisible();
  return {
    writes,
    list,
  };
}

test("subscription creation fields align and the date icon stays inside its button", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { list, writes } = await openSubscriptions(page, baseURL!);
  await list.getByRole("button", { name: "Add", exact: true }).click();
  const dialog = page.getByRole("dialog", {
    name: "Create Subscription",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  for (const width of [1440, 375, 320]) {
    await page.setViewportSize({ width, height: 720 });
    await expect(async () => {
      const bounds = await dialog
        .locator('[data-slot="form-item"]:not(.admin-drawer-wide)')
        .evaluateAll((nodes) =>
          nodes.map((node) => node.getBoundingClientRect().width)
        );
      expect(Math.max(...bounds) - Math.min(...bounds)).toBeLessThanOrEqual(1);
      const date = dialog.getByRole("button", { name: /Permanent/ });
      const button = (await date.boundingBox())!;
      const icon = (await date.locator("svg").boundingBox())!;
      expect(icon.y).toBeGreaterThanOrEqual(button.y);
      expect(icon.y + icon.height).toBeLessThanOrEqual(
        button.y + button.height
      );
      expect(icon.x).toBeGreaterThan(button.x + button.width / 2);
    }).toPass();
    await expectNoPageOverflow(page);
    await expect(
      dialog.getByRole("button", { name: "Confirm", exact: true })
    ).toBeInViewport();
  }
  await dialog
    .getByRole("group", { name: "Select Subscription", exact: true })
    .click();
  await page.getByRole("option", { name: "Monthly plan", exact: true }).click();
  await dialog.locator('input[name="traffic"]').fill("200");
  await dialog.locator('input[name="upload"]').fill("5");
  await dialog.locator('input[name="download"]').fill("7");
  await dialog.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(writes.at(-1)?.body).toMatchObject({
    user_id: account.id,
    subscribe_id: "plan-1",
    traffic: 200 * gb,
    upload: 5 * gb,
    download: 7 * gb,
    expired_at: 0,
  });
});

test("editing a subscription retains the drawer and focused input through typing and reopening", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { list, writes } = await openSubscriptions(page, baseURL!);
  const edit = list.getByRole("button", { name: "Edit", exact: true });
  await edit.click();
  const dialog = page.getByRole("dialog", {
    name: "Edit Subscription",
    exact: true,
  });
  const traffic = dialog.locator('input[name="traffic"]');
  await expect(traffic).toHaveValue("100");
  await traffic.click();
  await traffic.press("ControlOrMeta+A");
  await traffic.pressSequentially("125.5");
  await expect(dialog).toBeVisible();
  await expect(traffic).toBeFocused();
  await expect(traffic).toHaveValue("125.5");
  await dialog.locator('input[name="upload"]').fill("12");
  await dialog.locator('input[name="download"]').fill("23");
  await dialog.getByRole("button", { name: /Permanent/ }).click();
  await expect(
    page.getByRole("dialog", { name: "Details", exact: true })
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await edit.click();
  await expect(traffic).toHaveValue("100");
  await dialog.getByRole("switch").press("Space");
  await expect(traffic).toBeDisabled();
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await edit.click();
  await expect(traffic).toBeEnabled();
  await traffic.fill("125.5");
  await dialog.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(writes.at(-1)?.body).toMatchObject({
    user_id: account.id,
    user_subscribe_id: subscription.id,
    subscribe_id: "plan-1",
    traffic: 125.5 * gb,
    traffic_unlimited: false,
    upload: subscription.upload,
    download: subscription.download,
  });
  await expect(list).toBeVisible();
});

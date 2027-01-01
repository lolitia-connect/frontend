import { expect, type Locator, test } from "@playwright/test";
import {
  account,
  expectNoPageOverflow,
  mockLayoutApi,
  servers,
  signInFixture,
} from "../../../../tests/e2e/layout.fixtures";

test("online user pagination stays compact and clipped IPs reveal protocol rows", async ({
  page,
  baseURL,
}) => {
  await mockLayoutApi(page);
  await signInFixture(page, baseURL!, "zh-CN");
  const ipv4 = "192.0.2.1";
  const ipv6 = "2001:0db8:85a3:0000:0000:8a2e:0370:7334";
  const identifier = "long-online-account-identifier@example.test";
  const online = Array.from({ length: 11 }, (_, index) => ({
    subscribe_id: String(index + 1),
    ip: index
      ? [{ protocol: "mieru", ip: `192.0.2.${index + 1}` }]
      : [
          { protocol: "mieru", ip: ipv4 },
          { protocol: "vless", ip: ipv6 },
        ],
  }));
  const server = servers[0]!;
  await page.route("**/v1/admin/server/list?*", (route) =>
    route.fulfill({
      json: {
        code: 200,
        data: {
          list: [{ ...server, status: { ...server.status, online } }],
          total: 1,
        },
      },
    })
  );
  await page.route("**/v1/admin/user/subscribe/detail?*", (route) =>
    route.fulfill({
      json: {
        code: 200,
        data: {
          id: new URL(route.request().url()).searchParams.get("id"),
          user_id: account.id,
          subscribe: { name: "订阅套餐" },
          expire_time: 1_900_000_000,
          upload: 1024,
          download: 2048,
          traffic: 1_000_000_000,
        },
      },
    })
  );
  await page.route("**/v1/admin/user/detail?*", (route) =>
    route.fulfill({
      json: {
        code: 200,
        data: {
          ...account,
          auth_methods: [
            { ...account.auth_methods[0], auth_identifier: identifier },
          ],
        },
      },
    })
  );

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/servers", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "在线用户 (11)" }).click();
  const dialog = page.getByRole("dialog", { name: "在线用户" });
  const pageSize = dialog.getByRole("button", { name: "每页行数" });
  const pageNumber = dialog.getByRole("button", { name: "选择页码" });
  const previous = dialog.getByRole("button", { name: "上一页", exact: true });
  const next = dialog.getByRole("button", { name: "下一页", exact: true });
  const rows = dialog.locator("tbody").getByRole("row");
  const accountLink = rows.first().getByRole("link", { name: identifier });
  const lines = (locator: Locator) =>
    locator.evaluate((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return range.getClientRects().length;
    });
  await expect(accountLink).toBeVisible();
  await expect(dialog.getByText("第 1 页，共 2 页")).toBeVisible();
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const controls = [previous, pageNumber, next];
    if (width === 1440) controls.push(pageSize);
    await expect
      .poll(async () => {
        const boxes = await Promise.all(
          controls.map((control) => control.boundingBox())
        );
        const centers = boxes.map((box) => box!.y + box!.height / 2);
        return Math.max(...centers) - Math.min(...centers);
      })
      .toBeLessThan(2);
    await expect
      .poll(() => lines(dialog.getByText("每页行数", { exact: true })))
      .toBe(1);
    await expect.poll(() => lines(accountLink)).toBe(1);
    await expectNoPageOverflow(page);
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await rows.first().getByRole("link", { name: ipv4, exact: true }).hover();
  const tooltip = page.getByRole("tooltip");
  const addresses = tooltip.getByRole("listitem");
  await expect(addresses).toHaveCount(2);
  await expect(addresses.locator('[data-slot="chip"]')).toHaveText([
    "mieru",
    "vless",
  ]);
  await expect(addresses.nth(0).getByText(ipv4, { exact: true })).toBeVisible();
  const fullIpv6 = addresses.nth(1).getByText(ipv6, { exact: true });
  await expect(fullIpv6).toBeVisible();
  await expect.poll(() => lines(fullIpv6)).toBe(1);

  await expect(rows).toHaveCount(10);
  await next.click();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("192.0.2.11");
  await expect(next).toBeDisabled();
  await pageNumber.click();
  await page.getByRole("option", { name: "1", exact: true }).click();
  await expect(rows).toHaveCount(10);
  await pageSize.click();
  await page.getByRole("option", { name: "20", exact: true }).click();
  await expect(rows).toHaveCount(11);
  await expect(next).toBeDisabled();
});

test("server protocol summaries count only enabled instances and reveal them in order", async ({
  page,
  baseURL,
}) => {
  await mockLayoutApi(page);
  await signInFixture(page, baseURL!);
  const protocols = [
    { type: "mieru", name: "Disabled", id: "1", port: 1111, enable: false },
    {
      type: "mieru",
      name: "Tokyo",
      id: "2",
      port: 45_341,
      enable: true,
      ratio: 1.1,
    },
    { type: "mieru", name: "Osaka", id: "3", port: 45_342, enable: true },
    { type: "vless", id: "edge", port: 443, enable: true },
  ];
  const list = [{ ...servers[0], name: "Japan", protocols }, servers[1]];
  await page.route("**/v1/admin/server/list?*", (route) =>
    route.fulfill({ json: { code: 200, data: { list, total: list.length } } })
  );
  await page.goto("/dashboard/servers");
  const label = "Enabled protocols for Japan (3)";
  const summary = page.getByRole("button", { name: label });
  await expect(summary).toHaveText(/^mieru-Tokyo#2/);
  await expect(summary.locator('[data-slot="chip"]')).toHaveText([
    "1.10x",
    "45341",
    "+2",
  ]);
  await expect(page.getByRole("grid")).not.toContainText(
    /Disabled|Osaka|vless-#edge/
  );
  const expectProtocolList = async (panel: Locator) => {
    const rows = panel.getByRole("listitem");
    await expect(rows).toHaveText([
      /^mieru-Tokyo#2/,
      /^mieru-Osaka#3/,
      /^vless-#edge/,
    ]);
    await expect(panel).not.toContainText("·");
    await expect(rows.locator('[data-slot="chip"]')).toHaveText([
      "1.10x",
      "45341",
      "1.00x",
      "45342",
      "1.00x",
      "443",
    ]);
  };
  const more = summary.getByText("+2", { exact: true });
  await page.getByRole("columnheader", { name: "Protocols" }).hover();
  await more.hover();
  await expectProtocolList(page.getByRole("tooltip"));
  await page.setViewportSize({ width: 375, height: 812 });
  await more.click();
  const dialog = page.getByRole("dialog", { name: label });
  await expectProtocolList(dialog);
  await expect(dialog).toBeInViewport({ ratio: 1 });
  await expectNoPageOverflow(page);
});

test("server details can be opened directly and distinguish running and failed versions", async ({
  page,
  baseURL,
}) => {
  const server = servers[0]!;
  const fullProtocol = {
    ...server.protocols[0]!,
    name: "Editable instance",
    server_key: "test-only",
  };
  const requests: string[] = [];
  const writes = await mockLayoutApi(page);
  await signInFixture(page, baseURL!, "zh-CN");
  await page.route("**/v1/admin/server/protocols?*", (route) =>
    route.fulfill({ json: { code: 200, data: { protocols: [fullProtocol] } } })
  );
  await page.route("**/v1/admin/server/detail?*", (route) => {
    requests.push(new URL(route.request().url()).searchParams.get("id") ?? "");
    return route.fulfill({
      json: {
        code: 200,
        data: {
          ...server,
          last_update_status: "FAILED",
          last_update_version: "v2-attempted",
          last_update_error: "Start failed",
          status: {
            ...server.status,
            version: "v1-running",
            uptime: 90_061,
            status: "warning",
            updated_at: 1_700_000_000_000,
          },
        },
      },
    });
  });
  await page.goto("/dashboard/servers", { waitUntil: "domcontentloaded" });
  const actionHeight = await page
    .getByRole("button", { name: "创建", exact: true })
    .evaluate((button) => getComputedStyle(button).height);
  await page.getByRole("link", { name: server.name, exact: true }).click();
  await expect(page).toHaveURL(`/dashboard/servers/${server.id}`, {
    timeout: 30_000,
  });
  await expect(page.getByText("v1-running", { exact: true })).toBeVisible();
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByText("v1-running", { exact: true })).toBeVisible();
  expect(requests).toEqual([server.id, server.id]);
  await expect(page.getByText("v2-attempted", { exact: true })).toBeVisible();
  await expect(page.getByText("Start failed")).toBeVisible();
  const heartbeat = page.getByText("心跳延迟", { exact: true });
  const update = page.getByText("更新失败", { exact: true });
  await expect(heartbeat).toBeVisible();
  await expect(update).toHaveAttribute("title", "Start failed");
  const heartbeatDot = heartbeat.locator('[aria-hidden="true"]');
  const updateDot = update.locator('[aria-hidden="true"]');
  await expect(updateDot).toBeVisible();
  await expect(updateDot).toHaveCSS(
    "width",
    await heartbeatDot.evaluate((dot) => getComputedStyle(dot).width)
  );
  await expect(updateDot).not.toHaveCSS(
    "background-color",
    await heartbeatDot.evaluate((dot) => getComputedStyle(dot).backgroundColor)
  );
  await expect(page.getByText("1 天 1 小时 1 分钟")).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "CPU" })).toHaveAttribute(
    "aria-valuenow",
    "21.45"
  );
  await expect(page.getByRole("link", { name: "返回服务器列表" })).toHaveCSS(
    "height",
    actionHeight
  );
  for (const name of [
    "刷新数据",
    "编辑",
    "安装",
    "节点配置",
    "更新服务器",
    "删除",
  ]) {
    const action = page.getByRole("button", { name, exact: true });
    await expect(action).toBeVisible();
    await expect(action).toHaveCSS("height", actionHeight);
  }
  await expect(
    page.getByRole("button", { name: "复制", exact: true })
  ).toHaveCount(0);
  await page.getByRole("button", { name: "编辑", exact: true }).click();
  const editor = page.getByRole("dialog", { name: "编辑服务器" });
  await expect(editor).toBeInViewport({ ratio: 1 });
  await expect(editor.getByText(/Editable instance/).first()).toBeVisible();
  await editor.getByRole("button", { name: "取消", exact: true }).click();
  await page.getByRole("button", { name: "更新服务器", exact: true }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "取消", exact: true })
    .click();
  expect(writes.filter((w) => w.path.endsWith("/upgrade"))).toHaveLength(0);
  await page.setViewportSize({ width: 375, height: 812 });
  await expectNoPageOverflow(page);
  await page.getByRole("link", { name: "返回服务器列表" }).click();
  await expect(page).toHaveURL("/dashboard/servers");
});

test("server information includes update results and reflows beside the load card", async ({
  page,
  baseURL,
}) => {
  await mockLayoutApi(page);
  await signInFixture(page, baseURL!);
  await page.route("**/v1/admin/server/detail?*", (route) =>
    route.fulfill({
      json: {
        code: 200,
        data: {
          ...servers[0],
          status: { ...servers[0]!.status, version: "v1-running" },
          last_update_status: "SUCCESS",
          last_update_version: "v1-reported",
        },
      },
    })
  );
  await page.goto(`/dashboard/servers/${servers[0]!.id}`);
  const card = (name: string) =>
    page.locator('[data-slot="card"]').filter({
      has: page.getByRole("heading", { name, exact: true }),
    });
  const info = card("Server information");
  const load = card("System load");
  await expect(info.getByText("v1-reported")).toBeVisible();
  await expect(info.getByText("Updated", { exact: true })).toBeVisible();
  await expect(load.getByRole("progressbar")).toHaveCount(3);
  await expect(load.getByText("21.45%", { exact: true })).toHaveCSS(
    "font-size",
    await info
      .getByText("v1-running")
      .evaluate((el) => getComputedStyle(el).fontSize)
  );
  for (const width of [1440, 768, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expectNoPageOverflow(page);
    const a = (await info.boundingBox())!;
    const b = (await load.boundingBox())!;
    if (width === 1440) {
      expect(b.y).toBeCloseTo(a.y, 0);
      expect(b.x).toBeGreaterThanOrEqual(a.x + a.width);
    } else {
      expect(b.y).toBeGreaterThanOrEqual(a.y + a.height);
    }
  }
});

test("server details show all protocol instances and only this server's nodes in scrollable tables", async ({
  page,
  baseURL,
}) => {
  await mockLayoutApi(page);
  await signInFixture(page, baseURL!);
  const server = servers[0]!;
  const protocol = server.protocols[0]!;
  const protocols = [
    { ...protocol, transport: "tcp", security: "tls" },
    { ...protocol, type: "trojan", name: "Backup", port: 8443, enable: false },
  ];
  const node = {
    id: "7",
    name: "Tokyo edge",
    server_id: server.id,
    protocol: protocol.type,
    protocol_id: protocol.id,
    address: "tokyo.example.test",
    port: 9443,
    enabled: true,
  };
  const list = [node, { ...node, id: "8", server_id: servers[1]!.id }];
  await page.route("**/v1/admin/server/detail?*", (route) =>
    route.fulfill({ json: { code: 200, data: { ...server, protocols } } })
  );
  await page.route("**/v1/admin/server/node/list?*", (route) =>
    route.fulfill({ json: { code: 200, data: { list, total: list.length } } })
  );
  await page.goto(`/dashboard/servers/${server.id}`);
  const instances = page.getByRole("grid", { name: "Protocols" });
  const linked = page.getByRole("grid", { name: "Linked nodes" });
  await expect(instances.getByRole("rowheader")).toHaveText([
    /VLESS.*Long protocol instance name #10/,
    /TROJAN.*Backup #10/,
  ]);
  await expect(instances.getByRole("gridcell")).toHaveText([
    "443",
    "TCP",
    "TLS",
    "1.20×",
    "Enabled",
    "8443",
    "—",
    "—",
    "1.20×",
    "Disabled",
  ]);
  await expect(linked.getByRole("rowheader")).toHaveText([/Tokyo edge\s*#7/]);
  await expect(linked.getByRole("gridcell")).toHaveText([
    /VLESS\s*#10/,
    node.address,
    "9443",
    "Enabled",
  ]);
  await page.setViewportSize({ width: 320, height: 812 });
  await expectNoPageOverflow(page);
  for (const table of [instances, linked]) {
    const scroller = table.locator("..");
    await scroller.evaluate((el) => {
      el.scrollLeft = el.scrollWidth;
    });
    expect(await scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    await table.scrollIntoViewIfNeeded();
    await expect(
      table.getByRole("columnheader", { name: "Status" })
    ).toBeInViewport();
  }
});

test("server details allow deleting during an update and show timeout before retry", async ({
  page,
  baseURL,
}) => {
  await mockLayoutApi(page);
  await signInFixture(page, baseURL!, "zh-CN");
  const server = servers[0]!;
  let waiting = true;
  await page.route("**/v1/admin/server/detail?*", (route) =>
    route.fulfill({
      json: {
        code: 200,
        data: {
          ...server,
          update_pending: waiting,
          last_update_status: waiting ? "PENDING" : "TIMEOUT",
        },
      },
    })
  );
  await page.goto(`/dashboard/servers/${server.id}`);
  const update = page.getByRole("button", { name: "更新服务器", exact: true });
  const remove = page.getByRole("button", { name: "删除", exact: true });
  await expect(update).toBeDisabled();
  await expect(remove).toBeEnabled();
  await remove.click();
  const confirmation = page.getByRole("alertdialog");
  await expect(confirmation.getByText("删除此服务器？")).toBeVisible();
  await confirmation.getByRole("button", { name: "取消", exact: true }).click();

  waiting = false;
  await expect(page.getByText("更新超时", { exact: true })).toBeVisible();
  await expect(update).toBeEnabled();
});

test("batch update confirms once, skips pending servers and preserves partial dispatch results", async ({
  page,
  baseURL,
}) => {
  await mockLayoutApi(page);
  await signInFixture(page, baseURL!, "zh-CN");
  const rows = [
    ...servers,
    { ...servers[0]!, id: "3", name: "Pending", update_pending: true },
  ];
  const sent: string[] = [];
  await page.route("**/v1/admin/server/list?*", (route) =>
    route.fulfill({
      json: { code: 200, data: { list: rows, total: rows.length } },
    })
  );
  await page.route("**/v1/admin/server/upgrade", (route) => {
    const { id } = route.request().postDataJSON();
    sent.push(id);
    return route.fulfill({
      json:
        id === servers[1]!.id
          ? { code: 409, msg: "Server changed" }
          : { code: 200 },
    });
  });
  await page.goto("/dashboard/servers");
  const pending = page.getByRole("row").filter({ hasText: "Pending" });
  await pending.getByRole("button", { name: "更多操作" }).click();
  await expect(
    page.getByRole("menuitem", { name: "更新服务器" })
  ).toBeDisabled();
  await expect(page.getByRole("menuitem", { name: "删除" })).toBeEnabled();
  await page.keyboard.press("Escape");
  const batch = page.getByRole("button", { name: "批量更新服务器" });
  await pending.locator('[data-slot="checkbox-control"]').click();
  await expect(batch).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "删除", exact: true })
  ).toBeEnabled();
  await page.getByRole("checkbox", { name: "全选" }).press("Space");
  await page.setViewportSize({ width: 375, height: 812 });
  await expectNoPageOverflow(page);
  await batch.click();
  await expect(page.getByText(/确认向 2 台服务器下发更新/)).toBeVisible();
  expect(sent).toEqual([]);
  await page.getByRole("button", { name: "确认下发" }).click();
  await expect(
    page.getByText("已下发 1 台，跳过 1 台，失败 1 台。")
  ).toBeVisible();
  expect(sent.sort()).toEqual(servers.map((row) => row.id).sort());
  await expect(page.getByText("Server changed")).toBeVisible();
  await page.getByRole("button", { name: "关闭", exact: true }).click();
  await expect(page.getByText("Server changed")).toHaveCount(0);
});

import { expect, type Page, test } from "@playwright/test";
import {
  expectNoPageOverflow,
  mockLayoutApi,
  servers,
  signInFixture,
} from "../../../../tests/e2e/layout.fixtures";

async function waitForDrawer(page: Page) {
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  // The drawer starts offscreen; clicking a field mid-slide can hit the backdrop.
  await expect
    .poll(() =>
      dialog.evaluate((el) => {
        const { left, right, width } = el.getBoundingClientRect();
        return width > 0 && left >= -1 && right <= innerWidth + 1;
      })
    )
    .toBe(true);
}

async function expectForwardLayout(
  page: Page,
  switchName = "Enable Alyra L4 forwarding"
) {
  const dialog = page.getByRole("dialog");
  const advanced = dialog.getByRole("group", { name: "Advanced settings" });
  const forwarding = dialog.getByRole("switch", { name: switchName });
  const refresh = dialog.getByRole("button", { name: "Refresh forwards" });
  await expect(
    advanced.getByRole("switch", { name: "Set target port manually" })
  ).toBeVisible();
  await expect(
    advanced.getByRole("switch", { name: "Verify Alyra service ID" })
  ).toBeVisible();
  const [group, port, section, forwardingBox, refreshBox] = await Promise.all([
    dialog.getByRole("combobox", { name: "Forward group" }).boundingBox(),
    dialog.getByLabel("Target port", { exact: true }).boundingBox(),
    advanced.boundingBox(),
    forwarding.boundingBox(),
    refresh.boundingBox(),
  ]);
  expect(
    Math.abs(group!.y + group!.height / 2 - port!.y - port!.height / 2)
  ).toBeLessThan(4);
  expect(group!.x + group!.width).toBeLessThan(port!.x);
  expect(section!.y).toBeGreaterThan(port!.y + port!.height);
  expect(refreshBox!.y).toBeLessThan(forwardingBox!.y + forwardingBox!.height);
  expect(refreshBox!.y + refreshBox!.height).toBeGreaterThan(forwardingBox!.y);
  expect(refreshBox!.x + refreshBox!.width).toBeLessThan(forwardingBox!.x);
  await expect(dialog.getByRole("button", { name: /undo/i })).toHaveCount(0);
}

async function mockAlyra(page: Page, baseURL: string) {
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === new URL(baseURL).origin
      ? route.continue()
      : route.abort()
  );
  const writes = await mockLayoutApi(page);
  const bindings: {
    node_id: string;
    api_url: string;
    forward_id: string;
    session_id: string;
    target_port_manual: boolean;
    verify_svc_id: boolean;
  }[] = [];
  const extraWrites: { path: string; body: unknown }[] = [];
  const apiURL = "https://alyra.example.test";
  let groupName = "Games";
  let targetPort = 443;
  let node = {
    id: "1",
    name: "Existing node",
    address: "old.example.test",
    port: 443,
    server_id: "1",
    protocol: "vless",
    protocol_id: "10",
    enabled: true,
    tags: null,
  };
  await page.route(
    /\/v1\/admin\/server\/(alyra\/|node\/(list|update))/,
    async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (route.request().method() !== "GET")
        extraWrites.push({ path, body: route.request().postDataJSON() });
      let data: unknown = {};
      if (path.endsWith("/binding") && route.request().method() === "GET")
        data = { binding: bindings[0], address: node.address, port: node.port };
      if (path.endsWith("/node/update")) {
        const {
          alyra_binding: change,
          name,
          address,
          port,
        } = route.request().postDataJSON();
        node = { ...node, name, address, port };
        if (change?.action === "bind") {
          bindings[0] = {
            node_id: node.id,
            forward_id: change.forward_id,
            session_id: change.session_id,
            api_url: apiURL,
            target_port_manual: bindings[0]?.target_port_manual ?? false,
            verify_svc_id: bindings[0]?.verify_svc_id ?? false,
          };
        } else if (change?.action === "unbind") {
          bindings.length = 0;
        }
        if (bindings[0]) {
          bindings[0].target_port_manual =
            change?.target_port_manual ?? bindings[0].target_port_manual;
          bindings[0].verify_svc_id =
            change?.verify_svc_id ?? bindings[0].verify_svc_id;
          groupName = change?.group_name ?? groupName;
          targetPort = change?.target_port ?? targetPort;
          node.address = "entry.example.test";
          node.port = bindings[0].session_id === "session-2" ? 24_004 : 24_003;
        }
      }
      if (path.endsWith("/node/list")) data = { total: 1, list: [node] };
      if (path.endsWith("/config"))
        data = { api_url: apiURL, has_api_key: true };
      if (path.endsWith("/state"))
        data = {
          api_url: apiURL,
          bindings,
          chains: [{ id: "chain-1", name: "L4 chain" }],
          groups: [
            {
              id: "group-1",
              name: "Entry group",
              listen_host: "entry.example.test",
              port_start: 20_000,
              port_end: 30_000,
            },
          ],
          forwards: [
            {
              id: "l4s-1",
              name: "Available forward",
              chain_id: "chain-1",
              chain_name: "L4 chain",
              protocol: "tcp_udp",
              target_host: "target.example.test",
              target_port: targetPort,
              group_name: groupName,
              proxy_protocol_supported: true,
              proxy_protocol_ready: true,
              proxy_protocol_v2: bindings[0]?.verify_svc_id ?? false,
              include_svc_id: bindings[0]?.verify_svc_id ?? false,
              enabled: true,
              paused: false,
              sessions: [
                {
                  id: "session-1",
                  address: "entry.example.test",
                  port: 24_003,
                  status: "active",
                  group_id: "group-1",
                },
                {
                  id: "session-2",
                  address: "entry.example.test",
                  port: 24_004,
                  status: "active",
                  group_id: "group-1",
                },
              ],
            },
            { id: "two", group_name: " Voice ", enabled: false, sessions: [] },
            { id: "three", group_name: "Voice", enabled: false, sessions: [] },
            {
              id: "other",
              group_name: "Team only",
              team_id: "team-1",
              enabled: false,
              sessions: [],
            },
          ],
        };
      await route.fulfill({ json: { code: 200, msg: "success", data } });
    }
  );
  return {
    writes,
    extraWrites,
    renameRemoteGroup: (name: string) => {
      groupName = name;
    },
  };
}

test("the single full-width settings card opens a right-hand connection sheet", async ({
  page,
  baseURL,
}) => {
  const { extraWrites } = await mockAlyra(page, baseURL!);
  await signInFixture(page, baseURL!);
  await page.goto("/dashboard/nodes", { waitUntil: "domcontentloaded" });
  const card = page.getByRole("button", {
    name: "Alyra connection",
    exact: true,
  });
  const hint = card.getByText(
    "Set the Alyra API address and API key for L4 forwarding."
  );
  await expect(hint).toBeVisible();
  const nodeList = page
    .locator('[data-slot="table"]')
    .filter({ has: page.getByText("Existing node", { exact: true }) });
  await expect(nodeList).toBeVisible();
  const expectFullWidth = () =>
    expect
      .poll(async () => {
        const [cardBox, listBox] = await Promise.all([
          card.boundingBox(),
          nodeList.boundingBox(),
        ]);
        if (!(cardBox && listBox)) return Number.POSITIVE_INFINITY;
        return Math.max(
          Math.abs(cardBox.x - listBox.x),
          Math.abs(cardBox.x + cardBox.width - listBox.x - listBox.width)
        );
      })
      .toBeLessThanOrEqual(1);
  await expectFullWidth();
  const createNode = page.getByRole("button", {
    name: "Create Node",
    exact: true,
  });
  await expect(createNode).toBeVisible();
  const cardBounds = (await card.boundingBox())!;
  expect(cardBounds.y + cardBounds.height).toBeLessThanOrEqual(
    (await createNode.boundingBox())!.y
  );
  await hint.click();
  await waitForDrawer(page);
  const dialog = page.getByRole("dialog", { name: "Alyra connection" });
  const bounds = await dialog.boundingBox();
  expect(bounds!.x).toBeGreaterThan(0);
  expect(Math.round(bounds!.x + bounds!.width)).toBe(
    page.viewportSize()!.width
  );
  await expect(dialog.getByLabel("API address")).toHaveValue(
    "https://alyra.example.test"
  );
  await expect(dialog.getByLabel("API key")).toHaveValue("");
  await dialog.getByLabel("API key").fill("a".repeat(48));
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(extraWrites).toHaveLength(0);

  await page.setViewportSize({ width: 375, height: 812 });
  await expectFullWidth();
  await card.press("Enter");
  await waitForDrawer(page);
  await expectNoPageOverflow(page);
  await expect(dialog.getByLabel("API key")).toHaveValue("");
  await dialog.getByLabel("API key").fill("b".repeat(48));
  await dialog.getByRole("button", { name: "Connect and save" }).click();
  await expect(dialog).toHaveCount(0);
  expect(
    extraWrites.find((item) => item.path.endsWith("/config"))?.body
  ).toEqual({
    api_url: "https://alyra.example.test",
    api_key: "b".repeat(48),
  });
});

test("an unbound node only loads forwards on opt-in and saves normally after switching off", async ({
  page,
  baseURL,
}) => {
  const { extraWrites } = await mockAlyra(page, baseURL!);
  const inventoryRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.endsWith("/alyra/state"))
      inventoryRequests.push(request.url());
  });
  await signInFixture(page, baseURL!);
  await page.goto("/dashboard/nodes", { waitUntil: "domcontentloaded" });
  await page
    .getByRole("row")
    .filter({ hasText: "Existing node" })
    .getByRole("button", { name: "Edit", exact: true })
    .click();
  await waitForDrawer(page);
  const dialog = page.getByRole("dialog");
  const forwarding = dialog.getByText("Enable Alyra L4 forwarding", {
    exact: true,
  });
  const mode = dialog.getByRole("group", {
    name: "Alyra forwarding",
    exact: true,
  });
  await expect(forwarding).toBeVisible();
  await expect(mode).toHaveCount(0);
  expect(inventoryRequests).toHaveLength(0);

  await forwarding.click();
  await mode.click();
  await page
    .getByRole("option", { name: "Create a new forward", exact: true })
    .click();
  await expect(dialog.getByLabel("Target address")).toBeVisible();
  await expect.poll(() => inventoryRequests.length).toBeGreaterThan(0);
  await expectForwardLayout(page);
  const refresh = dialog.getByRole("button", { name: "Refresh forwards" });
  const reads = inventoryRequests.length;
  await refresh.click();
  await expect.poll(() => inventoryRequests.length).toBeGreaterThan(reads);
  expect(extraWrites).toHaveLength(0);
  await forwarding.click();
  await expect(mode).toHaveCount(0);
  await expect(dialog.getByLabel("Target address")).toHaveCount(0);
  await expect(dialog.locator('input[name="address"]')).toHaveValue(
    "old.example.test"
  );
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(extraWrites).toHaveLength(1);
  expect(extraWrites[0]?.body).toMatchObject({
    address: "old.example.test",
    port: 443,
  });
  expect(extraWrites[0]?.body).not.toHaveProperty("alyra_binding");
  expect(extraWrites[0]?.body).not.toHaveProperty("alyra");
});

test("the node editor saves forwarding changes together with node fields and discards drafts on cancel", async ({
  page,
  baseURL,
}) => {
  const { extraWrites, renameRemoteGroup } = await mockAlyra(page, baseURL!);
  await signInFixture(page, baseURL!);
  await page.goto("/dashboard/nodes", { waitUntil: "domcontentloaded" });
  const dialog = page.getByRole("dialog");
  const editNode = async (name: string) => {
    await page
      .getByRole("row")
      .filter({ hasText: name })
      .getByRole("button", { name: "Edit", exact: true })
      .click();
    await waitForDrawer(page);
  };
  const pickForward = async () => {
    await dialog
      .getByText("Enable Alyra L4 forwarding", { exact: true })
      .click();
    await dialog
      .getByRole("group", { name: "Choose an available forward" })
      .click();
    await page.getByRole("option", { name: /Available forward/ }).click();
  };
  const save = async () => {
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(dialog).toHaveCount(0);
  };
  const cancel = async () => {
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toHaveCount(0);
  };
  const name = dialog.locator('input[name="name"]');
  const toggle = dialog.getByRole("switch", {
    name: "Set target port manually",
  });
  const group = dialog.getByRole("combobox", { name: "Forward group" });
  const target = dialog.getByLabel("Target port", { exact: true });

  await editNode("Existing node");
  await pickForward();
  await expect(
    dialog.getByText(
      "The selected forwarding entry will be used when you save."
    )
  ).toBeVisible();
  await cancel();
  expect(extraWrites).toHaveLength(0);

  await editNode("Existing node");
  await expect(
    dialog.getByRole("switch", { name: "Enable Alyra L4 forwarding" })
  ).not.toBeChecked();
  await name.fill("Bound node");
  await pickForward();
  const verify = dialog.getByRole("switch", {
    name: "Verify Alyra service ID",
  });
  await expect(verify).not.toBeChecked();
  await verify.press("Space");
  await save();
  expect(extraWrites[0]?.body).toMatchObject({
    id: "1",
    name: "Bound node",
    alyra_binding: {
      action: "bind",
      forward_id: "l4s-1",
      session_id: "session-1",
      verify_svc_id: true,
    },
  });

  await editNode("Bound node");
  await expect(verify).toBeChecked();
  await expect(dialog.getByText("session-1", { exact: true })).toBeVisible();
  await expect(toggle).not.toBeChecked();
  await expect(group).toHaveValue("Games");
  await expectForwardLayout(page);
  await cancel();
  renameRemoteGroup("Changed in Alyra");
  await editNode("Bound node");
  await expect(group).toHaveValue("Changed in Alyra");
  await dialog.getByRole("group", { name: "Choose an active entry" }).click();
  await page.getByRole("option", { name: /session-2/ }).click();
  await group.click();
  await expect(
    page.getByRole("option", { name: "Voice", exact: true })
  ).toBeVisible();
  await group.fill("New group");
  await group.press("Tab");
  await expect(toggle).toBeFocused();
  await toggle.press("Space");
  await expect(target).toBeEditable();
  await target.fill("7777");
  await verify.press("Space");
  await save();
  expect(extraWrites[1]?.body).toMatchObject({
    id: "1",
    alyra_binding: {
      action: "bind",
      forward_id: "l4s-1",
      session_id: "session-2",
      group_name: "New group",
      target_port_manual: true,
      target_port: 7777,
      verify_svc_id: false,
    },
  });

  await editNode("Bound node");
  await expect(verify).not.toBeChecked();
  await expect(dialog.getByText("session-2", { exact: true })).toBeVisible();
  await expect(toggle).toBeChecked();
  await expect(target).toHaveValue("7777");
  await expect(group).toHaveValue("New group");
  await group.click();
  await group.fill("");
  await group.press("Tab");
  await expect(target).toBeFocused();
  await target.press("Tab");
  await expect(toggle).toBeFocused();
  await toggle.press("Space");
  await expect(target).toHaveValue("443");
  await expect(target).toBeDisabled();
  expect(extraWrites).toHaveLength(2);
  await save();
  expect(extraWrites[2]?.body).toMatchObject({
    id: "1",
    alyra_binding: {
      action: "sync",
      group_name: "",
      target_port_manual: false,
    },
  });

  const forwarding = dialog.getByText("Enable Alyra L4 forwarding", {
    exact: true,
  });
  await editNode("Bound node");
  await expect(
    dialog.getByRole("switch", { name: "Enable Alyra L4 forwarding" })
  ).toBeChecked();
  await forwarding.click();
  await expect(dialog.getByText(/Saving will unlink this node/)).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Refresh forwards" })
  ).toHaveCount(0);
  await expect(group).toHaveCount(0);
  await cancel();
  expect(extraWrites).toHaveLength(3);
  await editNode("Bound node");
  await expect(dialog.getByText("session-2", { exact: true })).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Refresh forwards" })
  ).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Unbind" })).toHaveCount(0);
  await forwarding.click();
  await save();
  expect(extraWrites[3]?.body).toMatchObject({
    id: "1",
    alyra_binding: { action: "unbind" },
  });
  expect(extraWrites.map(({ path }) => path)).toEqual(
    new Array<string>(4).fill("/v1/admin/server/node/update")
  );
});

test("node creation sends forwarding allocation settings without a guessed entry port", async ({
  page,
  baseURL,
}) => {
  const { writes } = await mockAlyra(page, baseURL!);
  const server = servers[0]!;
  await page.route(/\/v1\/admin\/server\/list(?:\?|$)/, (route) =>
    route.fulfill({
      json: {
        code: 200,
        data: {
          total: 1,
          list: [
            {
              ...server,
              protocols: [
                ...server.protocols,
                {
                  ...server.protocols[0],
                  id: "11",
                  name: "Second listener",
                  port: 8443,
                },
              ],
            },
          ],
        },
      },
    })
  );
  await signInFixture(page, baseURL!);
  await page.goto("/dashboard/nodes", { waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("row").filter({ hasText: "Existing node" })
  ).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Create Node", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await waitForDrawer(page);
  await dialog.getByRole("group", { name: /Select server/ }).click();
  await page.getByRole("option", { name: /Tokyo/ }).click();
  await dialog
    .getByText("Sync forwarding when creating this node", { exact: true })
    .click();
  await dialog
    .getByRole("group", { name: "Choose an L4 chain", exact: true })
    .click();
  await page.getByRole("option", { name: "L4 chain", exact: true }).click();
  await dialog
    .getByRole("group", { name: "Choose an entry group", exact: true })
    .click();
  await page.getByRole("option", { name: /Entry group/ }).click();
  await expect(dialog.getByLabel("Entry port (0 = automatic)")).toHaveValue(
    "0"
  );
  const group = dialog.getByRole("combobox", { name: "Forward group" });
  await group.click();
  await expect(page.getByRole("option", { name: "Team only" })).toHaveCount(0);
  await page.getByRole("option", { name: "Voice", exact: true }).click();
  await expect(group).toHaveValue("Voice");
  const targetPort = dialog.getByLabel("Target port", { exact: true });
  await expect(targetPort).toHaveValue("443");
  await dialog.getByRole("group", { name: /Select protocol/ }).click();
  await page.getByRole("option", { name: /Second listener/ }).click();
  await expect(targetPort).toHaveValue("8443");
  await expectForwardLayout(page, "Sync forwarding when creating this node");
  await dialog
    .getByRole("switch", { name: "Verify Alyra service ID" })
    .press("Space");
  const fields = dialog.locator('[data-slot="form-item"]').filter({
    has: page.getByRole("switch", {
      name: "Sync forwarding when creating this node",
    }),
  });
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 812 });
    const [formBox, fieldsBox] = await Promise.all([
      dialog.locator("form").boundingBox(),
      fields.boundingBox(),
    ]);
    expect(fieldsBox!.width).toBeCloseTo(formBox!.width, 0);
  }
  await dialog.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect
    .poll(
      () =>
        writes.find((item) => item.path.endsWith("/server/node/create"))?.body
    )
    .toMatchObject({
      server_id: "1",
      protocol: "vless",
      protocol_id: "11",
      alyra: {
        create: {
          chain_id: "chain-1",
          entry_group_id: "group-1",
          group_name: "Voice",
          protocol: "tcp_udp",
          target_port: 8443,
          requested_port: 0,
          verify_svc_id: true,
        },
      },
    });
});

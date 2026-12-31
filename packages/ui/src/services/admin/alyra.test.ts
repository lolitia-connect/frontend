import { toast } from "@heroui/react";
import request from "@workspace/ui/lib/request";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { bindAlyra, syncAlyra } from "./alyra";
import { updateNode } from "./server";

vi.mock("@heroui/react", () => ({ toast: { danger: vi.fn() } }));
const originalAdapter = request.defaults.adapter;
const message = "Waiting for the receiver. Retry after acknowledgement.";
const node = { id: "8", name: "Landing", address: "entry.test", port: 443 };

beforeEach(() => {
  vi.stubGlobal("window", { i18n: { t: (key: string) => key } });
  request.defaults.adapter = async (config) => ({
    config,
    data: { code: 400, msg: message },
    headers: {},
    status: 200,
    statusText: "OK",
  });
});

afterEach(() => {
  request.defaults.adapter = originalAdapter;
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it("keeps Alyra recovery instructions on node edits and normal localization on unrelated errors", async () => {
  await expect(
    updateNode({ ...node, alyra_binding: { action: "unbind" } })
  ).rejects.toThrow(message);
  expect(toast.danger).toHaveBeenCalledWith(message);
  await expect(updateNode(node)).rejects.toThrow("components:error.400");
});

it("lets the binding and sync controls display actionable errors without duplicate toasts", async () => {
  await expect(
    bindAlyra({
      node_id: node.id,
      forward_id: "f",
      session_id: "s",
      verify_svc_id: true,
    })
  ).rejects.toThrow(message);
  await expect(syncAlyra({ node_id: node.id })).rejects.toThrow(message);
  expect(toast.danger).not.toHaveBeenCalled();
});

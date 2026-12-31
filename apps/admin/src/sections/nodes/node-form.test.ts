import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";
import { buildSchema } from "./node-form";

const t = ((_key: string, fallback: string) => fallback) as TFunction;
const base = {
  name: "Node",
  node_type: "landing",
  server_id: "1",
  protocol: "vless",
  protocol_id: "1",
  address: "",
  port: 0,
  tags: [],
};
const create = {
  chain_id: "chain-1",
  entry_group_id: "group-1",
  protocol: "tcp_udp",
  target_host: "target.example.com",
  target_port: 443,
  requested_port: 0,
};

describe("node forwarding form validation", () => {
  it("keeps the entry address and port required for ordinary nodes", () => {
    expect(buildSchema(t).safeParse(base).success).toBe(false);
    expect(
      buildSchema(t).safeParse({
        ...base,
        address: "entry.example.com",
        port: 443,
      }).success
    ).toBe(true);
  });
  it("allows remote allocation without guessing an entry port", () => {
    expect(
      buildSchema(t).safeParse({ ...base, alyra: { create } }).success
    ).toBe(true);
    const manual = { create: { ...create, target_port_manual: true } };
    expect(buildSchema(t).parse({ ...base, alyra: manual }).alyra).toEqual(
      manual
    );
    expect(
      buildSchema(t).safeParse({
        ...base,
        alyra: { forward_id: "l4s-1", session_id: "session-1" },
      }).success
    ).toBe(true);
  });
  it.each([
    true,
    false,
  ])("preserves explicit verify_svc_id=%s in node and binding payloads", (verify_svc_id) => {
    const schema = buildSchema(t);
    const existing = { forward_id: "f", session_id: "s", verify_svc_id };
    const nested = { create: { ...create, verify_svc_id } };
    for (const alyra of [existing, nested]) {
      expect(schema.parse({ ...base, alyra }).alyra).toEqual(alyra);
    }
    for (const alyra_binding of [
      { action: "create", ...nested },
      { action: "bind", ...existing },
      { action: "sync", ...existing },
    ]) {
      expect(schema.parse({ ...base, alyra_binding }).alyra_binding).toEqual(
        alyra_binding
      );
    }
    expect(
      schema.safeParse({ ...base, alyra: { create, verify_svc_id } }).success
    ).toBe(false);
    expect(
      schema.safeParse({
        ...base,
        alyra_binding: { action: "create", create, verify_svc_id },
      }).success
    ).toBe(false);
    expect(
      schema.safeParse({
        ...base,
        alyra: { ...existing, verify_svc_id: String(verify_svc_id) },
      }).success
    ).toBe(false);
  });
  it("rejects verification on front nodes, including retained policy, but allows switching it off", () => {
    const front = {
      ...base,
      node_type: "front",
      address: "old.example",
      port: 2345,
    };
    const entry = { forward_id: "f", session_id: "s", verify_svc_id: true };
    for (const draft of [
      { alyra: entry },
      { alyra: { create: { ...create, verify_svc_id: true } } },
      {
        alyra_binding: {
          action: "create",
          create: { ...create, verify_svc_id: true },
        },
      },
      { alyra_binding: { action: "bind", ...entry } },
      { alyra_binding: { action: "sync", ...entry } },
    ]) {
      expect(buildSchema(t).safeParse({ ...front, ...draft }).success).toBe(
        false
      );
    }
    const saved = buildSchema(t, true);
    expect(saved.safeParse(front).success).toBe(false);
    expect(
      saved.safeParse({
        ...front,
        alyra_binding: { action: "sync", ...entry, verify_svc_id: false },
      }).success
    ).toBe(true);
    expect(
      saved.safeParse({ ...front, alyra_binding: { action: "unbind" } }).success
    ).toBe(true);
  });
  it("preserves explicit ungrouping and validates manual ports and UTF-8 group names", () => {
    const schema = buildSchema(t);
    const change = {
      action: "sync",
      forward_id: "f",
      session_id: "s",
      group_name: "  ",
      target_port_manual: false,
    };
    expect(
      schema.parse({ ...base, alyra_binding: change }).alyra_binding
    ).toEqual({ ...change, group_name: "" });
    expect(
      schema.safeParse({
        ...base,
        alyra_binding: { ...change, target_port: 0 },
      }).success
    ).toBe(false);
    expect(
      schema.safeParse({
        ...base,
        alyra: { create: { ...create, group_name: "组".repeat(86) } },
      }).success
    ).toBe(false);
  });
  it("allows an existing node to allocate a new entry without a manual address", () => {
    const change = {
      action: "create",
      create: { ...create, group_name: "Games" },
    };
    expect(
      buildSchema(t).parse({ ...base, alyra_binding: change }).alyra_binding
    ).toEqual(change);
  });
  it("requires a complete forwarding target and exactly one selection mode", () => {
    for (const alyra of [
      { forward_id: "l4s-1", session_id: "" },
      { create: { ...create, target_port: 0 } },
      { create: { ...create, entry_group_id: "" } },
      { create: { ...create, requested_port: 65_536 } },
      { create, forward_id: "l4s-1", session_id: "session-1" },
    ])
      expect(buildSchema(t).safeParse({ ...base, alyra }).success).toBe(false);
  });
  it("preserves the landing-node server requirement when forwarding is selected", () => {
    expect(
      buildSchema(t).safeParse({
        ...base,
        server_id: "",
        alyra: { create },
      }).success
    ).toBe(false);
    expect(
      buildSchema(t).safeParse({
        ...base,
        node_type: "front",
        server_id: undefined,
        protocol: "",
        protocol_id: "",
        alyra: { create },
      }).success
    ).toBe(true);
  });
});

import type { TFunction } from "i18next";
import { z } from "zod";

const groupName = z
  .string()
  .trim()
  .refine((value) => new TextEncoder().encode(value).length <= 255)
  .optional();
const edits = {
  group_name: groupName,
  target_port: z.number().int().min(1).max(65_535).optional(),
  target_port_manual: z.boolean().optional(),
  verify_svc_id: z.boolean().optional(),
};

function createForwardSchema(t: TFunction) {
  const required = t(
    "nodes:alyra.required",
    "Complete the forwarding settings"
  );
  const portError = t(
    "nodes:errors.portRange",
    "Port must be between 1 and 65535"
  );
  return z.object({
    ...edits,
    chain_id: z.string().min(1, required),
    entry_group_id: z.string().min(1, required),
    protocol: z.enum(["tcp", "udp", "tcp_udp"]),
    target_host: z.string().trim().min(1, required).max(255),
    target_port: z.number().int().min(1, portError).max(65_535, portError),
    requested_port: z.number().int().min(0).max(65_535),
  });
}

export function alyraBindingSchema(t: TFunction) {
  const required = t(
    "nodes:alyra.required",
    "Complete the forwarding settings"
  );
  return z
    .discriminatedUnion("action", [
      z.object({
        action: z.enum(["bind", "sync"]),
        forward_id: z.string().min(1, required).max(128, required),
        session_id: z.string().min(1, required).max(128, required),
        ...edits,
      }),
      z
        .object({
          action: z.literal("create"),
          create: createForwardSchema(t),
        })
        .strict(),
      z.object({ action: z.literal("unbind") }).strict(),
    ])
    .optional();
}

export function alyraOptionsSchema(t: TFunction) {
  const required = t(
    "nodes:alyra.required",
    "Complete the forwarding settings"
  );
  return z
    .union([
      z
        .object({
          forward_id: z.string().min(1, required),
          session_id: z.string().min(1, required),
          ...edits,
        })
        .strict(),
      z.object({ create: createForwardSchema(t) }).strict(),
    ])
    .optional();
}

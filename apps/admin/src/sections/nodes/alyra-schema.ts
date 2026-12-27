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
};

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
      z.object({
        action: z.literal("create"),
        create: z.object({
          chain_id: z.string().min(1, required),
          entry_group_id: z.string().min(1, required),
          group_name: groupName,
          protocol: z.enum(["tcp", "udp", "tcp_udp"]),
          target_host: z.string().trim().min(1, required).max(255),
          target_port: z.number().int().min(1).max(65_535),
          target_port_manual: z.boolean().optional(),
          requested_port: z.number().int().min(0).max(65_535),
        }),
      }),
      z.object({ action: z.literal("unbind") }),
    ])
    .optional();
}

export function alyraOptionsSchema(t: TFunction) {
  const required = t(
    "nodes:alyra.required",
    "Complete the forwarding settings"
  );
  const portError = t(
    "nodes:errors.portRange",
    "Port must be between 1 and 65535"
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
      z
        .object({
          create: z.object({
            chain_id: z.string().min(1, required),
            entry_group_id: z.string().min(1, required),
            group_name: groupName,
            protocol: z.enum(["tcp", "udp", "tcp_udp"]),
            target_host: z.string().trim().min(1, required).max(255),
            target_port: z
              .number()
              .int()
              .min(1, portError)
              .max(65_535, portError),
            target_port_manual: z.boolean().optional(),
            requested_port: z.number().int().min(0).max(65_535),
          }),
        })
        .strict(),
    ])
    .optional();
}

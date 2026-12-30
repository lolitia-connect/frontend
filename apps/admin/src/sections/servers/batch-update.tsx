"use client";

import { AlertDialog, Description } from "@heroui/react";
import { Button } from "@workspace/ui/components/button";
import { requestServerUpdate } from "@workspace/ui/services/admin/server";
import { ArrowUpCircle } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

type Target = Pick<API.Server, "id" | "name" | "update_pending">;

export default function BatchUpdate({
  rows,
  refresh,
}: {
  rows: Target[];
  refresh: () => void;
}) {
  const { t } = useTranslation("servers");
  const [targets, setTargets] = useState<Target[]>([]);
  const [sending, setSending] = useState(false);
  const [results, setResults] = useState<Map<string, string>>();
  const eligible = targets.filter((server) => !server.update_pending);
  const skipped = targets.length - eligible.length;
  const failed = results?.size ?? 0;
  const label = t("batchUpdate", "Update selected servers");

  async function dispatch() {
    if (sending || !eligible.length) return;
    setSending(true);
    const failures = new Map<string, string>();
    // Limit simultaneous requests without cancelling the rest on an individual failure.
    const queue = eligible.values();
    async function worker() {
      for (const server of queue) {
        try {
          await requestServerUpdate(
            { id: server.id },
            { skipErrorHandler: true }
          );
        } catch (error) {
          failures.set(
            server.id,
            error instanceof Error && error.message
              ? error.message
              : t("dispatchFailed", "Dispatch failed")
          );
        }
      }
    }
    await Promise.all(
      Array.from({ length: Math.min(4, eligible.length) }, worker)
    );
    setResults(failures);
    setSending(false);
    refresh();
  }

  return (
    <AlertDialog
      isOpen={targets.length > 0}
      onOpenChange={(open) => {
        if (sending) return;
        setTargets(open ? rows : []);
        if (open) setResults(undefined);
      }}
    >
      <Button disabled={rows.every((row) => row.update_pending)} size="sm">
        <ArrowUpCircle aria-hidden="true" className="size-4" />
        {label}
      </Button>
      <AlertDialog.Backdrop>
        <AlertDialog.Container>
          <AlertDialog.Dialog className="w-full max-w-lg">
            <AlertDialog.Header>
              <AlertDialog.Heading>{label}</AlertDialog.Heading>
              <Description>
                {results
                  ? t(
                      "dispatchSummary",
                      "Queued: {{queued}} · Skipped: {{skipped}} · Failed: {{failed}}",
                      { queued: eligible.length - failed, skipped, failed }
                    )
                  : t(
                      "batchUpdateConfirm",
                      "Send an update to {{total}} servers? {{skipped}} already pending will be skipped. The panel waits up to 15 minutes for results; offline servers must reconnect before their commands expire.",
                      { total: eligible.length, skipped }
                    )}
              </Description>
            </AlertDialog.Header>
            <ul className="max-h-[45dvh] divide-y divide-separator overflow-y-auto text-sm">
              {targets.map((server) => {
                const error = results?.get(server.id);
                return (
                  <li
                    className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2"
                    key={server.id}
                  >
                    <span className="wrap-anywhere min-w-0">
                      {server.name}{" "}
                      <span className="text-muted">#{server.id}</span>
                    </span>
                    <span
                      className={
                        error ? "wrap-anywhere text-danger" : "text-muted"
                      }
                    >
                      {server.update_pending
                        ? t("skipPending", "Skipped · already pending")
                        : error ||
                          (results &&
                            t("updateQueued", "Update command dispatched"))}
                    </span>
                  </li>
                );
              })}
            </ul>
            <AlertDialog.Footer>
              <Button
                disabled={sending}
                onClick={() => setTargets([])}
                variant="secondary"
              >
                {results ? t("close", "Close") : t("cancel", "Cancel")}
              </Button>
              {!results && (
                <Button loading={sending} onClick={dispatch}>
                  {t("confirmDispatch", "Send updates")}
                </Button>
              )}
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}

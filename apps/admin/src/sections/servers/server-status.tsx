"use client";

import { Progress } from "@workspace/ui/components/progress";
import { cn } from "@workspace/ui/lib/utils";
import { Cpu, HardDrive, MemoryStick } from "lucide-react";
import { useTranslation } from "react-i18next";

function StatusIndicator({
  dot,
  label,
  title,
}: {
  dot: string;
  label: string;
  title?: string;
}) {
  return (
    <span
      className="inline-flex max-w-full items-center gap-2 text-sm"
      title={title}
    >
      <span
        aria-hidden="true"
        className={cn("size-2 shrink-0 rounded-full", dot)}
      />
      {label}
    </span>
  );
}

export function ServerState({ status }: { status?: string }) {
  const { t } = useTranslation("servers");
  if (status === "online") {
    return <StatusIndicator dot="bg-success" label={t("online", "Online")} />;
  }
  if (status === "warning") {
    return (
      <StatusIndicator
        dot="bg-warning"
        label={t("warning", "Delayed heartbeat")}
      />
    );
  }
  return <StatusIndicator dot="bg-muted" label={t("offline", "Offline")} />;
}

export function ServerUpdateState({ server }: { server: API.Server }) {
  const { t } = useTranslation("servers");
  const status = server.update_pending ? "PENDING" : server.last_update_status;
  if (!status) return <>—</>;
  const states: Record<string, { dot: string; label: string }> = {
    PENDING: {
      dot: "bg-warning",
      label: t("updatePending", "Waiting for server"),
    },
    SUCCESS: { dot: "bg-success", label: t("updateSuccess", "Updated") },
    FAILED: { dot: "bg-danger", label: t("updateFailed", "Update failed") },
    TIMEOUT: {
      dot: "bg-warning",
      label: t("updateTimedOut", "Update timed out"),
    },
    NOOP: { dot: "bg-success", label: t("updateNoop", "Already up to date") },
  };
  return (
    <StatusIndicator
      dot={states[status]?.dot ?? "bg-muted"}
      label={states[status]?.label ?? status}
      title={server.last_update_error || undefined}
    />
  );
}

export function ServerLoad({
  status,
  compact = false,
}: {
  status: API.ServerStatus;
  compact?: boolean;
}) {
  const { t } = useTranslation("servers");
  const resources = [
    { key: "cpu", label: t("cpu", "CPU"), icon: Cpu },
    { key: "mem", label: t("memory", "Memory"), icon: MemoryStick },
    { key: "disk", label: t("disk", "Disk"), icon: HardDrive },
  ] as const;
  return (
    <div
      className={
        compact
          ? "grid min-w-36 gap-1"
          : "grid @4xl/overview:grid-cols-1 @xl/overview:grid-cols-3 gap-5"
      }
    >
      {resources.map(({ key, label, icon: Icon }) => {
        const value = status?.[key];
        const available = status?.updated_at !== 0 && Number.isFinite(value);
        return (
          <div
            className={
              compact
                ? "flex items-center gap-2 text-xs"
                : "grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm"
            }
            key={key}
          >
            <div
              className="flex items-center gap-2 text-muted text-xs"
              title={label}
            >
              <Icon
                aria-hidden="true"
                className={compact ? "size-4" : "size-3.5"}
              />
              <span className={compact ? "sr-only" : undefined}>{label}</span>
            </div>
            <span
              className={cn(
                "tabular-nums",
                compact ? "w-14 text-end" : "font-medium"
              )}
            >
              {available ? `${value.toFixed(compact ? 1 : 2)}%` : "—"}
            </span>
            {available ? (
              <Progress
                aria-label={label}
                className={compact ? "flex-1" : "col-span-full"}
                color={
                  value >= 90 ? "danger" : value >= 75 ? "warning" : "accent"
                }
                size={compact ? "md" : "sm"}
                value={Math.min(100, Math.max(0, value))}
              />
            ) : (
              <div
                className={cn(
                  "rounded-full bg-default-200",
                  compact ? "h-1.5 flex-1" : "col-span-full h-1"
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

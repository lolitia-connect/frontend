"use client";

import { Popover, Tooltip } from "@heroui/react";
import { Badge } from "@workspace/ui/components/badge";
import { cn } from "@workspace/ui/lib/utils";
import type { ReactElement, ReactNode } from "react";

export function ListSummary({
  children,
  compact,
  label,
  listClassName,
  preview,
}: {
  children: ReactElement[];
  compact: boolean;
  label: string;
  listClassName?: string;
  preview?: ReactNode;
}) {
  const total = children.length;
  const summary =
    preview == null ? (
      <Badge variant="secondary">{total}</Badge>
    ) : (
      <>
        {preview}
        {total > 1 && (
          <Badge className="shrink-0" variant="secondary">
            +{total - 1}
          </Badge>
        )}
      </>
    );
  const list = (
    <ul
      className={cn(
        "wrap-anywhere max-h-[min(16rem,50dvh)] list-disc space-y-1 overflow-y-auto overscroll-contain ps-4 text-start text-xs",
        listClassName
      )}
    >
      {children}
    </ul>
  );

  if (compact) {
    return (
      <Popover>
        <Popover.Trigger
          aria-label={label}
          className="inline-flex min-h-8 min-w-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-md"
        >
          {summary}
        </Popover.Trigger>
        <Popover.Content
          className="max-w-[min(24rem,calc(100vw-2rem))]"
          placement="bottom start"
        >
          <Popover.Dialog aria-label={label} className="p-3">
            {list}
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
    );
  }

  return (
    <Tooltip delay={150}>
      <Tooltip.Trigger
        aria-label={label}
        className="inline-flex cursor-help items-center gap-1.5 whitespace-nowrap rounded-md text-muted"
      >
        {summary}
      </Tooltip.Trigger>
      <Tooltip.Content
        className="w-max max-w-[min(24rem,calc(100vw-2rem))] border border-surface-border bg-surface p-3 text-surface-foreground"
        placement="bottom start"
      >
        {list}
      </Tooltip.Content>
    </Tooltip>
  );
}

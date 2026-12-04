"use client";

import { Popover, Tooltip } from "@heroui/react";
import { Badge } from "@workspace/ui/components/badge";
import type { SubscribeRuleSet } from "@workspace/ui/services/admin/subscription-resources";
import { useTranslation } from "react-i18next";

export function BoundRuleSetSummary({
  groupName,
  ruleSets,
  compact,
}: {
  groupName: string;
  ruleSets: Pick<SubscribeRuleSet, "id" | "name">[];
  compact: boolean;
}) {
  const { t } = useTranslation("subscribe");
  const [first] = ruleSets;
  if (!first) {
    const empty = t("resources.noBoundRuleSets", "No rule sets");
    return compact ? (
      <Badge variant="secondary">
        <span aria-hidden="true">0</span>
        <span className="sr-only">{empty}</span>
      </Badge>
    ) : (
      <span className="whitespace-nowrap text-muted">{empty}</span>
    );
  }

  const label = t(
    "resources.boundRuleSetsForGroup",
    "Rule sets for {{group}} ({{total}})",
    { group: groupName, total: ruleSets.length }
  );
  const list = (
    <ul className="wrap-anywhere max-h-[min(16rem,50dvh)] list-disc space-y-1 overflow-y-auto overscroll-contain ps-4 text-start text-xs">
      {ruleSets.map((rule) => (
        <li key={rule.id}>{rule.name}</li>
      ))}
    </ul>
  );

  if (compact) {
    return (
      <Popover>
        <Popover.Trigger
          aria-label={label}
          className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-md"
        >
          <Badge variant="secondary">{ruleSets.length}</Badge>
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
        <span className="max-w-48 truncate">{first.name}</span>
        {ruleSets.length > 1 && (
          <Badge className="shrink-0" variant="secondary">
            +{ruleSets.length - 1}
          </Badge>
        )}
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

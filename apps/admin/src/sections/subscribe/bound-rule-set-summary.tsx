"use client";

import { Badge } from "@workspace/ui/components/badge";
import type { SubscribeRuleSet } from "@workspace/ui/services/admin/subscription-resources";
import { useTranslation } from "react-i18next";
import { ListSummary } from "@/components/list-summary";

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
  return (
    <ListSummary
      compact={compact}
      label={label}
      preview={
        compact ? null : <span className="max-w-48 truncate">{first.name}</span>
      }
    >
      {ruleSets.map((rule) => (
        <li key={rule.id}>{rule.name}</li>
      ))}
    </ListSummary>
  );
}

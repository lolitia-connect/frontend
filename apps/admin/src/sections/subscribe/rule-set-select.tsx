"use client";

import { Description, Label, ListBox, Select } from "@heroui/react";
import { RemovableTag } from "@workspace/ui/composed/removable-tag";
import type { SubscribeRuleSet } from "@workspace/ui/services/admin/subscription-resources";
import { useRef } from "react";
import { useTranslation } from "react-i18next";

export function RuleSetSelect({
  ruleSets,
  value,
  onChange,
}: {
  ruleSets: Pick<SubscribeRuleSet, "id" | "name">[];
  value: number[];
  onChange: (ids: number[]) => void;
}) {
  const { t } = useTranslation("subscribe");
  const trigger = useRef<HTMLButtonElement>(null);
  const names = new Map(ruleSets.map((rule) => [String(rule.id), rule.name]));

  return (
    <Select
      className="w-full min-w-0"
      isDisabled={ruleSets.length === 0}
      onChange={(keys) => onChange(keys.map(Number))}
      placeholder={t("resources.selectRuleSets", "Select rule sets")}
      selectionMode="multiple"
      value={value.map(String)}
    >
      <Label>
        {t("resources.fields.ruleSets", "Bound rule sets (multiple)")}
      </Label>
      {/* Sibling grid layers give the trigger and each remove button their own focus target. */}
      <div className="grid min-w-0">
        <Select.Trigger
          className="col-start-1 row-start-1 w-full"
          ref={trigger}
        >
          <Select.Value className={value.length ? "sr-only" : undefined} />
          <Select.Indicator />
        </Select.Trigger>
        {value.length > 0 && (
          <div className="pointer-events-none relative col-start-1 row-start-1 flex min-w-0 flex-wrap items-center gap-2 py-2 ps-2 pe-8">
            {value.map((id) => (
              <RemovableTag
                key={id}
                name={names.get(String(id)) ?? `#${id}`}
                onRemove={() => {
                  onChange(value.filter((selected) => selected !== id));
                  trigger.current?.focus();
                }}
              />
            ))}
          </div>
        )}
      </div>
      <Select.Popover>
        <ListBox selectionMode="multiple">
          {ruleSets.map((rule) => (
            <ListBox.Item
              id={String(rule.id)}
              key={rule.id}
              textValue={rule.name}
            >
              {rule.name}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
      {ruleSets.length === 0 && (
        <Description>
          {t("resources.noRuleSets", "No rule sets available")}
        </Description>
      )}
    </Select>
  );
}

"use client";

import { Label, ListBox, Select, Switch } from "@heroui/react";
import { Input } from "@workspace/ui/components/input";
import { useId } from "react";
import { useTranslation } from "react-i18next";

const fields = {
  select: ["default", "interrupt_exist_connections"],
  "url-test": [
    "url",
    "interval",
    "tolerance",
    "timeout",
    "lazy",
    "idle_timeout",
    "interrupt_exist_connections",
  ],
  fallback: ["url", "interval", "timeout", "lazy"],
  "load-balance": ["strategy", "url", "interval", "timeout", "lazy"],
} as const;
type Kind = keyof typeof fields;
type Options = Record<string, unknown>;
const knownFields = new Set<string>(Object.values(fields).flat());
function fieldsFor(kind: string): readonly string[] {
  return Object.hasOwn(fields, kind) ? fields[kind as Kind] : [];
}
export function optionsForType(kind: string, options: Options) {
  const allowed = fieldsFor(kind);
  return Object.fromEntries(
    Object.entries(options).filter(
      ([key, value]) =>
        !knownFields.has(key) ||
        (allowed.includes(key) && value !== undefined && value !== "")
    )
  );
}

const labels: Record<string, string> = {
  hidden: "Hide in Clash clients",
  default: "Default outbound",
  interrupt_exist_connections: "Interrupt existing connections (sing-box)",
  url: "Test URL",
  interval: "Test interval (seconds)",
  tolerance: "Tolerance (ms)",
  timeout: "Test timeout (ms, Clash)",
  lazy: "Test only when in use (Clash)",
  idle_timeout: "Idle timeout (seconds, sing-box)",
  strategy: "Balancing strategy",
};
const typeNames: Record<Kind, string> = {
  select: "Selector",
  "url-test": "URL test",
  fallback: "Fallback (Clash)",
  "load-balance": "Load balance (Clash)",
};

export function GroupOptions({
  kind,
  builtin,
  options,
  onTypeChange,
  onChange,
}: {
  kind: string;
  builtin?: string;
  options: Options;
  onTypeChange: (kind: string) => void;
  onChange: (options: Options) => void;
}) {
  const { t } = useTranslation("subscribe");
  const fieldId = useId();
  const set = (key: string, value: unknown) =>
    onChange({ ...options, [key]: value });
  const typeLabel = (value: string) =>
    t(`resources.groupTypes.${value}`, typeNames[value as Kind] ?? value);
  const label = (key: string) =>
    t(`resources.groupOptions.${key}`, labels[key] ?? key);
  const types = Array.from(new Set([...Object.keys(fields), kind]));
  return (
    <div className="space-y-3">
      <Select
        className="w-full"
        isDisabled={builtin === "auto"}
        onChange={(key) => onTypeChange(String(key))}
        value={kind}
      >
        <Label>{t("resources.fields.type", "Type")}</Label>
        <Select.Trigger>
          <Select.Value />
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox>
            {types.map((value) => (
              <ListBox.Item id={value} key={value} textValue={typeLabel(value)}>
                {typeLabel(value)}
              </ListBox.Item>
            ))}
          </ListBox>
        </Select.Popover>
      </Select>
      {(kind === "fallback" || kind === "load-balance") && (
        <p className="text-muted text-xs">
          {t(
            "resources.groupOptions.singBoxSelector",
            "sing-box exports this group as a selector."
          )}
        </p>
      )}
      <div className="grid items-start gap-3 sm:grid-cols-2">
        {["hidden", ...fieldsFor(kind)].map((key) => {
          const title = label(key);
          if (["hidden", "lazy", "interrupt_exist_connections"].includes(key)) {
            const checked =
              options[key] ??
              (key === "lazy" || (key === "hidden" && builtin === "auto"));
            return (
              <Switch
                aria-label={title}
                className="gap-2"
                isSelected={Boolean(checked)}
                key={key}
                onChange={(value) => set(key, value)}
              >
                <Switch.Content>
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                  <Label>{title}</Label>
                </Switch.Content>
              </Switch>
            );
          }
          if (key === "strategy")
            return (
              <Select
                key={key}
                onChange={(value) => set(key, value)}
                value={String(options[key] ?? "consistent-hashing")}
              >
                <Label>{title}</Label>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {[
                      "consistent-hashing",
                      "round-robin",
                      "sticky-sessions",
                    ].map((s) => (
                      <ListBox.Item id={s} key={s} textValue={s}>
                        {s}
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>
            );
          const numeric = !["url", "default"].includes(key);
          return (
            <label
              className="block space-y-1 text-sm"
              htmlFor={`${fieldId}-${key}`}
              key={key}
            >
              <span>{title}</span>
              <Input
                id={`${fieldId}-${key}`}
                max={
                  numeric
                    ? key === "tolerance"
                      ? 65_535
                      : 2_147_483_647
                    : undefined
                }
                min={numeric ? (key === "tolerance" ? 0 : 1) : undefined}
                onChange={(e) =>
                  set(
                    key,
                    numeric && e.target.value !== ""
                      ? Number(e.target.value)
                      : e.target.value
                  )
                }
                placeholder={
                  key === "url"
                    ? "https://www.gstatic.com/generate_204"
                    : undefined
                }
                step={numeric ? 1 : undefined}
                type={numeric ? "number" : key === "url" ? "url" : "text"}
                value={String(options[key] ?? "")}
              />
            </label>
          );
        })}
      </div>
    </div>
  );
}

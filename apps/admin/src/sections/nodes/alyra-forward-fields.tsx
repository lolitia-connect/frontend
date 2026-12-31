import { ComboBox, Input, ListBox } from "@heroui/react";
import { Label } from "@workspace/ui/components/label";
import { Spinner } from "@workspace/ui/components/spinner";
import { Switch } from "@workspace/ui/components/switch";
import { EnhancedInput } from "@workspace/ui/composed/enhanced-input";
import type {
  AlyraForward,
  AlyraForwardChanges,
} from "@workspace/ui/services/admin/alyra";
import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import AlyraVerification from "./alyra-verification";

export default function AlyraForwardFields({
  disabled,
  forwards,
  manualDefault,
  pending = false,
  loading = false,
  onChange,
  protocolPort,
  selected,
  value,
  verifyDefault = false,
}: {
  disabled?: boolean;
  forwards: AlyraForward[];
  manualDefault?: boolean;
  pending?: boolean;
  loading?: boolean;
  onChange: (changes: AlyraForwardChanges) => void;
  protocolPort: number;
  selected?: AlyraForward;
  value: AlyraForwardChanges;
  verifyDefault?: boolean;
}) {
  const { t } = useTranslation("nodes");
  const id = useId();
  const groups = useMemo(() => {
    // Alyra already scopes team keys. Only mixed lists default to personal on create.
    const filterByTeam =
      Boolean(selected) ||
      forwards.some((forward) => forward.team_id !== forwards[0]?.team_id);
    const team = selected?.team_id || "";
    const names = new Set<string>();
    for (const forward of forwards) {
      if (filterByTeam && (forward.team_id || "") !== team) continue;
      const name = forward.group_name?.trim();
      if (name) names.add(name);
    }
    return [...names].sort((a, b) => a.localeCompare(b, "zh-Hans-CN"));
  }, [forwards, selected]);
  const original = selected?.group_name?.trim() || "";
  const group = value.group_name ?? original;
  const manual =
    !protocolPort || (value.target_port_manual ?? manualDefault ?? false);
  const port = manual
    ? (value.target_port ?? selected?.target_port)
    : protocolPort;
  const verify = value.verify_svc_id ?? verifyDefault;
  const showPortHint = verify && !pending && protocolPort > 0;
  const setGroup = (name: string) => {
    onChange({ group_name: name === original ? undefined : name });
  };
  const label = t("alyra.forwardGroup", "Forward group");

  return (
    <>
      <div className="min-w-0 space-y-1">
        <Label htmlFor={`${id}-group`}>{label}</Label>
        <ComboBox
          allowsCustomValue
          allowsEmptyCollection
          aria-busy={loading}
          aria-label={label}
          fullWidth
          inputValue={group}
          isDisabled={disabled}
          onInputChange={setGroup}
          onSelectionChange={(key) => {
            if (typeof key === "string") setGroup(key);
          }}
          selectedKey={groups.includes(group) ? group : null}
        >
          <ComboBox.InputGroup>
            <Input
              aria-busy={loading}
              id={`${id}-group`}
              placeholder={t("alyra.groupPlaceholder", "Ungrouped")}
            />
            <ComboBox.Trigger
              aria-label={t(
                "alyra.chooseForwardGroup",
                "Choose an existing group"
              )}
            >
              {loading ? <Spinner aria-hidden="true" /> : undefined}
            </ComboBox.Trigger>
          </ComboBox.InputGroup>
          <ComboBox.Popover>
            {loading && (
              <div
                aria-live="polite"
                className="flex items-center gap-2 px-2 py-2 text-muted text-sm"
                role="status"
              >
                <Spinner aria-hidden="true" />
                {t("alyra.loadingForwardGroups", "Loading forward groups…")}
              </div>
            )}
            <ListBox
              renderEmptyState={() =>
                loading
                  ? null
                  : t("alyra.noGroups", "No matching group. Type a new name.")
              }
            >
              {groups.map((name) => (
                <ListBox.Item id={name} key={name} textValue={name}>
                  <span className="truncate">{name}</span>
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </ComboBox.Popover>
        </ComboBox>
        <p className="text-muted text-xs">
          {t(
            "alyra.groupHint",
            "Select a group or type a new name. Clear to ungroup."
          )}
        </p>
      </div>
      <div className="min-w-0 space-y-1">
        <Label htmlFor={`${id}-port`}>
          {t("alyra.targetPort", "Target port")}
        </Label>
        <EnhancedInput
          disabled={disabled || !manual}
          id={`${id}-port`}
          max={65_535}
          min={1}
          onValueChange={(next) =>
            onChange({ target_port: Number(next), target_port_manual: true })
          }
          type="number"
          value={port || ""}
        />
        {showPortHint && manual && port !== protocolPort && (
          <p className="text-sm text-warning" role="alert">
            {t(
              "alyra.verificationPortMismatch",
              "Service ID verification requires listener port {{port}}. Enter that port or turn off manual target port selection.",
              { port: protocolPort }
            )}
          </p>
        )}
        {showPortHint &&
          !manual &&
          selected &&
          selected.target_port !== port && (
            <p className="text-muted text-xs" role="status">
              {t(
                "alyra.verificationPortChange",
                "Saving changes this forward’s target port from {{from}} to {{to}}. The entry port stays the same.",
                { from: selected.target_port, to: protocolPort }
              )}
            </p>
          )}
      </div>
      <fieldset className="col-span-full min-w-0 space-y-3 border-border border-t pt-3">
        <legend className="pr-2 font-medium text-muted text-xs">
          {t("alyra.advancedSettings", "Advanced settings")}
        </legend>
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <Label htmlFor={`${id}-manual`} id={`${id}-label`}>
              {t("alyra.manualPort", "Set target port manually")}
            </Label>
            <p className="text-muted text-xs" id={`${id}-hint`}>
              {protocolPort
                ? t(
                    "alyra.portHint",
                    "When off, the target port follows the selected protocol."
                  )
                : t(
                    "alyra.manualPortHint",
                    "No protocol port is available. Enter the target port above."
                  )}
            </p>
          </div>
          <Switch
            aria-describedby={`${id}-hint`}
            aria-labelledby={`${id}-label`}
            checked={manual}
            className="shrink-0"
            disabled={disabled || !protocolPort}
            id={`${id}-manual`}
            onCheckedChange={(checked) =>
              onChange({
                target_port_manual: checked,
                target_port: selected ? undefined : protocolPort,
              })
            }
          />
        </div>
        <AlyraVerification
          changed={value.verify_svc_id !== undefined}
          checked={verify}
          disabled={disabled || loading}
          forward={selected}
          hasListener={protocolPort > 0}
          onChange={(verify_svc_id) => onChange({ verify_svc_id })}
        />
      </fieldset>
    </>
  );
}

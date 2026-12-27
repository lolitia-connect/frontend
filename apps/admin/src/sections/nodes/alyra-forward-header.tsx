import { Label } from "@workspace/ui/components/label";
import { Switch } from "@workspace/ui/components/switch";
import { RefreshButton } from "@workspace/ui/composed/refresh-button";
import { useTranslation } from "react-i18next";

export default function AlyraForwardHeader({
  checked,
  disabled,
  label,
  labelID,
  onCheckedChange,
  onRefresh,
  refreshing,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  labelID: string;
  onCheckedChange: (checked: boolean) => void;
  onRefresh?: () => Promise<unknown>;
  refreshing: boolean;
}) {
  const { t } = useTranslation("nodes");
  const refreshLabel = t("alyra.refresh", "Refresh forwards");
  return (
    <div className="flex items-center justify-between gap-3">
      <Label
        className="leading-snug"
        htmlFor={`${labelID}-toggle`}
        id={labelID}
      >
        {label}
      </Label>
      <div className="flex shrink-0 items-center gap-2">
        {checked && onRefresh && (
          <RefreshButton
            aria-label={refreshLabel}
            className="text-muted hover:text-foreground"
            disabled={disabled || refreshing}
            onClick={onRefresh}
            size="icon-sm"
            title={refreshLabel}
            variant="ghost"
          />
        )}
        <Switch
          aria-labelledby={labelID}
          checked={checked}
          disabled={disabled}
          id={`${labelID}-toggle`}
          onCheckedChange={onCheckedChange}
        />
      </div>
    </div>
  );
}

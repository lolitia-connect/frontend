import { Label } from "@workspace/ui/components/label";
import { Switch } from "@workspace/ui/components/switch";
import type { AlyraForward } from "@workspace/ui/services/admin/alyra";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export default function AlyraVerification({
  checked,
  changed,
  disabled,
  forward,
  hasListener,
  onChange,
}: {
  checked: boolean;
  changed: boolean;
  disabled?: boolean;
  forward?: AlyraForward;
  hasListener: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  const { t } = useTranslation("nodes");
  const unsupported = forward && forward.proxy_protocol_supported !== true;
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <Label htmlFor={id} id={`${id}-label`}>
          {t("alyra.verifySvcId", "Verify Alyra service ID")}
        </Label>
        <div className="space-y-1 text-muted text-xs" id={`${id}-hint`}>
          <p>
            {t(
              "alyra.verificationHint",
              "Changing this switch sets both PROXY v2 and service ID sending on this forward. On a shared listener, traffic without an ID can only use nodes with verification off."
            )}
          </p>
          {changed && (
            <p className="text-warning">
              {t(
                "alyra.verificationChange",
                "This route may pause while both ends apply the change. If still pending after one minute, reopen the node and retry sync."
              )}
            </p>
          )}
          {!hasListener && (
            <p className="text-warning">
              {t(
                "alyra.verificationListener",
                "Verification requires a landing node with an active protocol listener. Front nodes can still bind without verification."
              )}
            </p>
          )}
          {unsupported && (
            <p className="text-warning">
              {t(
                "alyra.verificationUnsupported",
                "PROXY v2 support is missing or unknown. Upgrade Alyra and check the full route before enabling verification."
              )}
            </p>
          )}
          {forward && forward.proxy_protocol_v2 !== undefined && (
            <p>
              {t("alyra.sender", "Alyra sender")}:{" "}
              {forward.proxy_protocol_v2
                ? forward.include_svc_id
                  ? t("alyra.senderBoth", "PROXY v2 with service ID")
                  : t("alyra.senderHeader", "PROXY v2 without service ID")
                : t("alyra.senderOff", "No PROXY header")}
            </p>
          )}
          {forward?.proxy_protocol_v2 &&
            forward.proxy_protocol_ready === false && (
              <p className="text-warning">
                {t(
                  "alyra.senderNotReady",
                  "Alyra has not confirmed that the sender is ready."
                )}
              </p>
            )}
        </div>
      </div>
      <Switch
        aria-describedby={`${id}-hint`}
        aria-labelledby={`${id}-label`}
        checked={checked}
        className="shrink-0"
        disabled={disabled || (!checked && (!hasListener || unsupported))}
        id={id}
        onCheckedChange={onChange}
      />
    </div>
  );
}
